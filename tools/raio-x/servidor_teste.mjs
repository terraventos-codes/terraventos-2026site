// Servidor de teste das contas do Raio-X, só para 127.0.0.1. Serve public/ e roda as funções de verdade
// (api/conta.js e api/raiox.js) contra um Supabase Storage e uma Brevo de mentira, guardados na memória.
//   node tools/raio-x/servidor_teste.mjs [porta]      (o teste_conta.py sobe e derruba sozinho)
// GET /__emails devolve os e-mails "enviados". Nada sai para a internet e nenhuma chave real é usada.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generateKeyPairSync, createSign } from 'node:crypto';
const PORTA = +(process.argv[2] || 8140), FALSO = PORTA + 1, CHAVE = 'chave-de-teste';
Object.assign(process.env, { VITE_SUPABASE_URL: `http://127.0.0.1:${FALSO}`, SUPABASE_SERVICE_ROLE_KEY: CHAVE, BREVO_API_KEY: 'brevo-de-teste', RAIOX_BREVO_URL: `http://127.0.0.1:${FALSO}/brevo`, RAIOX_BREVO_API: `http://127.0.0.1:${FALSO}/brevo-api`, RAIOX_ADMINS: 'admin@teste.dev', RAIOX_VIGIA_LISTA: `http://127.0.0.1:${FALSO}/vigia-lista`, RAIOX_VIGIA_HORAS: '0' });
for (const k of ['RAIOX_INTERNO', 'RAIOX_INTERNO_V', 'RAIOX_SENHA']) delete process.env[k];
/* Google de mentira: um par de chaves criado na hora. GET /__google?email=... devolve uma credencial assinada como a do Google (só no teste). */
const GID = 'teste-raiox.apps.googleusercontent.com', gk = generateKeyPairSync('rsa', { modulusLength: 2048 }), gk2 = generateKeyPairSync('rsa', { modulusLength: 2048 });
Object.assign(process.env, { RAIOX_GOOGLE_ID: GID, RAIOX_GOOGLE_CERTS: `http://127.0.0.1:${FALSO}/google-certs` });
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const credGoogle = (q) => { const s = Math.floor(Date.now() / 1000), h = b64({ alg: 'RS256', kid: 'k1', typ: 'JWT' }), c = b64({ iss: q.get('iss') || 'https://accounts.google.com', aud: q.get('aud') || GID, email: q.get('email'), email_verified: q.get('verificado') !== '0', name: q.get('nome') || '', iat: s - 5, exp: s + (+(q.get('vale') || 3600)) });
  return `${h}.${c}.${createSign('RSA-SHA256').update(`${h}.${c}`).sign(q.get('falsa') ? gk2.privateKey : gk.privateKey).toString('base64url')}`; };
const corpo = (req) => new Promise((ok) => { let b = ''; req.on('data', (x) => (b += x)); req.on('end', () => ok(b)); });
const j = (res, st, d) => { res.writeHead(st, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(d)); };

