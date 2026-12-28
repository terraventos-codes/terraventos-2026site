// Cofre do Raio-X: contas, indicações e visitas, em arquivos JSON num bucket privado do Supabase Storage.
// Usa as variáveis que o blog já usa (VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY). Não há tabela para criar:
// o bucket nasce sozinho na primeira gravação. Só o servidor lê e grava (a chave de serviço nunca vai ao navegador).
//   u/<id>.json   uma conta (id tirado do e-mail)        r/<CÓDIGO>.json  código de indicação -> id
//   t/...         vagas de tentativa de código           l/<dia>/...      limite por endereço de rede
//   e/<id>.json   visitas de quem entra com a senha da equipe
//   p/<data>-<n>.json  pedidos de laudo ao advogado recomendado
//   g/estado.json e g/t/  última leitura de cada fonte oficial (vigia das fontes, api/vigia.js)
// Quando houver acesso ao banco, o caminho natural é passar isto para tabelas.
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

export const B = 'raiox-contas';
const U = () => process.env.VITE_SUPABASE_URL, K = () => process.env.SUPABASE_SERVICE_ROLE_KEY;
export const temCofre = () => !!(U() && K());
const cab = (x = {}) => ({ apikey: K(), Authorization: `Bearer ${K()}`, ...x });
const busca = (url, opt = {}, ms = 8000) => fetch(url, { ...opt, signal: AbortSignal.timeout(ms) });
const obj = (c) => `${U()}/storage/v1/object/${B}/${c}`;

export async function le(c) {   // null quando não existe
  const r = await busca(`${obj(c)}?v=${Date.now()}`, { headers: cab() });
  if (r.ok) return r.json();
  const t = await r.text().catch(() => '');
  if (r.status === 404 || /not.?found|"404"/i.test(t)) return null;
  throw Error('banco');
}
const manda = (c, d, sobre) => busca(obj(c), { method: 'POST', headers: cab({ 'Content-Type': 'application/json', 'cache-control': 'max-age=0', ...(sobre ? { 'x-upsert': 'true' } : {}) }), body: JSON.stringify(d) });
const criaBucket = () => busca(`${U()}/storage/v1/bucket`, { method: 'POST', headers: cab({ 'Content-Type': 'application/json' }), body: JSON.stringify({ id: B, name: B, public: false }) }).catch(() => {});
export async function grava(c, d) {
  let r = await manda(c, d, true);
  if (!r.ok) { await criaBucket(); r = await manda(c, d, true); }   // primeira vez: cria o bucket privado e tenta de novo
  if (!r.ok) throw Error('banco');
}
// Cria o arquivo só se ele ainda não existir. O Storage recusa o segundo: serve de trava que não falha com pedidos simultâneos.
export async function vaga(c) {
  try {
    let r = await manda(c, { em: new Date().toISOString() }, false);
    if (!r.ok && /bucket/i.test(await r.text().catch(() => ''))) { await criaBucket(); r = await manda(c, { em: new Date().toISOString() }, false); }
    return r.ok;
  } catch { return false; }
}
export async function lista(pasta) {
  const nomes = [];
  for (let offset = 0; offset < 5000; offset += 1000) {
    const r = await busca(`${U()}/storage/v1/object/list/${B}`, { method: 'POST', headers: cab({ 'Content-Type': 'application/json' }), body: JSON.stringify({ prefix: pasta, limit: 1000, offset, sortBy: { column: 'name', order: 'asc' } }) });
    if (!r.ok) { if (!offset) return []; break; }
    const d = await r.json();
    if (!Array.isArray(d)) break;
    nomes.push(...d.filter((x) => x && x.name && x.id).map((x) => x.name));
    if (d.length < 1000) break;
  }
  return nomes;
}
export const apaga = (nomes) => busca(`${U()}/storage/v1/object/${B}`, { method: 'DELETE', headers: cab({ 'Content-Type': 'application/json' }), body: JSON.stringify({ prefixes: nomes }) }).then((r) => r.ok, () => false);
export async function todos(pasta) {   // lê todos os arquivos de uma pasta, 25 por vez
  const nomes = await lista(pasta), fora = [];
  for (let i = 0; i < nomes.length; i += 25) fora.push(...await Promise.all(nomes.slice(i, i + 25).map((n) => le(`${pasta}/${n}`).catch(() => null))));
  return fora.filter(Boolean);
}

