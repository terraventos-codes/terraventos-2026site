// Raio-X do Terreno (/app): ponte com as fontes oficiais e com as APIs pagas.
// Roda em São Paulo (vercel.json) porque o SICAR não responde bem para fora do Brasil.
// As consultas pagas exigem a senha interna e as chaves nas variáveis de ambiente do Vercel:
//   RAIOX_SENHA        senha que a equipe digita no app (12 caracteres ou mais)
//   INFOSIMPLES_TOKEN  infosimples.com
//   REGISTRO_RURAL_KEY registrorural.com.br
//   RAIOX_INTERNO      lista interna do mapa (terrenos em análise e anúncios ocultos), cifrada; sai do tools/raio-x/7_mapa.py
//   RAIOX_INTERNO_V    conferidor da senha da porta, do mesmo script
//   VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY  já usadas pelo blog; aqui gravam o registro de visitas (tabela raiox_visitas)
// Nunca escreva as chaves neste arquivo.
import { createHash, timingSafeEqual } from 'node:crypto';
import { visitaEquipe, temCofre, bloqueado, falha, limite } from './_cofre.js';

// Senha errada: no máximo 12 por dia por endereço de rede (a contagem fica no cofre). Sem cofre, vale só a espera de 1,5 s.
const MAX_ERRADAS = 12;
const travado = async (req, tipo) => temCofre() && (await bloqueado(req, tipo, MAX_ERRADAS).catch(() => false));
const errou = async (req, tipo) => { if (temCofre()) await falha(req, tipo).catch(() => {}); await new Promise((r) => setTimeout(r, 1500)); };

const busca = (url, opt = {}, ms = 15000) => fetch(url, { ...opt, signal: AbortSignal.timeout(ms) });
const dia = (v) => { if (!v) return null; const d = new Date(v); return isNaN(d) ? null : d.toLocaleDateString('pt-BR', { timeZone: 'America/Fortaleza' }); };
const REGIAO = [-41.45, -3.35, -39.35, -2.65];

/* ---- dados ao vivo, sem nomes nem CPF ---- */
async function carAoVivo(b) {
  const q = new URLSearchParams({ service: 'WFS', version: '1.0.0', request: 'GetFeature', typeName: 'sicar:sicar_imoveis_ce', outputFormat: 'application/json', maxFeatures: '300', srsName: 'EPSG:4326', bbox: b.join(',') });
  const r = await busca(`https://geoserver.car.gov.br/geoserver/sicar/ows?${q}`);
  if (!r.ok) throw Error('http');
  const d = await r.json();
  return d.features.filter((f) => f.geometry && ['AT', 'PE'].includes(f.properties.status_imovel)).map((f) => ({
    type: 'Feature', geometry: f.geometry,
    properties: { c: f.properties.cod_imovel, s: f.properties.status_imovel, a: +Number(f.properties.area).toFixed(2), t: f.properties.tipo_imovel, k: f.properties.condicao || '' },
  }));
}
async function embargosAoVivo(b) {
  const q = new URLSearchParams({ where: '1=1', geometry: b.join(','), geometryType: 'esriGeometryEnvelope', inSR: '4326', outSR: '4326', spatialRel: 'esriSpatialRelIntersects', outFields: 'num_tad,serie_tad,dat_embargo,num_processo', geometryPrecision: '6', f: 'geojson' });
  const r = await busca(`https://pamgia.ibama.gov.br/server/rest/services/01_Publicacoes_Bases/adm_embargos_ibama_a/MapServer/0/query?${q}`);
  const d = await r.json();
  if (!d.features) throw Error('formato');
  return d.features.filter((f) => f.geometry).map((f) => ({
    type: 'Feature', geometry: f.geometry,
    properties: { o: 'IBAMA', n: `${f.properties.num_tad || ''} ${f.properties.serie_tad || ''}`.trim(), d: dia(f.properties.dat_embargo), p: f.properties.num_processo || '' },
  }));
}

