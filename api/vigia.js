// Vigia das fontes do Raio-X. A cada 15 dias (cron do Vercel, dias 1 e 15) relê as páginas oficiais da lista
// public/app/dados/vigia.json, compara com a leitura anterior e avisa os administradores por e-mail do que mudou.
// Guarda a última leitura no cofre (g/). Não altera nenhum dado do app: quem atualiza é uma pessoa, depois do aviso.
//   GET /api/vigia            roda a conferência (no máximo uma vez a cada 20 horas, para ninguém abusar do endereço)
//   GET /api/vigia?a=estado   resumo público: quando foi a última conferência e quantas fontes mudaram
//   GET /api/vigia?a=pautas   público, para o agente do blog: fontes que mudaram nos últimos 120 dias, com o texto novo. É pista, não fato conferido
// Com a variável CRON_SECRET no Vercel, só o cron consegue disparar a conferência.
import { createHash } from 'node:crypto';
import { temCofre, le, grava } from './_cofre.js';
import { carta, avisaAdmins } from './conta.js';

const SITE = 'https://www.terraventos.com';
const sha = (x) => createHash('sha256').update(x).digest('hex').slice(0, 32);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// rodapé com o ano, "todos os direitos reservados" e afins mudam sozinhos (na virada do ano, por exemplo) e não são mudança de conteúdo
const ruido = (x) => /^\s*(©|&copy;|\(c\)|copyright\b)|todos os direitos reservados|^\W*(19|20)\d\d\W*$/i.test(x);
// o texto que uma pessoa leria na página, uma linha por bloco: é o que se compara entre uma leitura e outra
function linhasDe(html) {
  const t = String(html).replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/<\/?(p|div|li|tr|td|th|h\d|br|a|section|article|option|Name|Title|FeatureType)\b[^>]*>/gi, '\n').replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/[\t\r ]+/g, ' ');
  return [...new Set(t.split('\n').map((x) => x.trim().slice(0, 300)).filter((x) => x.length > 5 && !ruido(x)))].slice(0, 5000);
}
async function leFonte(it) {
  const r = await fetch(it.u, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; RaioX-TerraVentos/1.0; +https://www.terraventos.com/app/)', accept: 'text/html,application/xml,application/json;q=0.9,*/*;q=0.8', 'accept-language': 'pt-BR,pt;q=0.9' } });
  if (!r.ok) throw Error('resposta ' + r.status);
  const tipo = r.headers.get('content-type') || '', tam = +(r.headers.get('content-length') || 0);
  if (!/html|xml|json|text/.test(tipo) || tam > 12e6) { r.body && r.body.cancel().catch(() => {}); return { sig: sha([tam, r.headers.get('etag'), r.headers.get('last-modified')].join('|')), linhas: null }; }
  const corpo = await r.text(), linhas = /json/.test(tipo) ? [...new Set(corpo.split(/[{}\[\],]+/).map((x) => x.trim().slice(0, 300)).filter((x) => x.length > 5))].slice(0, 5000) : linhasDe(corpo);   // JSON: um campo por linha
  if (linhas.length < 3) throw Error('página vazia');
  return { sig: sha(linhas.join('\n')), linhas };
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!temCofre()) return res.status(200).json({ erro: 'sem_banco' });
  try {
    const est = (await le('g/estado.json')) || { ultima: null, itens: {} };
    const resumo = () => { const v = Object.values(est.itens); return { ultima: est.ultima, fontes: v.filter((x) => !x.manual).length, mudaram: v.filter((x) => x.pendente).length, fora: v.filter((x) => x.falhas >= 2).length }; };
    if ((req.query || {}).a === 'estado') return res.status(200).json(resumo());
    if ((req.query || {}).a === 'pautas') {   // só o que ainda está na lista vigiada, mudou de verdade (não só rodapé) e é recente
      const ids = await fetch(process.env.RAIOX_VIGIA_LISTA || `${SITE}/app/dados/vigia.json`, { signal: AbortSignal.timeout(8000) }).then((r) => r.json()).then((l) => new Set(l.map((x) => x.id))).catch(() => null);
      const desde = Date.now() - 120 * 864e5;
      const mudancas = Object.entries(est.itens).filter(([id, x]) => (!ids || ids.has(id)) && !x.manual && x.mudou && Date.parse(x.mudou) > desde && !((x.novo || []).length && x.novo.every(ruido)))
        .map(([, x]) => ({ fonte: x.n, url: x.u, mudou_em: x.mudou, revisada: !x.pendente, texto_novo: (x.novo || []).filter((l) => !ruido(l)) })).sort((a, b) => (a.mudou_em < b.mudou_em ? 1 : -1));
      return res.status(200).json({ ultima: est.ultima, aviso: 'Pistas de pauta, não fatos conferidos. Abra a página oficial e leia o texto antes de escrever. Fonte com revisada=false ainda não foi conferida pela equipe.', mudancas });
    }
    const seg = process.env.CRON_SECRET;
    if (seg && req.headers.authorization !== `Bearer ${seg}`) return res.status(401).json({ erro: 'sem_permissao' });
    if (est.ultima && Date.now() - Date.parse(est.ultima) < +(process.env.RAIOX_VIGIA_HORAS ?? 20) * 36e5) return res.status(200).json({ ...resumo(), rodou: false });
    const lista = await fetch(process.env.RAIOX_VIGIA_LISTA || `${SITE}/app/dados/vigia.json`, { signal: AbortSignal.timeout(10000) }).then((r) => r.json());
    const agora = new Date().toISOString(), primeira = !est.ultima, mudou = [], fora = [];
    await Promise.all(lista.map(async (it) => {
      const a = est.itens[it.id] || {}, n = { ...a, n: it.n, u: it.u, manual: !!it.manual };
      est.itens[it.id] = n;
      if (it.manual) return;
      if (n.pendente && (n.novo || []).length && n.novo.every(ruido)) n.pendente = false;   // alerta antigo que era só rodapé: baixa sozinho
      try {
        const { sig, linhas } = await leFonte(it);
        n.visto = agora; n.falhas = 0; n.erro = '';
        if (a.sig && a.sig !== sig) {
          const antes = linhas ? new Set((((await le(`g/t/${it.id}.json`).catch(() => null)) || {}).linhas || []).filter((x) => !ruido(x))) : null;
          const novo = linhas && antes && antes.size ? linhas.filter((x) => !antes.has(x)) : [];
          // leitura guardada antes do filtro de rodapé: se nada entrou nem saiu além do ruído, não é mudança
          if (!(linhas && antes && antes.size && !novo.length && antes.size === linhas.length)) { n.novo = novo.slice(0, 8); n.mudou = agora; n.pendente = true; mudou.push(n); }
        }
        if (linhas && a.sig !== sig) await grava(`g/t/${it.id}.json`, { em: agora, linhas });
        n.sig = sig;
      } catch (e) { n.falhas = (a.falhas || 0) + 1; n.erro = String(e && e.message || e).slice(0, 80); if (n.falhas >= 2 || primeira) fora.push(n); }
    }));
    for (const id of Object.keys(est.itens)) if (!lista.some((x) => x.id === id)) delete est.itens[id];
    est.ultima = agora;
    await grava('g/estado.json', est);
    const lidas = Object.values(est.itens).filter((x) => !x.manual && x.visto === agora).length, manuais = Object.values(est.itens).filter((x) => x.manual);
    const li = (x, extra) => `<li style="margin:0 0 10px"><a href="${esc(x.u)}" style="color:#15242f;font-weight:bold">${esc(x.n)}</a>${extra}</li>`;
    const assunto = primeira ? `Vigia das fontes ligado: ${lidas} fontes lidas` : mudou.length || fora.length ? `Vigia das fontes: ${mudou.length} ${mudou.length === 1 ? 'mudou' : 'mudaram'}${fora.length ? `, ${fora.length} fora do ar` : ''}` : `Vigia das fontes: tudo igual em ${lidas} fontes`;
    await avisaAdmins(assunto, carta(primeira ? 'Vigia das fontes ligado' : 'Conferência das fontes',
      `<p style="margin:0 0 14px">${primeira ? `Primeira leitura feita: ${lidas} fontes oficiais guardadas como referência. A partir de agora, a cada 15 dias o vigia relê cada uma e avisa o que mudou.` : `${lidas} fontes relidas. ${mudou.length ? 'Estas mudaram desde a última conferência:' : 'Nenhuma mudou desde a última conferência.'}`}</p>
      ${mudou.length ? `<ul style="margin:0 0 14px;padding-left:20px">${mudou.map((x) => li(x, x.novo && x.novo.length ? `<br><span style="font-size:14px;color:#5f6a6c">Texto novo na página: ${x.novo.map(esc).join(' · ')}</span>` : '<br><span style="font-size:14px;color:#5f6a6c">O arquivo ou a página mudou. Abra para ver.</span>')).join('')}</ul><p style="margin:0 0 14px">Confira cada uma, atualize o dado no app e marque como revisada no painel.</p>` : ''}
      ${fora.length ? `<p style="margin:0 0 6px"><b>Não consegui ler:</b></p><ul style="margin:0 0 14px;padding-left:20px">${fora.map((x) => li(x, ` <span style="font-size:14px;color:#5f6a6c">(${esc(x.erro)})</span>`)).join('')}</ul>` : ''}
      ${manuais.length ? `<p style="margin:0;font-size:14px;color:#5f6a6c">Conferir à mão, porque são pastas do Google Drive: ${manuais.map((x) => `<a href="${esc(x.u)}" style="color:#15242f">${esc(x.n)}</a>`).join('; ')}.</p>` : ''}`,
      ['Abrir o painel', `${SITE}/app/admin/`]), `${assunto}\n${mudou.map((x) => `Mudou: ${x.n} ${x.u}`).join('\n')}\n${fora.map((x) => `Fora do ar: ${x.n} (${x.erro})`).join('\n')}\nPainel: ${SITE}/app/admin/`);
    return res.status(200).json({ ...resumo(), rodou: true, lidas, mudou: mudou.map((x) => x.n), fora_do_ar: fora.map((x) => `${x.n}: ${x.erro}`) });
  } catch { return res.status(200).json({ erro: 'banco' }); }
}