/* ---- Supabase Storage e Brevo de mentira ---- */
const baldes = new Map(), emails = [], crm = new Map();   // crm: contatos gravados na Brevo de mentira, por e-mail
let anoNovo = false;   // GET /__ano-novo vira o ano do rodapé das páginas de mentira: não pode virar alerta
let leiNova = false;   // GET /__lei-nova faz a página de leis de mentira ganhar uma lei, para testar o vigia das fontes
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), b = await corpo(req);
  if (u.pathname === '/google-certs') return j(res, 200, { keys: [{ ...gk.publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', use: 'sig' }] });
  if (u.pathname === '/brevo') { if (req.headers['api-key'] !== 'brevo-de-teste') return j(res, 401, {}); emails.push(JSON.parse(b)); return j(res, 201, { messageId: 'x' }); }
  if (u.pathname.startsWith('/brevo-api/')) {   // contatos da Brevo: cria ou atualiza juntando listas e campos, apaga e confere a lista
    if (req.headers['api-key'] !== 'brevo-de-teste') return j(res, 401, {});
    const c = decodeURIComponent(u.pathname.slice(11));
    if (c === 'contacts' && req.method === 'POST') { const d = JSON.parse(b), a = crm.get(d.email) || { email: d.email, listIds: [], attributes: {} }; a.listIds = [...new Set([...a.listIds, ...d.listIds])]; Object.assign(a.attributes, d.attributes); crm.set(d.email, a); return j(res, 201, { id: 1 }); }
    if (c.startsWith('contacts/lists/')) return j(res, 200, { id: +c.slice(15) });
    if (c.startsWith('contacts/') && req.method === 'DELETE') { crm.delete(c.slice(9)); res.writeHead(204); return res.end(); }
    return j(res, 404, {});
  }
  if (u.pathname === '/vigia-lista') return j(res, 200, [{ id: 'leis', n: 'Leis de mentira', u: `http://127.0.0.1:${FALSO}/pag/leis` }, { id: 'fixa', n: 'Página que não muda', u: `http://127.0.0.1:${FALSO}/pag/fixa` }, { id: 'api', n: 'Base em JSON', u: `http://127.0.0.1:${FALSO}/pag/api.json` }, { id: 'caida', n: 'Página fora do ar', u: `http://127.0.0.1:${FALSO}/pag/caida` }, { id: 'pasta', n: 'Pasta do Drive', u: 'https://drive.google.com/x', manual: true }]);
  if (u.pathname === '/__lei-nova') { leiNova = true; return j(res, 200, {}); }
  if (u.pathname === '/__ano-novo') { anoNovo = true; return j(res, 200, {}); }
  if (u.pathname === '/pag/caida') return j(res, 500, {});
  if (u.pathname === '/pag/api.json') return j(res, 200, { success: true, result: { metadata_modified: '2026-12-01T10:00:00', resources: [{ name: 'usinas.csv', last_modified: '2026-12-01' }] } });
  if (u.pathname.startsWith('/pag/')) { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(`<html><head><script>var t=${Date.now()}</script></head><body><h1>Leis</h1><p>Legislação municipal publicada</p><ul><li><a href="/1">Lei 100/2025 - Plano diretor</a></li><li>Lei 101/2025 - Uso do solo</li>${leiNova && u.pathname === '/pag/leis' ? '<li>Lei 102/2026 - Zoneamento ambiental novo</li>' : ''}</ul><p>&copy; ${anoNovo ? 2027 : 2026}</p><p>Prefeitura de mentira - Todos os direitos reservados ${anoNovo ? 2027 : 2026}</p></body></html>`); }
  if (u.pathname.startsWith('/rest/v1/')) return j(res, 404, { message: 'tabela não existe' });
  if (req.headers.authorization !== `Bearer ${CHAVE}` || req.headers.apikey !== CHAVE) return j(res, 401, { error: 'sem chave' });
  let m;
  if (u.pathname === '/storage/v1/bucket' && req.method === 'POST') { const d = JSON.parse(b); if (baldes.has(d.id)) return j(res, 400, { statusCode: '409', error: 'Duplicate' }); baldes.set(d.id, new Map()); return j(res, 200, { name: d.id }); }
  if ((m = u.pathname.match(/^\/storage\/v1\/object\/list\/([^/]+)$/)) && req.method === 'POST') {
    const bal = baldes.get(m[1]); if (!bal) return j(res, 400, { statusCode: '404', error: 'Bucket not found' });
    const pf = JSON.parse(b).prefix || '', pre = pf ? pf.replace(/\/$/, '') + '/' : '', nomes = new Map();
    for (const k of bal.keys()) if (k.startsWith(pre)) { const r = k.slice(pre.length), i = r.indexOf('/'); nomes.set(i < 0 ? r : r.slice(0, i), i < 0); }
    return j(res, 200, [...nomes].sort().map(([name, arq]) => ({ name, id: arq ? 'id-' + name : null })));
  }
  if ((m = u.pathname.match(/^\/storage\/v1\/object\/([^/]+)$/)) && req.method === 'DELETE') { const bal = baldes.get(m[1]); for (const p of JSON.parse(b).prefixes) bal && bal.delete(p); return j(res, 200, []); }
  if ((m = u.pathname.match(/^\/storage\/v1\/object\/([^/]+)\/(.+)$/))) {
    const bal = baldes.get(m[1]);
    if (!bal) return j(res, 400, { statusCode: '404', error: 'Bucket not found', message: 'Bucket not found' });
    if (req.method === 'GET') return bal.has(m[2]) ? (res.writeHead(200, { 'Content-Type': 'application/json' }), res.end(bal.get(m[2]))) : j(res, 400, { statusCode: '404', error: 'not_found', message: 'Object not found' });
    // conferir e gravar no mesmo passo, como o banco faz: sem x-upsert, o segundo pedido para o mesmo nome é recusado
    if (req.method === 'POST') { await new Promise((r) => setTimeout(r, 5)); if (bal.has(m[2]) && req.headers['x-upsert'] !== 'true') return j(res, 400, { statusCode: '409', error: 'Duplicate', message: 'The resource already exists' }); bal.set(m[2], b); return j(res, 200, { Key: `${m[1]}/${m[2]}` }); }
  }
  j(res, 404, { error: 'rota' });
}).listen(FALSO, '127.0.0.1');

/* ---- site e funções ---- */
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '../../public');
const conta = (await import('../../api/conta.js')).default, raiox = (await import('../../api/raiox.js')).default, vigia = (await import('../../api/vigia.js')).default;
const TIPO = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.avif': 'image/avif', '.jpg': 'image/jpeg', '.bin': 'application/octet-stream', '.pdf': 'application/pdf' };
http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/__emails') return j(res, 200, emails);
  if (u.pathname === '/__google') return j(res, 200, { cred: credGoogle(u.searchParams) });
  if (u.pathname === '/__crm') return j(res, 200, Object.fromEntries(crm));
  if (u.pathname === '/__lei-nova') { leiNova = true; return j(res, 200, {}); }
  if (u.pathname === '/__ano-novo') { anoNovo = true; return j(res, 200, {}); }
  if (u.pathname === '/__cofre' && req.method === 'POST') {   // só no teste: grava fichas direto no cofre falso (para pular esperas de tempo)
    const m = baldes.get('raiox-contas') || baldes.set('raiox-contas', new Map()).get('raiox-contas'); let d = {}; try { d = JSON.parse(await corpo(req)); } catch {}
    for (const [k, v] of Object.entries(d)) m.set(k, JSON.stringify(v)); return j(res, 200, { ok: true });
  }
  if (u.pathname === '/__cofre') return j(res, 200, Object.fromEntries([...(baldes.get('raiox-contas') || new Map())].map(([k, v]) => [k, JSON.parse(v)])));
  if (u.pathname === '/api/conta' || (u.pathname === '/api/raiox' && req.method === 'POST')) {
    const b = await corpo(req); let d = {}; try { d = JSON.parse(b); } catch {}
    const r = { status(s) { res.statusCode = s; return r; }, setHeader: (k, v) => res.setHeader(k, v), json(x) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(x)); return r; } };
    req.body = d; req.query = Object.fromEntries(u.searchParams);
    return (u.pathname === '/api/conta' ? conta : raiox)(req, r);
  }
  if (u.pathname === '/api/vigia') { const r = { status(s) { res.statusCode = s; return r; }, setHeader: (k, v) => res.setHeader(k, v), json(x) { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(x)); return r; } }; req.query = Object.fromEntries(u.searchParams); return vigia(req, r); }
  if (u.pathname === '/api/raiox') return j(res, 200, u.searchParams.get('a') === 'mapa' ? { erro: 'sem_coordenada' } : { car: [], emb: [] });
  let c = normalize(decodeURIComponent(u.pathname)); if (c.endsWith('/')) c += 'index.html';
  try { const f = await readFile(join(RAIZ, c)); res.writeHead(200, { 'Content-Type': TIPO[extname(c)] || 'application/octet-stream', 'Cache-Control': 'no-store' }); res.end(f); }
  catch { res.writeHead(404); res.end('não achei'); }
}).listen(PORTA, '127.0.0.1', () => console.log('pronto ' + PORTA));