/* ---- consultas pagas ---- */
const doc = (p) => (p.doc.length === 14 ? { cnpj: p.doc } : { cpf: p.doc });
const SERVICOS = {
  car_dados: { rr: (p) => `/car/consulta/${p.car}/dados?allow_incomplete_data=true`, usa: 'car' },
  rr_car_doc: { rr: (p) => `/car/busca/cpfcnpj?cpfcnpj=${p.doc}&tipo_busca=2&size=10`, usa: 'doc' },
  rr_incra_doc: { rr: (p) => `/incra/busca/cpfcnpj?cpfcnpj=${p.doc}`, usa: 'doc' },
  rr_incra_dados: { rr: (p) => `/incra/consulta/${p.incra}/dados`, usa: 'incra' },
  rr_saldo: { rr: () => '/wallet/balance', usa: '' },
  car_demonstrativo: { is: 'car/demonstrativo', usa: 'car', par: (p) => ({ car: p.car }) },
  cartorio_mapa: { is: 'onr/mapa-registro-imoveis', usa: 'car', par: (p) => ({ camada: 'CAR', car: p.car }) },
  ibama_embargos: { is: 'ibama/certidao-embargos', usa: 'doc', par: doc },
  ibama_debitos: { is: 'ibama/certidao-debitos', usa: 'doc', par: doc },
  divida_uniao: { is: 'receita-federal/pgfn/devedores', usa: 'doc', par: doc },
  divida_estado: { is: 'pge/ce/divida-ativa', usa: 'doc', par: (p) => (p.doc.length === 14 ? { cnpj_base: p.doc.slice(0, 8) } : { cpf: p.doc }) },
  debitos_estado: { is: 'sefaz/ce/certidao-debitos', usa: 'doc', par: doc },
  trabalhista: { is: 'tribunal/tst/cndt', usa: 'doc', par: doc },
  trabalhista_acoes: { is: 'tribunal/trt7/ceat', usa: 'doc', par: doc },
  justica_federal: { is: 'tribunal/trf/cert-unificada', usa: 'doc', par: (p) => ({ tipo: '1', ...doc(p) }) },
  mpf: { is: 'mpf/certidao-negativa', usa: 'doc', par: doc },
  spu: { is: 'sefaz/spu/dados-imoveis', usa: 'doc', par: doc },
};
const h = (s) => createHash('sha256').update(String(s)).digest();
const senhaOk = (s) => { const k = process.env.RAIOX_SENHA || ''; return k.length >= 12 && typeof s === 'string' && timingSafeEqual(h(s), h(k)); };

async function paga(corpo) {
  const s = Object.hasOwn(SERVICOS, corpo.servico) ? SERVICOS[corpo.servico] : null;
  if (!s) return [400, { erro: 'servico' }];
  const p = { car: String(corpo.car || '').toUpperCase(), doc: String(corpo.doc || '').replace(/\D/g, ''), incra: String(corpo.incra || '').replace(/\D/g, '') };
  if (s.usa === 'car' && !/^CE-\d{7}-[0-9A-F]{32}$/.test(p.car)) return [400, { erro: 'car' }];
  if (s.usa === 'doc' && ![11, 14].includes(p.doc.length)) return [400, { erro: 'doc' }];
  if (s.usa === 'incra' && !/^\d{12,13}$/.test(p.incra)) return [400, { erro: 'incra' }];
  if (s.rr) {
    if (!process.env.REGISTRO_RURAL_KEY) return [200, { erro: 'sem_chave' }];
    const r = await busca(`https://api-gateway-v2.registrorural.com.br${s.rr(p)}`, { headers: { 'X-API-Key': process.env.REGISTRO_RURAL_KEY } }, 50000);
    const d = await r.json().catch(() => null);
    if (r.status === 404 && s.usa) return [200, { ok: true, vazio: true }];
    if (r.status === 401 || r.status === 403) return [200, { erro: 'chave_recusada' }];
    if (r.ok && d && Array.isArray(d.data) && !d.data.length) return [200, { ok: true, vazio: true }];
    return [200, r.ok && d ? { ok: true, dados: d.data ?? d, total: d.total ?? d.found ?? null } : { erro: 'fonte', msg: String(d?.message || d?.error || r.status).slice(0, 200) }];
  }
  if (!process.env.INFOSIMPLES_TOKEN) return [200, { erro: 'sem_chave' }];
  const r = await busca(`https://api.infosimples.com/api/v2/consultas/${s.is}`, { method: 'POST', body: new URLSearchParams({ ...s.par(p), token: process.env.INFOSIMPLES_TOKEN, timeout: '45' }) }, 52000);
  const d = await r.json().catch(() => null);
  if (!d) return [200, { erro: 'fonte', msg: `HTTP ${r.status}` }];
  if (d.code === 200) return [200, { ok: true, dados: d.data?.[0] ?? null, pdf: (d.site_receipts || [])[0] || null, preco: d.header?.price || null }];
  if (d.code === 612) return [200, { ok: true, vazio: true, preco: d.header?.price || null }];
  return [200, { erro: 'fonte', msg: String((d.errors || [])[0] || d.code_message || d.code).slice(0, 220) }];
}