/* ---- identidade e sessão ---- */
const seg = () => createHash('sha256').update('raio-x-sessao|' + K()).digest();
export const marca = (s) => createHmac('sha256', seg()).update(String(s)).digest('hex');
export const igual = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
export const idDe = (email) => createHash('sha256').update('raio-x-conta|' + email).digest('hex').slice(0, 32);
export function ficha(id, dias = 30, s = '') {   // sessão assinada pelo servidor: guarda o id, o vencimento e o número da sessão (um por aparelho)
  const p = Buffer.from(JSON.stringify({ i: id, e: Date.now() + dias * 864e5, ...(s ? { s } : {}) })).toString('base64url');
  return `${p}.${marca('ficha|' + p)}`;
}
export const novaSessao = () => randomBytes(9).toString('base64url');
export function leSessao(t) {   // { i, s } de uma ficha válida; a conta decide se a sessão ainda está na lista dela
  const [p, s] = String(t || '').split('.');
  if (!p || !s || !igual(s, marca('ficha|' + p))) return null;
  try { const d = JSON.parse(Buffer.from(p, 'base64url').toString()); return /^[0-9a-f]{32}$/.test(d.i) && d.e > Date.now() ? { i: d.i, s: typeof d.s === 'string' ? d.s : '' } : null; } catch { return null; }
}
export function leFicha(t) {
  const [p, s] = String(t || '').split('.');
  if (!p || !s || !igual(s, marca('ficha|' + p))) return null;
  try { const d = JSON.parse(Buffer.from(p, 'base64url').toString()); return /^[0-9a-f]{32}$/.test(d.i) && d.e > Date.now() ? d.i : null; } catch { return null; }
}
export const ipDe = (req) => String(req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || '').split(',')[0].trim() || 'sem';
export const aparelho = (req) => { const ua = String(req.headers['user-agent'] || ''); return /iPhone|iPad/.test(ua) ? 'iPhone ou iPad' : /Android/.test(ua) ? 'Android' : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'Windows' : 'outro'; };
export async function limite(req, tipo, max) {   // quantas vezes por dia o mesmo endereço de rede pode fazer isto
  const c = `l/${new Date().toISOString().slice(0, 10)}/${tipo}-${createHash('sha256').update(ipDe(req)).digest('hex').slice(0, 20)}.json`;
  const d = (await le(c).catch(() => null)) || { n: 0 };
  if (d.n >= max) return false;
  await grava(c, { n: d.n + 1 });
  return true;
}
// Tentativas erradas por endereço de rede (senha da equipe, consultas pagas): bloqueado() só lê, falha() soma uma.
const vagaL = (req, tipo) => `l/${new Date().toISOString().slice(0, 10)}/${tipo}-${createHash('sha256').update(ipDe(req)).digest('hex').slice(0, 20)}.json`;
export async function bloqueado(req, tipo, max) { const d = await le(vagaL(req, tipo)).catch(() => null); return !!d && d.n >= max; }
export async function falha(req, tipo) { const c = vagaL(req, tipo), d = (await le(c).catch(() => null)) || { n: 0 }; await grava(c, { n: d.n + 1 }).catch(() => {}); }
export const redeDe = (req) => createHash('sha256').update('rede|' + ipDe(req)).digest('hex').slice(0, 12);
export function anota(u, req, pg, ev) {   // conta a visita na própria ficha: total, última data e as 30 mais recentes
  const em = new Date().toISOString();
  u.visitas = (u.visitas || 0) + 1; u.ultimo = em;
  u.vis = [...(u.vis || []).slice(-29), { em, pg: String(pg || '').slice(0, 80), ev: String(ev || 'visita').slice(0, 40), ap: aparelho(req) }];
  return u;
}
export async function visitaEquipe(req, email, pg, ev) {   // quem entra com a senha da equipe: o e-mail é o que a pessoa digitou, sem conferência
  if (!(await limite(req, 'vis', 300))) return false;
  const c = `e/${idDe(email)}.json`, u = (await le(c)) || { email, criado: new Date().toISOString() };
  await grava(c, anota(u, req, pg, ev));
  return true;
}
