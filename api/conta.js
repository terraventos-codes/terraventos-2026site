// Contas do Raio-X (/app): cadastro com aprovação, entrada por código enviado por e-mail (sem senha),
// indicação, painel de acessos (/app/admin/) e a captura de contatos: perguntas do perfil no cadastro, terrenos analisados,
// pedido de contato de comprador ou vendedor e indicação de cliente ou de terreno. Cada conta vai também para a seção Raio-X do CRM (api/_crm.js).
// Guarda tudo no cofre (api/_cofre.js). E-mails saem pela Brevo, com a BREVO_API_KEY que o site já usa.
//   RAIOX_ADMINS  (opcional) e-mails que abrem o painel, separados por vírgula. Sem ela: info@terraventos.com
// Quem tem e-mail de administrador entra aprovado. Os demais ficam pendentes até alguém aprovar no painel.
// Não há plano pago nem cobrança: o acesso é gratuito nesta fase. Nenhuma chave ou dado de cliente fica neste repositório.
import { randomInt } from 'node:crypto';
import { createHash } from 'node:crypto';
import { temCofre, le, grava, vaga, apaga, lista, todos, marca, igual, idDe, ficha, leFicha, leSessao, novaSessao, limite, anota, aparelho, redeDe } from './_cofre.js';
import { crm, crmApaga, crmOk, qualifica, busca, fone as limpaFone, PRAIAS, FAIXAS, DOCS } from './_crm.js';
import { confereGoogle } from './_google.js';

const SITE = 'https://www.terraventos.com';
const ADMINS = () => (process.env.RAIOX_ADMINS || 'info@terraventos.com').toLowerCase().split(/[,\s]+/).filter(Boolean);
const PERFIS = { comprador: 'Comprador', advogado: 'Advogado', vendedor: 'Vendedor ou proprietário', corretor: 'Corretor', arquiteto: 'Arquiteto ou incorporador', outro: 'Outro', equipe: 'Equipe' };
const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/;
const agora = () => new Date().toISOString();
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const limpa = (s, n = 80) => String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
// Cada conta vale em poucos aparelhos ao mesmo tempo (RAIOX_APARELHOS, padrão 2; equipe 6). Entrar em mais um desconecta o mais antigo:
// é o que desestimula emprestar o acesso. O aparelho é reconhecido por um número que o navegador guarda (não identifica a pessoa).
const MAX_AP = (u) => (admin(u) ? 6 : Math.min(6, Math.max(1, +(process.env.RAIOX_APARELHOS || 2) || 2)));
const MAX_ERROS = 20;   // códigos errados por conta, por dia: acima disso só no dia seguinte
const hoje = () => new Date().toISOString().slice(0, 10);
const apDe = (d) => (typeof d === 'string' && /^[A-Za-z0-9_-]{8,40}$/.test(d) ? createHash('sha256').update('ap|' + d).digest('hex').slice(0, 16) : '');

function rede(s) {   // aceita @perfil do Instagram ou link do Instagram ou do LinkedIn; devolve sempre um link seguro
  s = String(s || '').trim().slice(0, 200);
  const m = s.match(/^@?([A-Za-z0-9._]{2,30})$/);
  if (m) return `https://www.instagram.com/${m[1]}`;
  try {
    const u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s), h = u.hostname.toLowerCase();
    if (!/(^|\.)(instagram|linkedin)\.com$/.test(h) || u.pathname.length < 3) return '';
    return `https://${h}${u.pathname}`.slice(0, 160);
  } catch { return ''; }
}