// Link do Google Maps -> coordenada. O link curto (maps.app.goo.gl) não traz a coordenada: é preciso seguir o redirecionamento.
// Só segue endereços do próprio Google, para a função não virar um proxy aberto.
const GOOGLE = /^(maps\.app\.goo\.gl|goo\.gl|g\.co|share\.google|maps\.google\.com(\.br)?|(www\.)?google\.com(\.br)?)$/i;
export function coordDoMapa(t) {
  let u = String(t); try { u = decodeURIComponent(u); } catch {}
  const m = u.match(/!3d(-?\d{1,2}\.\d{3,})!4d(-?\d{1,3}\.\d{3,})/) || u.match(/[?&](?:q|query|ll|center|destination)=(?:loc:)?(-?\d{1,2}\.\d{3,}),\s*\+?(-?\d{1,3}\.\d{3,})/)
    || u.match(/\/(?:search|place|dir)\/(-?\d{1,2}\.\d{3,}),\s*\+?(-?\d{1,3}\.\d{3,})/) || u.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/);
  if (m) return [+m[1], +m[2]];
  const g = [...u.matchAll(/(\d{1,3})°\s*(\d{1,2})['’′]\s*([\d.]+)["”″]?\s*\+?([NSEWLO])/gi)];   // pino solto: 2°49'10.6"S 40°24'22.0"W
  if (g.length >= 2) { const v = g.slice(0, 2).map((k) => (+k[1] + k[2] / 60 + k[3] / 3600) * (/[SWO]/i.test(k[4]) ? -1 : 1)); return /[NS]/i.test(g[0][4]) ? v : [v[1], v[0]]; }
  return null;
}
async function mapa(link) {
  let u = link, nome = '';
  for (let i = 0; i < 6; i++) {
    let x; try { x = new URL(u); } catch { return null; }
    if (x.protocol !== 'https:' || !GOOGLE.test(x.hostname)) return null;
    const c = coordDoMapa(u); const n = decodeURIComponent(u).match(/\/maps\/place\/([^/@]+)/);
    if (n && !/^-?\d/.test(n[1])) nome = n[1].replace(/\+/g, ' ').slice(0, 80);
    if (c) return { lat: c[0], lon: c[1], nome };
    const r = await fetch(u, { redirect: 'manual', headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36', 'Accept-Language': 'pt-BR' }, signal: AbortSignal.timeout(8000) });
    const loc = r.headers.get('location');
    if (r.status >= 300 && r.status < 400 && loc) { u = new URL(loc, u).href; continue; }
    // Sem coordenada no endereço final. O corpo da página traz só o centro genérico do mapa, que já apontou para o lugar errado: não usar.
    if (!r.ok) throw new Error('google');
    return null;
  }
  return null;
}

export default async function handler(req, res) {
  if (req.method === 'GET' && req.query.a === 'mapa') {
    const u = String(req.query.u || '').trim().slice(0, 600);
    try { const r = await mapa(/^https?:\/\//i.test(u) ? u.replace(/^http:/i, 'https:') : 'https://' + u); res.setHeader('Cache-Control', r ? 'public, s-maxage=86400' : 'no-store'); return res.status(200).json(r || { erro: 'sem_coordenada' }); }
    catch { res.setHeader('Cache-Control', 'no-store'); return res.status(200).json({ erro: 'fonte' }); }
  }
  if (req.method === 'GET' && req.query.a === 'vivo') {
    const b = String(req.query.bbox || '').split(',').map(Number);
    if (b.length !== 4 || b.some((x) => !isFinite(x)) || b[0] >= b[2] || b[1] >= b[3] || b[2] - b[0] > 0.12 || b[3] - b[1] > 0.12 || b[0] < REGIAO[0] || b[1] < REGIAO[1] || b[2] > REGIAO[2] || b[3] > REGIAO[3]) return res.status(400).json({ erro: 'area' });
    const [car, emb] = await Promise.allSettled([carAoVivo(b), embargosAoVivo(b)]);
    res.setHeader('Cache-Control', car.status === 'fulfilled' && emb.status === 'fulfilled' ? 'public, s-maxage=3600' : 'no-store');
    return res.status(200).json({ car: car.status === 'fulfilled' ? car.value : null, emb: emb.status === 'fulfilled' ? emb.value : null });
  }
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'POST') {
    const c = req.body && typeof req.body === 'object' ? req.body : {};
    if (c.a === 'visita') {   // registro de visitas do app: e-mail, página, evento e tipo de aparelho, na tabela raiox_visitas do Supabase
      const v = process.env.RAIOX_INTERNO_V || '', tem = /^[0-9a-f]{64}$/.test(v), email = String(c.email || '').trim().toLowerCase().slice(0, 120);
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ erro: 'email' });
      const conf = tem && typeof c.p === 'string' && c.p.length === 64 && timingSafeEqual(h(c.p), Buffer.from(v, 'hex'));
      if (tem && !conf) return res.status(401).json({ erro: 'senha' });   // com o conferidor no ar, só registra quem abriu a porta
      if (!tem && temCofre() && !(await limite(req, 'vis0', 60).catch(() => true))) return res.status(429).json({ erro: 'muitos' });   // sem conferidor, qualquer um poderia encher o registro
      const ua = String(req.headers['user-agent'] || ''), ap = /iPhone|iPad/.test(ua) ? 'iPhone ou iPad' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'outro';
      const U = process.env.VITE_SUPABASE_URL, K = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (!U || !K) return res.status(200).json({ ok: false, erro: 'sem_banco' });
      try {
        const r = await busca(`${U}/rest/v1/raiox_visitas`, { method: 'POST', headers: { apikey: K, Authorization: `Bearer ${K}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
          body: JSON.stringify({ email, pagina: String(c.pg || '').slice(0, 80), evento: String(c.ev || 'visita').slice(0, 40), aparelho: ap, conferido: conf }) }, 8000);
        if (r.ok) return res.status(200).json({ ok: true });
        // sem a tabela raiox_visitas, a visita vai para o cofre (api/_cofre.js) e aparece no painel /app/admin/
        return res.status(200).json((await visitaEquipe(req, email, c.pg, c.ev)) ? { ok: true, onde: 'cofre' } : { ok: false, erro: 'sem_tabela' });
      } catch { return res.status(200).json({ ok: false, erro: 'fonte' }); }
    }
    if (c.a === 'interno') {   // lista interna do mapa: só sai para quem abriu a porta com a senha da equipe
      const v = process.env.RAIOX_INTERNO_V || '', d = process.env.RAIOX_INTERNO || '';
      if (!/^[0-9a-f]{64}$/.test(v) || !d) return res.status(200).json({ erro: 'sem_lista' });
      if (await travado(req, 'porta')) return res.status(429).json({ erro: 'muitos' });
      if (typeof c.p !== 'string' || c.p.length !== 64 || !timingSafeEqual(h(c.p), Buffer.from(v, 'hex'))) { await errou(req, 'porta'); return res.status(401).json({ erro: 'senha' }); }
      return res.status(200).json({ b: d });
    }
    if (!process.env.RAIOX_SENHA) return res.status(200).json({ erro: 'sem_senha' });
    if (await travado(req, 'paga')) return res.status(429).json({ erro: 'muitos' });
    if (!senhaOk(c.senha)) { await errou(req, 'paga'); return res.status(401).json({ erro: 'senha' }); }
    try { const [st, d] = await paga(c); return res.status(st).json(d); }
    catch { return res.status(200).json({ erro: 'fonte', msg: 'A fonte demorou demais para responder.' }); }
  }
  return res.status(400).json({ erro: 'acao' });
}
