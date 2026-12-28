/* Medição de uso do site e do app (Google Analytics 4). Um arquivo só, carregado no site (index.html), no mapa público e nas páginas do app.
   - Sem o código da propriedade em ID, este arquivo não faz nada: nem aviso, nem pedido ao Google.
   - Só mede depois que a pessoa aceita (LGPD). A escolha fica em localStorage['tv-medir'] ('sim' ou 'nao') e pode ser trocada em window.Medir.escolha().
   - Privacidade: manda só o caminho da página. Nunca manda o que vem depois de # ou ? (no app, o # leva a localização do terreno),
     nem e-mail, nome, telefone ou coordenada. Não ponha esses dados em eventos.
   - Site e app ficam na mesma propriedade, separados pelo grupo de conteúdo: 'site', 'mapa' ou 'app'.
   - No Google Analytics, a visualização de página por mudança de histórico, a pesquisa no site e a interação com formulário estão desligadas
     de propósito: quem conta a troca de página do site é este arquivo, sempre só com o caminho.
   - Domínios do Google usados aqui estão liberados na política de conteúdo do vercel.json. */
(() => {
  const ID = 'G-2TK9M2M4Q2';   // propriedade GA4 "terraventos.com" (conta info@), fluxo "Site, mapa e app". Não é segredo. Vazio desliga tudo.
  const K = 'tv-medir', w = window, d = document;
  const le = () => { try { return localStorage.getItem(K) || ''; } catch (e) { return ''; } };
  const poe = (v) => { try { localStorage.setItem(K, v); } catch (e) { /* sem armazenamento: pergunta de novo na próxima visita */ } };
  const grupo = /^\/app(\/|$)/.test(location.pathname) ? 'app' : /^\/mapa(\/|$)/.test(location.pathname) ? 'mapa' : 'site';
  const pagina = () => location.origin + location.pathname;
  let ligado = false;
  w.dataLayer = w.dataLayer || []; function gtag() { w.dataLayer.push(arguments); }
  const liga = () => {
    if (ligado || !ID) return; ligado = true;
    const s = d.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ID); d.head.appendChild(s);
    gtag('js', new Date());
    gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' });
    gtag('config', ID, { anonymize_ip: true, allow_google_signals: false, allow_ad_personalization_signals: false, content_group: grupo, page_location: pagina(), page_referrer: d.referrer ? d.referrer.split(/[#?]/)[0] : '' });
  };
  /* evento com nome e, no máximo, textos curtos sem dado pessoal: Medir('raiox_resultado', {risco:'critico'}) */
  const Medir = (nome, p = {}) => { if (ligado) gtag('event', String(nome).slice(0, 40), { content_group: grupo, page_location: pagina(), ...p }); };
  const aviso = () => {
    if (d.getElementById('tvMedir')) return;
    const b = d.createElement('div'); b.id = 'tvMedir'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Medição de uso');
    b.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom) + var(--barra,0px));z-index:9000;max-width:520px;margin:0 auto;padding:14px 16px;border-radius:14px;background:#0f1e28;color:#fff;font:14px/1.45 system-ui,-apple-system,"Segoe UI",Arial,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.25)';
    const t = d.createElement('p'); t.style.cssText = 'margin:0 0 10px'; t.textContent = 'Podemos medir, de forma anônima, como o site é usado? Isso nos ajuda a melhorá-lo. Sem anúncios e sem dados pessoais.';
    const bt = (rot, cheio) => { const x = d.createElement('button'); x.type = 'button'; x.textContent = rot; x.style.cssText = 'min-height:40px;padding:0 16px;margin-right:8px;border-radius:20px;font:600 14px system-ui,-apple-system,"Segoe UI",Arial,sans-serif;cursor:pointer;border:1px solid #fff;' + (cheio ? 'background:#fff;color:#0f1e28' : 'background:transparent;color:#fff'); return x; };
    const sim = bt('Pode medir', true), nao = bt('Agora não', false);
    sim.onclick = () => { poe('sim'); b.remove(); liga(); }; nao.onclick = () => { poe('nao'); b.remove(); };
    b.append(t, sim, nao); (d.body || d.documentElement).appendChild(b);
  };
  Medir.escolha = () => { poe(''); aviso(); };
  w.Medir = Medir;
  if (!ID) return;
  // só mede no site de verdade; em endereço de teste ou de prévia, só com ?medir=1
  if (!/(^|\.)terraventos\.com$/.test(location.hostname) && !/[?&]medir=1/.test(location.search)) return;
  const comeca = () => { const e = le(); if (e === 'sim') liga(); else if (e !== 'nao') aviso(); };
  d.readyState === 'loading' ? d.addEventListener('DOMContentLoaded', comeca) : comeca();
  /* site (React): cada troca de página conta como uma visualização, só com o caminho */
  let caminho = location.pathname;
  const trocou = () => setTimeout(() => { if (location.pathname === caminho) return; caminho = location.pathname; Medir('page_view', { page_title: d.title }); }, 300);
  for (const f of ['pushState', 'replaceState']) { const o = history[f]; history[f] = function () { const r = o.apply(this, arguments); trocou(); return r; }; }
  w.addEventListener('popstate', trocou);
  /* no app: conta cada Raio-X concluído, sem nenhum dado do terreno */
  const res = d.getElementById('res');
  if (res) { let tinha = false; new MutationObserver(() => { const tem = !!res.querySelector('.verd'); if (tem && !tinha) Medir('raiox_resultado'); tinha = tem; }).observe(res, { childList: true, subtree: true }); }
})();
