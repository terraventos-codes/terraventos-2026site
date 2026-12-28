// Entrada com Google no Raio-X. O navegador recebe do Google uma credencial assinada (um JWT) e manda para cá;
// aqui se confere a assinatura com as chaves públicas do Google e se o destinatário é o nosso ID de cliente.
// Não há segredo: o ID de cliente OAuth é público e nenhuma senha do Google passa por aqui.
// Para ligar: criar o ID de cliente OAuth (tipo "Aplicativo da Web", origem https://www.terraventos.com) no Google Cloud
// e pôr o mesmo valor em ID_FIXO (aqui) e em GOOGLE_ID (public/app/conta.js). Vazio, a entrada com Google fica desligada.
import { createPublicKey, verify } from 'node:crypto';

export const ID_FIXO = '107675842500-bqqnk4ek3lk4dk2ec7cchl3nncl17j4r.apps.googleusercontent.com';
export const idGoogle = () => process.env.RAIOX_GOOGLE_ID || ID_FIXO;
// só o servidor de teste (127.0.0.1) pode trocar o endereço das chaves
const CERTS = () => (/^http:\/\/127\.0\.0\.1:\d+\//.test(process.env.RAIOX_GOOGLE_CERTS || '') ? process.env.RAIOX_GOOGLE_CERTS : 'https://www.googleapis.com/oauth2/v3/certs');
let chaves = { em: 0, k: {} };
async function chave(kid) {
  const velho = Date.now() - chaves.em;
  if (velho > 3600e3 || (!chaves.k[kid] && velho > 60e3)) {   // chave desconhecida só provoca nova busca uma vez por minuto
    const r = await fetch(CERTS(), { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error('certs');
    const d = await r.json();
    chaves = { em: Date.now(), k: Object.fromEntries((d.keys || []).map((x) => [x.kid, x])) };
  }
  return chaves.k[kid] || null;
}

/* devolve { email, nome } ou { erro }: 'desligado' (sem ID), 'google_fora' (o Google não respondeu) ou 'google' (credencial recusada) */
export async function confereGoogle(cred) {
  const ID = idGoogle();
  if (!ID) return { erro: 'desligado' };
  const p = typeof cred === 'string' && cred.length < 4096 ? cred.split('.') : [];
  if (p.length !== 3) return { erro: 'google' };
  let h, c;
  try { h = JSON.parse(Buffer.from(p[0], 'base64url')); c = JSON.parse(Buffer.from(p[1], 'base64url')); } catch { return { erro: 'google' }; }
  if (!h || h.alg !== 'RS256' || typeof h.kid !== 'string' || !c) return { erro: 'google' };
  let jwk;
  try { jwk = await chave(h.kid); } catch { return { erro: 'google_fora' }; }
  if (!jwk || jwk.kty !== 'RSA') return { erro: 'google' };
  let ok = false;
  try { ok = verify('RSA-SHA256', Buffer.from(`${p[0]}.${p[1]}`), createPublicKey({ key: jwk, format: 'jwk' }), Buffer.from(p[2], 'base64url')); } catch { ok = false; }
  const s = Date.now() / 1000;
  if (!ok || c.aud !== ID || !['accounts.google.com', 'https://accounts.google.com'].includes(c.iss) || !(c.exp > s - 60) || !(c.iat < s + 300)
    || c.email_verified !== true || typeof c.email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(c.email)) return { erro: 'google' };
  return { email: c.email.trim().toLowerCase().slice(0, 120), nome: String(c.name || '').replace(/[\u0000-\u001f<>]/g, ' ').trim().slice(0, 80) };
}