/* ---- e-mail ---- */
// Os e-mails para a pessoa (código e liberação) saem no idioma em que ela usa o app. Os da equipe, sempre em português.
const LG = ['pt', 'en', 'es', 'fr', 'it'], lng = (x) => (LG.includes(x) ? x : 'pt');
const EM = {
  pt: { rodape: 'O Raio-X é uma triagem com dados públicos. Não é laudo, parecer jurídico nem certidão.', cod_a: '{cod} é o seu código do Raio-X', cod_t: 'Seu código de entrada', cod_1: 'Use este código para entrar no Raio-X do litoral. Ele vale por 15 minutos.', cod_2: 'Se você não pediu este código, ignore este e-mail.',
    nov_a: 'Novo acesso à sua conta do Raio-X', nov_t: 'Novo aparelho na sua conta', nov_1: 'Sua conta do Raio-X do litoral foi aberta em um novo aparelho ({ap}) em {quando}.', nov_2: 'Se foi você, não precisa fazer nada. Se não foi, responda a este e-mail e encerramos os acessos. A conta é pessoal e vale em até {n} aparelhos: entrar em outro desconecta o mais antigo.',
    apr_a: 'Seu acesso ao Raio-X do litoral está liberado', apr_t: 'Seu acesso está liberado', apr_1: 'Olá, {nome}. A luz está acesa: você já pode usar o Raio-X do litoral para ver além da vista antes de comprar.', apr_2: 'Para entrar, informe este e-mail e digite o código que enviamos na hora. Não há senha.', apr_3: 'Quer convidar alguém? Seu link:', apr_4: '', apr_b: 'Abrir o Raio-X' },
  en: { rodape: 'Raio-X is a screening tool built on public data. It is not a report, a legal opinion or a certificate.', cod_a: '{cod} is your Raio-X code', cod_t: 'Your sign-in code', cod_1: 'Use this code to sign in to Raio-X do litoral. It is valid for 15 minutes.', cod_2: "If you didn't ask for this code, ignore this email.",
    nov_a: 'New sign-in to your Raio-X account', nov_t: 'New device on your account', nov_1: 'Your Raio-X do litoral account was opened on a new device ({ap}) on {quando}.', nov_2: 'If it was you, there is nothing to do. If not, reply to this email and we will end all sessions. The account is personal and works on up to {n} devices: signing in on another one disconnects the oldest.',
    apr_a: 'Your access to Raio-X do litoral is ready', apr_t: "You're in", apr_1: 'Hi {nome}. The light is on: you can now use Raio-X do litoral to see beyond the view before you buy.', apr_2: 'To sign in, enter this email and type the code we send you on the spot. No password.', apr_3: 'Want to invite someone? Your link:', apr_4: 'The analysis and the laws are in Portuguese for now.', apr_b: 'Open Raio-X' },
  es: { rodape: 'Raio-X es un filtro hecho con datos públicos. No es un informe, un dictamen jurídico ni un certificado.', cod_a: '{cod} es tu código de Raio-X', cod_t: 'Tu código de entrada', cod_1: 'Usa este código para entrar en Raio-X do litoral. Vale por 15 minutos.', cod_2: 'Si no pediste este código, ignora este correo.',
    nov_a: 'Nuevo acceso a tu cuenta de Raio-X', nov_t: 'Nuevo dispositivo en tu cuenta', nov_1: 'Tu cuenta de Raio-X do litoral se abrió en un nuevo dispositivo ({ap}) el {quando}.', nov_2: 'Si fuiste tú, no hace falta hacer nada. Si no, responde a este correo y cerramos los accesos. La cuenta es personal y funciona en hasta {n} dispositivos: entrar en otro desconecta el más antiguo.',
    apr_a: 'Tu acceso a Raio-X do litoral está listo', apr_t: 'Ya tienes acceso', apr_1: 'Hola, {nome}. La luz está encendida: ya puedes usar Raio-X do litoral para mirar más allá de la vista antes de comprar.', apr_2: 'Para entrar, escribe este correo y el código que te enviamos al instante. Sin contraseña.', apr_3: '¿Quieres invitar a alguien? Tu enlace:', apr_4: 'El análisis y las leyes están en portugués por ahora.', apr_b: 'Abrir Raio-X' },
  fr: { rodape: "Raio-X est un outil de premier tri fondé sur des données publiques. Ce n'est ni un rapport, ni un avis juridique, ni un certificat.", cod_a: '{cod} est votre code Raio-X', cod_t: 'Votre code de connexion', cod_1: 'Utilisez ce code pour vous connecter à Raio-X do litoral. Il est valable 15 minutes.', cod_2: "Si vous n'avez pas demandé ce code, ignorez cet e-mail.",
    nov_a: 'Nouvelle connexion à votre compte Raio-X', nov_t: 'Nouvel appareil sur votre compte', nov_1: 'Votre compte Raio-X do litoral a été ouvert sur un nouvel appareil ({ap}) le {quando}.', nov_2: "Si c'était vous, rien à faire. Sinon, répondez à cet e-mail et nous fermerons les accès. Le compte est personnel et fonctionne sur {n} appareils au maximum : se connecter sur un autre déconnecte le plus ancien.",
    apr_a: 'Votre accès à Raio-X do litoral est ouvert', apr_t: 'Votre accès est ouvert', apr_1: "Bonjour {nome}. La lumière est allumée : vous pouvez maintenant utiliser Raio-X do litoral pour voir au-delà de la vue avant d'acheter.", apr_2: 'Pour vous connecter, indiquez cet e-mail puis le code que nous vous envoyons aussitôt. Pas de mot de passe.', apr_3: "Envie d'inviter quelqu'un ? Votre lien :", apr_4: "L'analyse et les lois sont en portugais pour le moment.", apr_b: 'Ouvrir Raio-X' },
  it: { rodape: 'Raio-X è uno strumento di prima verifica basato su dati pubblici. Non è una perizia, un parere legale né un certificato.', cod_a: '{cod} è il tuo codice Raio-X', cod_t: 'Il tuo codice di accesso', cod_1: 'Usa questo codice per entrare in Raio-X do litoral. Vale 15 minuti.', cod_2: 'Se non hai chiesto questo codice, ignora questa e-mail.',
    nov_a: 'Nuovo accesso al tuo account Raio-X', nov_t: 'Nuovo dispositivo sul tuo account', nov_1: 'Il tuo account Raio-X do litoral è stato aperto su un nuovo dispositivo ({ap}) il {quando}.', nov_2: "Se eri tu, non devi fare nulla. Altrimenti rispondi a questa e-mail e chiuderemo gli accessi. L'account è personale e funziona su un massimo di {n} dispositivi: accedere da un altro scollega il più vecchio.",
    apr_a: 'Il tuo accesso a Raio-X do litoral è attivo', apr_t: 'Il tuo accesso è attivo', apr_1: 'Ciao {nome}. La luce è accesa: ora puoi usare Raio-X do litoral per guardare oltre la vista prima di comprare.', apr_2: 'Per entrare, inserisci questa e-mail e il codice che ti inviamo subito. Nessuna password.', apr_3: 'Vuoi invitare qualcuno? Il tuo link:', apr_4: "L'analisi e le leggi sono per ora in portoghese.", apr_b: 'Apri Raio-X' },
};
export const carta = (titulo, corpo, botao, lang = 'pt') => `<!doctype html><html lang="${lng(lang)}"><body style="margin:0;background:#f5f0e7;font-family:Arial,Helvetica,sans-serif;color:#1c2a33">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f0e7"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:14px"><tr><td style="padding:30px 28px">
<img src="${SITE}/app/img/logo-email.png" width="150" alt="Terra Ventos" style="display:block;border:0;margin:0 0 22px -10px">
<h1 style="margin:0 0 14px;font-size:22px;line-height:1.25;color:#15242f">${titulo}</h1>
<div style="font-size:16px;line-height:1.55">${corpo}</div>
${botao ? `<p style="margin:24px 0 0"><a href="${botao[1]}" style="display:inline-block;background:#15242f;color:#ffffff;text-decoration:none;font-weight:bold;border-radius:10px;padding:13px 22px">${botao[0]}</a></p>` : ''}
</td></tr></table>
<p style="max-width:520px;margin:16px auto 0;font-size:12px;line-height:1.5;color:#5f6a6c">Terra Ventos · CRECI/CE 31013 · terraventos.com<br>${EM[lng(lang)].rodape}</p>
</td></tr></table></body></html>`;
async function email(para, assunto, html, texto, responder) {
  const k = process.env.BREVO_API_KEY;
  if (!k) return false;
  try {
    const r = await fetch(process.env.RAIOX_BREVO_URL || 'https://api.brevo.com/v3/smtp/email', { method: 'POST', signal: AbortSignal.timeout(10000), headers: { 'api-key': k, 'Content-Type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ sender: { name: 'Terra Ventos', email: 'info@terraventos.com' }, to: [{ email: para }], subject: assunto, htmlContent: html, textContent: texto, tags: ['raio-x'], ...(responder ? { replyTo: { email: responder } } : {}) }) });
    return r.ok;
  } catch { return false; }
}
export const avisaAdmins = (assunto, html, texto, responder) => Promise.all(ADMINS().map((a) => email(a, assunto, html, texto, responder)));

/* ---- contas ---- */
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
async function novoCodigo(id) {   // código de indicação: 6 letras e números sem os que confundem (0, O, 1, I)
  for (let k = 0; k < 6; k++) {
    const c = Array.from({ length: 6 }, () => ABC[randomInt(ABC.length)]).join('');
    if (await vaga(`r/${c}.json`)) { await grava(`r/${c}.json`, { id }); return c; }
  }
  throw Error('banco');
}
const admin = (u) => ADMINS().includes(u.email);
// exporta: quem pode salvar o relatório em PDF, imprimir e baixar o KML. A equipe sempre; os demais só quando liberados no painel.
const publico = (u) => ({ nome: u.nome, email: u.email, fone: u.fone || '', perfil: u.perfil, status: u.status, cod: u.cod, ind: u.ind || { cad: 0, apr: 0 }, admin: admin(u), exporta: admin(u) || !!u.exporta, aparelhos: MAX_AP(u) });
const paraPainel = (u) => ({ id: u.id, nome: u.nome, email: u.email, fone: u.fone || '', busca: busca(u), sinais: (u.ev || []).slice(-5).reverse(), rede: u.rede, perfil: PERFIS[u.perfil] || u.perfil, status: u.status, cod: u.cod, ref: u.ref || '', ind: u.ind || { cad: 0, apr: 0 },
  lang: u.lang || 'pt', criado: u.criado, confirmado: u.confirmado || null, aprovado: u.aprovado || null, ultimo: u.ultimo || null, visitas: u.visitas || 0, admin: admin(u), exporta: admin(u) || !!u.exporta,
  aparelhos: (u.sess || []).map((x) => ({ ap: x.ap, em: x.em, ult: x.ult })), entradas30: (u.ent || []).filter((x) => Date.now() - Date.parse(x.em) < 30 * 864e5).length, redes30: new Set((u.ent || []).filter((x) => Date.now() - Date.parse(x.em) < 30 * 864e5).map((x) => x.r)).size });
const zap = (f) => { const d = String(f || '').replace(/\D/g, ''); return d.length >= 10 ? `https://wa.me/${d.length <= 11 ? '55' + d : d}` : ''; };
const SINAIS = { analise: 'analisou um terreno', pesquisa: 'está só pesquisando', comprar: 'quer comprar', vender: 'quer vender', indica_cliente: 'indicou um cliente', indica_terreno: 'indicou um terreno' };
function terrenoDe(x) {   // só município, vila, área, centro e o título do resultado; nada de nome de pessoa ou documento
  x = x && typeof x === 'object' ? x : {};
  const lat = +x.lat, lon = +x.lon;
  if (!(lat > -6 && lat < 0 && lon > -43 && lon < -36)) return null;
  return { mun: limpa(x.mun, 60), vila: limpa(x.vila, 60), area: Math.round(+x.area) || 0, lat: +lat.toFixed(6), lon: +lon.toFixed(6), tit: limpa(x.tit, 120) };
}
const mapaDe = (t) => `https://www.google.com/maps/search/?api=1&query=${t.lat},${t.lon}`;
const ondeDe = (t) => t ? `${[t.vila, t.mun].filter(Boolean).join(', ') || 'local não identificado'}, ${t.area.toLocaleString('pt-BR')} m²` : '';
async function somaIndicacao(ref, campo) {
  if (!ref) return;
  const r = await le(`r/${ref}.json`).catch(() => null), d = r && r.id ? await le(`u/${r.id}.json`).catch(() => null) : null;
  if (!d) return;
  d.ind = { cad: 0, apr: 0, ...(d.ind || {}) }; d.ind[campo]++;
  await grava(`u/${d.id}.json`, d).catch(() => {});
}
async function mandaCodigo(u) {   // no máximo 1 por minuto e 6 por hora para o mesmo e-mail
  const t = Date.now(), env = (u.envios || []).filter((x) => t - x < 36e5);
  if (env.length && t - env[env.length - 1] < 50e3) return 'espere';
  if (env.length >= 6) return 'muitos';
  const cod = String(randomInt(1e6)).padStart(6, '0'), n = randomInt(1e9).toString(36);
  if (u.login) apaga([0, 1, 2, 3, 4].map((k) => `t/${u.id}-${u.login.n}-${k}.json`));   // limpa as vagas do código anterior
  u.login = { h: marca(`cod|${u.id}|${n}|${cod}`), n, ate: t + 15 * 6e4 }; u.envios = [...env, t];
  await grava(`u/${u.id}.json`, u);
  const m = EM[lng(u.lang)];
  const ok = await email(u.email, m.cod_a.replace('{cod}', cod), carta(m.cod_t,
    `<p style="margin:0 0 16px">${m.cod_1}</p><p style="margin:0 0 16px;font-size:34px;font-weight:bold;letter-spacing:6px;color:#15242f">${cod}</p><p style="margin:0;font-size:14px;color:#5f6a6c">${m.cod_2}</p>`, null, u.lang),
    `${m.cod_1}\n${cod}\n${m.cod_2}`);
  return ok ? null : 'email';
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ erro: 'metodo' });
  const c = req.body && typeof req.body === 'object' ? req.body : {}, sai = (d, st = 200) => res.status(st).json(d);
  if (!temCofre()) return sai({ erro: 'sem_banco' });
  try {
    if (c.a === 'saude') {   // confere se o cofre grava, lê e lista, sem tocar em conta nenhuma
      let d = await le('saude.json');
      if (!d) { await grava('saude.json', { criado: agora() }); d = await le('saude.json'); }
      const t1 = await vaga('saude-trava.json'), t2 = await vaga('saude-trava.json');   // a trava das tentativas depende de o Storage recusar o segundo arquivo com o mesmo nome
      return sai({ cofre: !!d, lista: (await lista('')).includes('saude.json'), trava: !t2, primeira: t1, email: !!process.env.BREVO_API_KEY, crm: await crmOk() });
    }
    const mail = String(c.email || '').trim().toLowerCase().slice(0, 120);

    // confirma o cadastro (na primeira vez) e abre a sessão deste aparelho; serve ao código do e-mail e à entrada com Google
    const abre = async (u, id) => {
      const primeira = u.status === 'novo';
      delete u.login; delete u.erros; u.ultimo = agora();
      // sessão deste aparelho: o mesmo aparelho troca a sessão antiga pela nova; aparelho novo entra na lista e, passando do limite, sai o mais antigo
      const sx = novaSessao(), ap = apDe(c.d), antes = u.sess || [], jaTinha = !!ap && antes.some((x) => x.d === ap);
      u.sess = [...antes.filter((x) => !ap || x.d !== ap), { s: sx, d: ap, em: agora(), ult: agora(), ap: aparelho(req), r: redeDe(req) }].sort((a, b) => String(a.ult).localeCompare(String(b.ult))).slice(-MAX_AP(u));
      u.ent = [...(u.ent || []).slice(-39), { em: agora(), r: redeDe(req), ap: aparelho(req) }];
      const avisaNovo = !primeira && !jaTinha && antes.length > 0;
      if (primeira) { u.status = admin(u) ? 'aprovado' : 'pendente'; u.confirmado = agora(); if (admin(u)) u.aprovado = agora(); if (!admin(u)) u.ev = [{ em: agora(), t: 'cadastro' }]; }
      await grava(`u/${id}.json`, u);
      if (primeira) await crm(u);
      if (primeira && u.status === 'pendente') {
        await somaIndicacao(u.ref, 'cad');
        await avisaAdmins(`Novo pedido de acesso ao Raio-X: ${u.nome}`, carta('Novo pedido de acesso',
          `<p style="margin:0 0 6px"><b>${esc(u.nome)}</b> (${esc(PERFIS[u.perfil])})</p><p style="margin:0 0 6px">${esc(u.email)}${u.fone ? ' · ' + (zap(u.fone) ? `<a href="${zap(u.fone)}" style="color:#15242f">${esc(u.fone)}</a>` : esc(u.fone)) : ''}</p>${busca(u) ? `<p style="margin:0 0 6px">${esc(busca(u))}</p>` : ''}${u.perfil === 'corretor' ? '<p style="margin:0 0 6px"><b>Corretor:</b> aprove só como parceiro (comissão em 50/50).</p>' : ''}<p style="margin:0 0 6px"><a href="${esc(u.rede)}" style="color:#15242f">${esc(u.rede)}</a></p>${u.ref ? `<p style="margin:0 0 6px">Veio pelo link de indicação ${esc(u.ref)}.</p>` : ''}<p style="margin:14px 0 0">Confira o perfil e aprove ou recuse no painel.</p>`,
          ['Abrir o painel de acessos', `${SITE}/app/admin/`]), `Novo pedido de acesso ao Raio-X\n${u.nome} (${PERFIS[u.perfil]})\n${u.email}${u.fone ? ' · ' + u.fone : ''}\n${busca(u) ? busca(u) + '\n' : ''}${u.rede}\n${u.ref ? 'Indicação: ' + u.ref + '\n' : ''}Painel: ${SITE}/app/admin/`, u.email);
      }
      if (avisaNovo) {   // a dona da conta fica sabendo quando ela é aberta em outro aparelho
        const m = EM[lng(u.lang)], quando = new Date().toLocaleString(lng(u.lang) === 'pt' ? 'pt-BR' : lng(u.lang), { timeZone: 'America/Fortaleza', dateStyle: 'short', timeStyle: 'short' }), l1 = m.nov_1.replace('{ap}', aparelho(req)).replace('{quando}', quando), l2 = m.nov_2.replace('{n}', MAX_AP(u));
        await email(u.email, m.nov_a, carta(m.nov_t, `<p style="margin:0 0 12px">${esc(l1)}</p><p style="margin:0;font-size:14px;color:#5f6a6c">${esc(l2)}</p>`, null, u.lang), `${l1}\n${l2}`, 'info@terraventos.com');
      }
      return sai({ ok: true, t: ficha(id, 30, sx), eu: publico(u) });
    };

    if (c.a === 'cadastro') {
      if (c.site) return sai({ ok: true });   // campo invisível: só robô preenche
      const nome = limpa(c.nome), red = rede(c.rede);
      if (nome.length < 3) return sai({ erro: 'nome' }, 400);
      if (!EMAIL.test(mail)) return sai({ erro: 'email_invalido' }, 400);
      if (!red) return sai({ erro: 'rede' }, 400);
      if (!PERFIS[c.perfil] || c.perfil === 'equipe') return sai({ erro: 'perfil' }, 400);
      const tel = limpaFone(c.fone), ql = qualifica(c.perfil, c.q);
      if (!tel) return sai({ erro: 'fone' }, 400);
      if (ql.falta) return sai({ erro: 'perfil_q' }, 400);
      if (c.aceite !== true) return sai({ erro: 'aceite' }, 400);
      if (!(await limite(req, 'cad', 8))) return sai({ erro: 'muitos' }, 429);
      const id = idDe(mail), g = c.g ? await confereGoogle(c.g) : null, peloGoogle = !!g && g.email === mail;   // o Google já confirmou este e-mail: não precisa de código
      let u = await le(`u/${id}.json`);
      if (u && u.status !== 'novo' && peloGoogle) return abre(u, id);
      if (u && u.status !== 'novo') { const e = await mandaCodigo(u); return e ? sai({ erro: e }) : sai({ ok: true, existe: true }); }
      if (!u) {
        let ref = String(c.ref || '').toUpperCase();
        if (!/^[A-Z0-9]{6}$/.test(ref) || !(await le(`r/${ref}.json`).catch(() => null))) ref = '';
        u = { id, email: mail, status: 'novo', cod: await novoCodigo(id), ref, ind: { cad: 0, apr: 0 }, criado: agora() };
      }
      Object.assign(u, { nome, rede: red, fone: tel, q: ql.q, perfil: c.perfil, lang: lng(c.lang), aceite: `cadastro|${agora()}` });
      if (peloGoogle) return abre(u, id);
      const e = await mandaCodigo(u);
      return e ? sai({ erro: e }) : sai({ ok: true });
    }

    if (c.a === 'google') {   // entrada com Google: a credencial assinada pelo Google confirma o e-mail no lugar do código
      if (!(await limite(req, 'ggl', 40))) return sai({ erro: 'muitos' }, 429);
      const g = await confereGoogle(c.cred);
      if (g.erro) { if (g.erro === 'google') await espera(400); return sai({ erro: g.erro }, g.erro === 'google' ? 401 : 200); }
      const id = idDe(g.email);
      let u = await le(`u/${id}.json`);
      if (!u && ADMINS().includes(g.email)) u = { id, email: g.email, nome: 'Equipe Terra Ventos', rede: '', perfil: 'equipe', status: 'novo', cod: await novoCodigo(id), ref: '', ind: { cad: 0, apr: 0 }, criado: agora() };
      if (!u) return sai({ erro: 'sem_cadastro', email: g.email, nome: g.nome });   // quem prova ser dono do e-mail pode saber que falta o cadastro
      if (LG.includes(c.lang)) u.lang = c.lang;
      return abre(u, id);
    }

    if (c.a === 'codigo') {
      if (!EMAIL.test(mail)) return sai({ erro: 'email_invalido' }, 400);
      if (!(await limite(req, 'cod', 30))) return sai({ erro: 'muitos' }, 429);   // por endereço de rede: segura quem testa e-mails em série ou dispara códigos para os outros
      const id = idDe(mail);
      let u = await le(`u/${id}.json`);
      if (!u && ADMINS().includes(mail)) u = { id, email: mail, nome: 'Equipe Terra Ventos', rede: '', perfil: 'equipe', status: 'novo', cod: await novoCodigo(id), ref: '', ind: { cad: 0, apr: 0 }, criado: agora() };
      if (!u) { await espera(400); return sai({ erro: 'sem_cadastro' }); }
      if (LG.includes(c.lang)) u.lang = c.lang;   // o e-mail segue o idioma em que a pessoa está usando o app
      const e = await mandaCodigo(u);
      return e ? sai({ erro: e }) : sai({ ok: true });
    }

    if (c.a === 'entrar') {
      const cod = String(c.codigo || '').replace(/\D/g, ''), id = idDe(mail), u = EMAIL.test(mail) ? await le(`u/${id}.json`) : null;
      if (!(await limite(req, 'ent', 60))) return sai({ erro: 'muitos' }, 429);
      if (!u || !u.login || cod.length !== 6) { await espera(400); return sai({ erro: 'codigo' }); }
      if (Date.now() > u.login.ate) return sai({ erro: 'expirou' });
      if (u.erros && u.erros.d === hoje() && u.erros.n >= MAX_ERROS) return sai({ erro: 'tentativas' });
      let k = 0;   // cada tentativa ocupa uma de 5 vagas; acabaram as vagas, só com código novo
      for (; k < 5; k++) if (await vaga(`t/${id}-${u.login.n}-${k}.json`)) break;
      if (k === 5) return sai({ erro: 'tentativas' });
      if (!igual(marca(`cod|${id}|${u.login.n}|${cod}`), u.login.h)) {
        u.erros = { d: hoje(), n: (u.erros && u.erros.d === hoje() ? u.erros.n : 0) + 1 }; await grava(`u/${id}.json`, u).catch(() => {});
        return sai({ erro: 'codigo' });
      }
      apaga([0, 1, 2, 3, 4].map((x) => `t/${id}-${u.login.n}-${x}.json`));
      return abre(u, id);
    }

    if (c.a === 'laudo') {   // pedido de laudo ao advogado recomendado: fica salvo no cofre (p/) e a equipe é avisada por e-mail
      if (c.site) return sai({ ok: true });
      const nome = limpa(c.nome), fone = limpa(c.fone, 30).replace(/[^\d+() -]/g, ''), obs = limpa(c.obs, 1000), tr = c.terreno && typeof c.terreno === 'object' ? c.terreno : {}, lat = +tr.lat, lon = +tr.lon;
      if (nome.length < 3) return sai({ erro: 'nome' }, 400);
      if (!EMAIL.test(mail)) return sai({ erro: 'email_invalido' }, 400);
      if (c.aceite !== true) return sai({ erro: 'aceite' }, 400);
      if (!(lat > -6 && lat < 0 && lon > -43 && lon < -36)) return sai({ erro: 'terreno' }, 400);
      if (!(await limite(req, 'laudo', 10))) return sai({ erro: 'muitos' }, 429);
      const em = agora(), t = { nome: limpa(tr.nome, 100), mun: limpa(tr.mun, 60), area: Math.round(+tr.area) || 0, tit: limpa(tr.tit, 120), lat: +lat.toFixed(6), lon: +lon.toFixed(6) };
      const mapa = `https://www.google.com/maps/search/?api=1&query=${t.lat},${t.lon}`, onde = `${t.mun || 'município não identificado'}, ${t.area.toLocaleString('pt-BR')} m²`;
      await grava(`p/${em.replace(/\D/g, '').slice(0, 14)}-${randomInt(1e6)}.json`, { em, nome, email: mail, fone, obs, conta: leFicha(c.t) || '', terreno: t, mapa });
      const avisos = await avisaAdmins(`Pedido de laudo: ${nome}${t.mun ? ' · ' + t.mun : ''}`, carta('Pedido de laudo ao advogado',
        `<p style="margin:0 0 6px"><b>${esc(nome)}</b></p><p style="margin:0 0 6px">${esc(mail)}${fone ? ' · ' + esc(fone) : ''}</p><p style="margin:14px 0 6px"><b>Terreno:</b> ${esc(onde)}${t.nome ? ' (' + esc(t.nome) + ')' : ''}</p><p style="margin:0 0 6px"><b>Resultado do Raio-X:</b> ${esc(t.tit) || 'sem título'}</p>${obs ? `<p style="margin:14px 0 0"><b>O que a pessoa quer saber:</b><br>${esc(obs)}</p>` : ''}<p style="margin:14px 0 0;font-size:14px;color:#5f6a6c">A pessoa autorizou o envio dos dados e da localização ao advogado. Para responder, basta responder a este e-mail.</p>`,
        ['Ver o terreno no mapa', mapa]), `Pedido de laudo ao advogado\n${nome}\n${mail}${fone ? ' · ' + fone : ''}\nTerreno: ${onde}\nResultado do Raio-X: ${t.tit}\n${obs ? 'Quer saber: ' + obs + '\n' : ''}Mapa: ${mapa}`, mail);
      return sai({ ok: true, avisado: avisos.some(Boolean) });
    }

    if (c.a === 'recado') {   // ajuda do app: problema, ideia, dúvida ou a nota de "isto ajudou?". Fica no cofre (fb/) e a equipe é avisada quando há texto
      if (c.site) return sai({ ok: true });
      const tipo = ['erro', 'ideia', 'duvida', 'nota'].includes(c.tipo) ? c.tipo : 'ideia', texto = String(c.texto || '').replace(/[\u0000-\u0008\u000b-\u001f<>]/g, ' ').trim().slice(0, 1500), nota = [1, 2, 3].includes(+c.nota) ? +c.nota : null;
      if (tipo === 'nota' ? !nota : texto.length < 5) return sai({ erro: 'texto' }, 400);
      if (!(await limite(req, 'fb', 15))) return sai({ erro: 'muitos' }, 429);
      const fr = leSessao(c.t), dono = fr && fr.i ? await le(`u/${fr.i}.json`).catch(() => null) : null;
      const em = agora(), rid = `${em.replace(/\D/g, '').slice(0, 14)}-${randomInt(1e6)}`;
      const r = { id: rid, em, tipo, texto, nota, segue: c.segue === true, pg: limpa(String(c.pg || '').split(/[#?]/)[0], 60).replace(/[^\w/.-]/g, ''),   // só o caminho: o que vem depois de # ou ? pode levar a localização do terreno
        tela: limpa(c.tela, 12).replace(/[^\dx]/g, ''), nav: limpa(req.headers['user-agent'], 160), lang: lng(c.lang),
        conta: dono ? dono.id : '', nome: dono ? dono.nome : '', email: dono ? dono.email : (EMAIL.test(mail) ? mail : '') };
      await grava(`fb/${rid}.json`, r);
      const NOME = { erro: 'Problema no app', ideia: 'Sugestão para o app', duvida: 'Dúvida de uso', nota: 'Avaliação do Raio-X' }[tipo], NOTA = ['', 'não ajudou', 'ajudou em parte', 'ajudou'][nota || 0];
      if (texto) await avisaAdmins(`${NOME}${r.nome ? ': ' + r.nome : ''}`, carta(NOME,
        `<p style="margin:0 0 6px"><b>${esc(r.nome || 'Sem conta')}</b>${r.email ? ' · ' + esc(r.email) : ''}</p>${nota ? `<p style="margin:0 0 6px"><b>Avaliação:</b> ${NOTA}</p>` : ''}<p style="margin:14px 0 0;white-space:pre-wrap">${esc(texto)}</p><p style="margin:14px 0 0;font-size:14px;color:#5f6a6c">Página: ${esc(r.pg || '?')} · tela ${esc(r.tela || '?')}<br>${esc(r.nav)}</p>`,
        ['Abrir o painel', 'https://www.terraventos.com/app/admin/']), `${NOME}\n${r.nome || 'Sem conta'} ${r.email}\n${nota ? 'Avaliação: ' + NOTA + '\n' : ''}${texto}\nPágina: ${r.pg} · tela ${r.tela}\n${r.nav}`, r.email || undefined);
      return sai({ ok: true });
    }

    /* daqui para baixo, só com sessão */
    const fs = leSessao(c.t), id = fs && fs.i, u = id ? await le(`u/${id}.json`) : null;
    if (!u || u.status === 'novo') return sai({ erro: 'sessao' }, 401);
    const ss = (u.sess || []).find((x) => x.s === fs.s);
    if (!fs.s || !ss) return sai({ erro: 'sessao', motivo: fs.s ? 'outro_aparelho' : 'renovar' }, 401);   // a sessão saiu da lista: a conta foi aberta em outro aparelho, ou alguém encerrou os acessos

    if (c.a === 'sair') { u.sess = u.sess.filter((x) => x.s !== fs.s); await grava(`u/${id}.json`, u); return sai({ ok: true }); }

    if (c.a === 'eu') {
      if (c.v && u.status === 'aprovado') { anota(u, req, c.pg, c.ev); ss.ult = agora(); ss.ap = aparelho(req); if (typeof c.aceite === 'string' && c.aceite) u.aceite = c.aceite.slice(0, 40); await grava(`u/${id}.json`, u); }
      return sai({ eu: publico(u) });
    }

    if (c.a === 'sinal') {   // o que a pessoa faz dentro do app: analisa um terreno, pede contato para comprar ou vender, indica cliente ou terreno
      const tp = String(c.tipo || '');
      if (u.status !== 'aprovado') return sai({ erro: 'sem_permissao' }, 403);
      if (!SINAIS[tp]) return sai({ erro: 'acao' }, 400);
      if (admin(u)) return sai({ ok: true });   // a equipe não vira contato
      const tr = terrenoDe(c.terreno), em = agora(), obs = limpa(c.obs, 600), tel = limpaFone(c.fone), pedido = tp === 'comprar' || tp === 'vender', indica = tp.startsWith('indica_');
      if (tp === 'analise' && !tr) return sai({ erro: 'terreno' }, 400);
      const ult = (u.ev || [])[(u.ev || []).length - 1];
      if ((tp === 'analise' || tp === 'pesquisa') && ult && ult.t === tp && tr && ult.lat === tr.lat && ult.lon === tr.lon) return sai({ ok: true });   // o mesmo terreno de novo
      if (!(await limite(req, pedido || indica ? 'pedido' : 'sinal', pedido || indica ? 12 : 120))) return sai({ erro: 'muitos' }, 429);
      const reg = { em, tipo: tp, de: { id, nome: u.nome, email: u.email, fone: tel || u.fone || '', perfil: u.perfil, cod: u.cod, ref: u.ref || '' }, terreno: tr, obs, status: 'novo' };
      if (pedido) {
        if (!reg.de.fone) return sai({ erro: 'fone' }, 400);
        if (tel) u.fone = tel;
        if (FAIXAS[c.valor]) reg.valor = c.valor;
        if (DOCS[c.doc]) reg.doc = c.doc;
        reg.parceria = u.perfil === 'corretor';
      }
      if (indica) {
        const q = c.quem && typeof c.quem === 'object' ? c.quem : {};
        reg.quem = { nome: limpa(q.nome, 80), fone: limpaFone(q.fone) };
        reg.onde = PRAIAS[c.onde] ? PRAIAS[c.onde] : limpa(c.onde, 60);
        if (tp === 'indica_cliente' && (reg.quem.nome.length < 3 || !reg.quem.fone)) return sai({ erro: reg.quem.nome.length < 3 ? 'in_nome' : 'in_fone' }, 400);
        if (tp === 'indica_terreno' && !tr && obs.length < 10 && !reg.onde) return sai({ erro: 'in_obs' }, 400);
        if (reg.quem.nome && c.autorizo !== true) return sai({ erro: 'in_aut' }, 400);
      }
      u.ev = [...(u.ev || []).slice(-19), { em, t: tp, ...(tr || {}), ...(indica && !tr ? { mun: reg.onde } : {}) }];
      await grava(`u/${id}.json`, u);
      let avisado = true;
      if (pedido || indica) {
        await grava(`${pedido ? 'ct' : 'in'}/${em.replace(/\D/g, '').slice(0, 14)}-${randomInt(1e6)}.json`, reg);
        const w = zap(reg.de.fone), extra = [reg.valor ? FAIXAS[reg.valor] : '', reg.doc ? DOCS[reg.doc] : ''].filter(Boolean).join(' · ');
        const titulo = pedido ? `${tp === 'comprar' ? 'Comprador' : 'Vendedor'} pediu contato` : tp === 'indica_cliente' ? 'Indicação de cliente' : 'Indicação de terreno';
        avisado = (await avisaAdmins(`Raio-X: ${u.nome} ${SINAIS[tp]}${tr && tr.mun ? ' · ' + (tr.vila || tr.mun) : reg.onde ? ' · ' + reg.onde : ''}`, carta(titulo,
          `<p style="margin:0 0 6px"><b>${esc(u.nome)}</b> (${esc(PERFIS[u.perfil])})${reg.parceria ? ' · parceria com corretor, 50/50' : ''}</p><p style="margin:0 0 6px">${esc(u.email)}${reg.de.fone ? ' · ' + (w ? `<a href="${w}" style="color:#15242f">${esc(reg.de.fone)}</a>` : esc(reg.de.fone)) : ''}</p>${busca(u) ? `<p style="margin:0 0 6px">${esc(busca(u))}</p>` : ''}${tr ? `<p style="margin:14px 0 6px"><b>Terreno:</b> ${esc(ondeDe(tr))}</p><p style="margin:0 0 6px"><b>Resultado do Raio-X:</b> ${esc(tr.tit) || 'sem título'}</p>` : ''}${extra ? `<p style="margin:0 0 6px">${esc(extra)}</p>` : ''}${indica ? `<p style="margin:14px 0 6px"><b>${tp === 'indica_cliente' ? 'Cliente indicado' : 'Dono ou contato do terreno'}:</b> ${esc(reg.quem.nome) || 'não informado'}${reg.quem.fone ? ' · ' + esc(reg.quem.fone) : ''}${reg.onde ? ' · ' + esc(reg.onde) : ''}</p>` : ''}${obs ? `<p style="margin:14px 0 0"><b>Recado:</b><br>${esc(obs)}</p>` : ''}${u.ref ? `<p style="margin:14px 0 0;font-size:14px;color:#5f6a6c">Esta conta veio pelo convite ${esc(u.ref)}.</p>` : ''}<p style="margin:14px 0 0;font-size:14px;color:#5f6a6c">Para responder por e-mail, basta responder a esta mensagem. O registro está no painel e na planilha de controle.</p>`,
          tr ? ['Ver o terreno no mapa', mapaDe(tr)] : ['Abrir o painel', `${SITE}/app/admin/`]), `${titulo}\n${u.nome} (${PERFIS[u.perfil]})\n${u.email}${reg.de.fone ? ' · ' + reg.de.fone : ''}\n${tr ? 'Terreno: ' + ondeDe(tr) + '\nResultado: ' + tr.tit + '\nMapa: ' + mapaDe(tr) + '\n' : ''}${indica ? 'Indicado: ' + reg.quem.nome + ' ' + reg.quem.fone + ' ' + reg.onde + '\n' : ''}${obs ? 'Recado: ' + obs + '\n' : ''}`, u.email)).some(Boolean);
      }
      await crm(u);
      return sai({ ok: true, avisado });
    }

    if (!admin(u) || u.status !== 'aprovado') return sai({ erro: 'sem_permissao' }, 403);
    if (c.a === 'adm_lista') {
      const [us, eq, pd, ct, ins, fbs, vg] = await Promise.all([todos('u'), todos('e'), todos('p'), todos('ct'), todos('in'), todos('fb'), le('g/estado.json').catch(() => null)]);
      const rec = (a) => a.sort((x, y) => String(y.em).localeCompare(String(x.em))).slice(0, 300);
      return sai({ vigia: vg ? { ultima: vg.ultima, itens: Object.entries(vg.itens).map(([id, x]) => ({ id, n: x.n, u: x.u, manual: !!x.manual, visto: x.visto || null, mudou: x.mudou || null, pendente: !!x.pendente, falhas: x.falhas || 0, erro: x.erro || '', novo: x.novo || [] })) } : null, laudos: pd.sort((a, b) => String(b.em).localeCompare(String(a.em))).slice(0, 200), contatos: rec(ct), indicacoes: rec(ins), recados: rec(fbs), usuarios: us.filter((x) => x.status !== 'novo' || Date.now() - Date.parse(x.criado) < 7 * 864e5).map(paraPainel), equipe: eq.map((x) => ({ email: x.email, visitas: x.visitas || 0, ultimo: x.ultimo || null })) });
    }
    if (c.a === 'adm_recado') {   // marca um recado como resolvido (ou reabre)
      const rid = String(c.id || ''); if (!/^\d{14}-\d{1,6}$/.test(rid)) return sai({ erro: 'id' }, 400);
      const r = await le(`fb/${rid}.json`); if (!r) return sai({ erro: 'nao_achei' }, 404);
      r.feito = c.feito === false ? null : { em: agora(), por: u.email }; await grava(`fb/${rid}.json`, r); return sai({ ok: true, recado: r });
    }
    if (c.a === 'adm_vigia') {   // marca uma fonte como revisada depois que alguém conferiu a mudança
      const vg = await le('g/estado.json'), it = vg && vg.itens && Object.hasOwn(vg.itens, String(c.id || '')) ? vg.itens[String(c.id)] : null;
      if (!it) return sai({ erro: 'sem_cadastro' }, 404);
      it.pendente = false; it.revisado = agora(); it.novo = []; await grava('g/estado.json', vg);
      return sai({ ok: true });
    }
    if (c.a === 'adm_muda') {
      const alvo = /^[0-9a-f]{32}$/.test(c.id || '') ? await le(`u/${c.id}.json`) : null;
      if (!alvo) return sai({ erro: 'sem_cadastro' }, 404);
      if (c.o === 'apagar') {
        if (admin(alvo)) return sai({ erro: 'sem_permissao' }, 403);
        await apaga([`u/${alvo.id}.json`, `r/${alvo.cod}.json`]);
        await crmApaga(alvo.email);
        return sai({ ok: true, apagado: alvo.id });
      }
      if (c.o === 'aprovar') {
        const antes = alvo.aprovado; alvo.status = 'aprovado'; alvo.aprovado = alvo.aprovado || agora();
        await grava(`u/${alvo.id}.json`, alvo);
        await crm(alvo);
        if (!antes) {
          await somaIndicacao(alvo.ref, 'apr');
          const m = EM[lng(alvo.lang)], l1 = m.apr_1.replace('{nome}', esc(alvo.nome.split(' ')[0])), lk = `${SITE}/app/?ref=${alvo.cod}`;
          await email(alvo.email, m.apr_a, carta(m.apr_t,
            `<p style="margin:0 0 12px">${l1}</p><p style="margin:0 0 12px">${m.apr_2}</p>${m.apr_4 ? `<p style="margin:0 0 12px">${m.apr_4}</p>` : ''}<p style="margin:0">${m.apr_3} <a href="${lk}" style="color:#15242f">${lk}</a></p>`,
            [m.apr_b, `${SITE}/app/`], alvo.lang), `${m.apr_1.replace('{nome}', alvo.nome.split(' ')[0])}\n${m.apr_2}\n${SITE}/app/\n${m.apr_3} ${lk}`);
        }
      } else if (c.o === 'recusar' || c.o === 'bloquear') {
        if (admin(alvo)) return sai({ erro: 'sem_permissao' }, 403);
        alvo.status = c.o === 'recusar' ? 'recusado' : 'bloqueado'; await grava(`u/${alvo.id}.json`, alvo); await crm(alvo);
      } else if (c.o === 'exporta_sim' || c.o === 'exporta_nao') {   // libera ou tira o direito de salvar o relatório em PDF, imprimir e baixar o KML
        alvo.exporta = c.o === 'exporta_sim'; await grava(`u/${alvo.id}.json`, alvo);
      } else if (c.o === 'encerrar') {   // desconecta a conta de todos os aparelhos; a pessoa entra de novo com um código
        alvo.sess = []; await grava(`u/${alvo.id}.json`, alvo);
      } else return sai({ erro: 'acao' }, 400);
      return sai({ ok: true, usuario: paraPainel(alvo) });
    }
    return sai({ erro: 'acao' }, 400);
  } catch { return sai({ erro: 'banco' }); }
}
