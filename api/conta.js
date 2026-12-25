// Contas do Raio-X (/app): cadastro com aprovação, entrada por código enviado por e-mail (sem senha),
// indicação, pedido de laudo ao advogado recomendado e painel de acessos (/app/admin/).
// Guarda tudo no cofre (api/_cofre.js). E-mails saem pela Brevo, com a BREVO_API_KEY que o site já usa.
//   RAIOX_ADMINS  (opcional) e-mails que abrem o painel, separados por vírgula. Sem ela: info@terraventos.com
// Quem tem e-mail de administrador entra aprovado. Os demais ficam pendentes até alguém aprovar no painel.
// Não há plano pago nem cobrança: o acesso é gratuito nesta fase. Nenhuma chave ou dado de cliente fica neste repositório.
import { randomInt } from 'node:crypto';
import { temCofre, le, grava, vaga, apaga, lista, todos, marca, igual, idDe, ficha, leFicha, limite, anota } from './_cofre.js';

const SITE = 'https://www.terraventos.com';
const ADMINS = () => (process.env.RAIOX_ADMINS || 'info@terraventos.com').toLowerCase().split(/[,\s]+/).filter(Boolean);
const PERFIS = { comprador: 'Comprador', advogado: 'Advogado', vendedor: 'Vendedor ou proprietário', corretor: 'Corretor', arquiteto: 'Arquiteto ou incorporador', outro: 'Outro', equipe: 'Equipe' };
const EMAIL = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/;
const agora = () => new Date().toISOString();
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const limpa = (s, n = 80) => String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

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
export const carta = (titulo, corpo, botao) => `<!doctype html><html lang="pt-BR"><body style="margin:0;background:#f5f0e7;font-family:Arial,Helvetica,sans-serif;color:#1c2a33">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f0e7"><tr><td align="center" style="padding:28px 14px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:14px"><tr><td style="padding:30px 28px">
<img src="${SITE}/app/img/logo-email.png" width="150" alt="Terra Ventos" style="display:block;border:0;margin:0 0 22px -10px">
<h1 style="margin:0 0 14px;font-size:22px;line-height:1.25;color:#15242f">${titulo}</h1>
<div style="font-size:16px;line-height:1.55">${corpo}</div>
${botao ? `<p style="margin:24px 0 0"><a href="${botao[1]}" style="display:inline-block;background:#15242f;color:#ffffff;text-decoration:none;font-weight:bold;border-radius:10px;padding:13px 22px">${botao[0]}</a></p>` : ''}
</td></tr></table>
<p style="max-width:520px;margin:16px auto 0;font-size:12px;line-height:1.5;color:#5f6a6c">Terra Ventos · CRECI/CE 31013 · terraventos.com<br>O Raio-X é uma triagem com dados públicos. Não é laudo, parecer jurídico nem certidão.</p>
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
const publico = (u) => ({ nome: u.nome, email: u.email, perfil: u.perfil, status: u.status, cod: u.cod, ind: u.ind || { cad: 0, apr: 0 }, admin: admin(u) });
const paraPainel = (u) => ({ id: u.id, nome: u.nome, email: u.email, rede: u.rede, perfil: PERFIS[u.perfil] || u.perfil, status: u.status, cod: u.cod, ref: u.ref || '', ind: u.ind || { cad: 0, apr: 0 },
  criado: u.criado, confirmado: u.confirmado || null, aprovado: u.aprovado || null, ultimo: u.ultimo || null, visitas: u.visitas || 0, admin: admin(u) });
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
  const ok = await email(u.email, `${cod} é o seu código do Raio-X`, carta('Seu código de entrada',
    `<p style="margin:0 0 16px">Use este código para entrar no Raio-X do litoral. Ele vale por 15 minutos.</p><p style="margin:0 0 16px;font-size:34px;font-weight:bold;letter-spacing:6px;color:#15242f">${cod}</p><p style="margin:0;font-size:14px;color:#5f6a6c">Se você não pediu este código, ignore este e-mail.</p>`),
    `Seu código para entrar no Raio-X do litoral: ${cod}\nEle vale por 15 minutos.\nSe você não pediu este código, ignore este e-mail.`);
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
      return sai({ cofre: !!d, lista: (await lista('')).includes('saude.json'), trava: !t2, primeira: t1, email: !!process.env.BREVO_API_KEY });
    }
    const mail = String(c.email || '').trim().toLowerCase().slice(0, 120);

    if (c.a === 'cadastro') {
      if (c.site) return sai({ ok: true });   // campo invisível: só robô preenche
      const nome = limpa(c.nome), red = rede(c.rede);
      if (nome.length < 3) return sai({ erro: 'nome' }, 400);
      if (!EMAIL.test(mail)) return sai({ erro: 'email_invalido' }, 400);
      if (!red) return sai({ erro: 'rede' }, 400);
      if (!PERFIS[c.perfil] || c.perfil === 'equipe') return sai({ erro: 'perfil' }, 400);
      if (c.aceite !== true) return sai({ erro: 'aceite' }, 400);
      if (!(await limite(req, 'cad', 8))) return sai({ erro: 'muitos' }, 429);
      const id = idDe(mail);
      let u = await le(`u/${id}.json`);
      if (u && u.status !== 'novo') { const e = await mandaCodigo(u); return e ? sai({ erro: e }) : sai({ ok: true, existe: true }); }
      if (!u) {
        let ref = String(c.ref || '').toUpperCase();
        if (!/^[A-Z0-9]{6}$/.test(ref) || !(await le(`r/${ref}.json`).catch(() => null))) ref = '';
        u = { id, email: mail, status: 'novo', cod: await novoCodigo(id), ref, ind: { cad: 0, apr: 0 }, criado: agora() };
      }
      Object.assign(u, { nome, rede: red, perfil: c.perfil, aceite: `cadastro|${agora()}` });
      const e = await mandaCodigo(u);
      return e ? sai({ erro: e }) : sai({ ok: true });
    }

    if (c.a === 'codigo') {
      if (!EMAIL.test(mail)) return sai({ erro: 'email_invalido' }, 400);
      const id = idDe(mail);
      let u = await le(`u/${id}.json`);
      if (!u && ADMINS().includes(mail)) u = { id, email: mail, nome: 'Equipe Terra Ventos', rede: '', perfil: 'equipe', status: 'novo', cod: await novoCodigo(id), ref: '', ind: { cad: 0, apr: 0 }, criado: agora() };
      if (!u) { await espera(400); return sai({ erro: 'sem_cadastro' }); }
      const e = await mandaCodigo(u);
      return e ? sai({ erro: e }) : sai({ ok: true });
    }

    if (c.a === 'entrar') {
      const cod = String(c.codigo || '').replace(/\D/g, ''), id = idDe(mail), u = EMAIL.test(mail) ? await le(`u/${id}.json`) : null;
      if (!u || !u.login || cod.length !== 6) { await espera(400); return sai({ erro: 'codigo' }); }
      if (Date.now() > u.login.ate) return sai({ erro: 'expirou' });
      let k = 0;   // cada tentativa ocupa uma de 5 vagas; acabaram as vagas, só com código novo
      for (; k < 5; k++) if (await vaga(`t/${id}-${u.login.n}-${k}.json`)) break;
      if (k === 5) return sai({ erro: 'tentativas' });
      if (!igual(marca(`cod|${id}|${u.login.n}|${cod}`), u.login.h)) return sai({ erro: 'codigo' });
      apaga([0, 1, 2, 3, 4].map((x) => `t/${id}-${u.login.n}-${x}.json`));
      const primeira = u.status === 'novo';
      delete u.login; u.ultimo = agora();
      if (primeira) { u.status = admin(u) ? 'aprovado' : 'pendente'; u.confirmado = agora(); if (admin(u)) u.aprovado = agora(); }
      await grava(`u/${id}.json`, u);
      if (primeira && u.status === 'pendente') {
        await somaIndicacao(u.ref, 'cad');
        await avisaAdmins(`Novo pedido de acesso ao Raio-X: ${u.nome}`, carta('Novo pedido de acesso',
          `<p style="margin:0 0 6px"><b>${esc(u.nome)}</b> (${esc(PERFIS[u.perfil])})</p><p style="margin:0 0 6px">${esc(u.email)}</p><p style="margin:0 0 6px"><a href="${esc(u.rede)}" style="color:#15242f">${esc(u.rede)}</a></p>${u.ref ? `<p style="margin:0 0 6px">Veio pelo link de indicação ${esc(u.ref)}.</p>` : ''}<p style="margin:14px 0 0">Confira o perfil e aprove ou recuse no painel.</p>`,
          ['Abrir o painel de acessos', `${SITE}/app/admin/`]), `Novo pedido de acesso ao Raio-X\n${u.nome} (${PERFIS[u.perfil]})\n${u.email}\n${u.rede}\n${u.ref ? 'Indicação: ' + u.ref + '\n' : ''}Painel: ${SITE}/app/admin/`, u.email);
      }
      return sai({ ok: true, t: ficha(id), eu: publico(u) });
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

    /* daqui para baixo, só com sessão */
    const id = leFicha(c.t), u = id ? await le(`u/${id}.json`) : null;
    if (!u || u.status === 'novo') return sai({ erro: 'sessao' }, 401);

    if (c.a === 'eu') {
      if (c.v && u.status === 'aprovado') { anota(u, req, c.pg, c.ev); if (typeof c.aceite === 'string' && c.aceite) u.aceite = c.aceite.slice(0, 40); await grava(`u/${id}.json`, u); }
      return sai({ eu: publico(u) });
    }

    if (!admin(u) || u.status !== 'aprovado') return sai({ erro: 'sem_permissao' }, 403);
    if (c.a === 'adm_lista') {
      const [us, eq, pd, vg] = await Promise.all([todos('u'), todos('e'), todos('p'), le('g/estado.json').catch(() => null)]);
      return sai({ vigia: vg ? { ultima: vg.ultima, itens: Object.entries(vg.itens).map(([id, x]) => ({ id, n: x.n, u: x.u, manual: !!x.manual, visto: x.visto || null, mudou: x.mudou || null, pendente: !!x.pendente, falhas: x.falhas || 0, erro: x.erro || '', novo: x.novo || [] })) } : null, laudos: pd.sort((a, b) => String(b.em).localeCompare(String(a.em))).slice(0, 200), usuarios: us.filter((x) => x.status !== 'novo' || Date.now() - Date.parse(x.criado) < 7 * 864e5).map(paraPainel), equipe: eq.map((x) => ({ email: x.email, visitas: x.visitas || 0, ultimo: x.ultimo || null })) });
    }
    if (c.a === 'adm_vigia') {   // marca uma fonte como revisada depois que alguém conferiu a mudança
      const vg = await le('g/estado.json'), it = vg && vg.itens[String(c.id || '')];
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
        return sai({ ok: true, apagado: alvo.id });
      }
      if (c.o === 'aprovar') {
        const antes = alvo.aprovado; alvo.status = 'aprovado'; alvo.aprovado = alvo.aprovado || agora();
        await grava(`u/${alvo.id}.json`, alvo);
        if (!antes) {
          await somaIndicacao(alvo.ref, 'apr');
          await email(alvo.email, 'Seu acesso ao Raio-X do litoral está liberado', carta('Seu acesso está liberado',
            `<p style="margin:0 0 12px">Olá, ${esc(alvo.nome.split(' ')[0])}. Você já pode usar o Raio-X do litoral para conferir terrenos antes de comprar.</p><p style="margin:0 0 12px">Para entrar, informe este e-mail e digite o código que enviamos na hora. Não há senha.</p><p style="margin:0">Quer convidar alguém? Seu link: <a href="${SITE}/app/?ref=${alvo.cod}" style="color:#15242f">${SITE}/app/?ref=${alvo.cod}</a></p>`,
            ['Abrir o Raio-X', `${SITE}/app/`]), `Seu acesso ao Raio-X do litoral está liberado.\nEntre em ${SITE}/app/ com este e-mail. Enviamos um código na hora, sem senha.\nSeu link para convidar: ${SITE}/app/?ref=${alvo.cod}`);
        }
      } else if (c.o === 'recusar' || c.o === 'bloquear') {
        if (admin(alvo)) return sai({ erro: 'sem_permissao' }, 403);
        alvo.status = c.o === 'recusar' ? 'recusado' : 'bloqueado'; await grava(`u/${alvo.id}.json`, alvo);
      } else return sai({ erro: 'acao' }, 400);
      return sai({ ok: true, usuario: paraPainel(alvo) });
    }
    return sai({ erro: 'acao' }, 400);
  } catch { return sai({ erro: 'banco' }); }
}
