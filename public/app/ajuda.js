/* Ajuda e feedback do Raio-X. Vale em todas as páginas do app, para a equipe e para convidados.
   - Completa a caixa "Como usar" (#ajuda) com conta, aparelhos e exportação, e com "Fale com a gente": problema, ideia ou dúvida.
   - Depois de um Raio-X, pergunta se ajudou (uma vez a cada 14 dias).
   Tudo vai para /api/conta (a:'recado'): fica no cofre e aparece no painel de acessos. Nunca manda o endereço completo da página,
   porque o trecho depois do # leva a localização do terreno: vai só o caminho (/app/, /app/precos/...). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const le = (k) => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const poe = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sem armazenamento: só não lembra */ } };
  const manda = (d) => fetch('/api/conta', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ a: 'recado', t: le('tv-raiox-sessao'), email: le('tv-raiox-email'), pg: location.pathname, tela: innerWidth + 'x' + innerHeight, lang: (document.documentElement.lang || 'pt').slice(0, 2), ...d }),
    signal: AbortSignal.timeout(25000) }).then((r) => r.json()).catch(() => ({ erro: 'conexao' }));
  const ERRO = { texto: 'Escreva pelo menos uma frase.', muitos: 'Muitos envios hoje. Tente amanhã ou fale com a gente no WhatsApp.' };
  const erro = (r) => ERRO[r.erro] || 'Não foi possível enviar agora. Tente de novo em instantes.';

  /* ---- caixa de ajuda ---- */
  const aj = $('#ajuda');
  if (aj && !$('.aj-fb', aj)) {
    aj.insertAdjacentHTML('beforeend', `
  <details><summary>Conta, aparelhos e exportação</summary><ul>
    <li><b>Entrar.</b> Com o seu e-mail e o código de 6 números que chega nele. Não há senha para guardar.</li>
    <li><b>Aparelhos.</b> Cada conta vale em 2 aparelhos, por exemplo celular e computador. Ao entrar num terceiro, o mais antigo é desconectado, e você recebe um e-mail a cada aparelho novo.</li>
    <li><b>A conta é pessoal.</b> O resultado leva o e-mail da conta. Para dar acesso a outra pessoa, use o seu link de convite em "Minha conta e convites".</li>
    <li><b>PDF, impressão e KML.</b> São liberados conta a conta. Se o botão avisar que não está liberado, peça pelo WhatsApp que aparece na tela.</li>
  </ul></details>
  <section class="aj-fb" aria-labelledby="ajFbT">
    <h3 id="ajFbT">Fale com a gente</h3>
    <p>Algo não funcionou, ficou uma dúvida ou você tem uma ideia? Lemos tudo.</p>
    <div class="aj-bt"><button type="button" data-fb="erro">Relatar um problema</button><button type="button" data-fb="ideia">Sugerir uma melhoria</button><button type="button" data-fb="duvida">Tirar uma dúvida</button></div>
    <form class="aj-f" hidden novalidate>
      <label for="ajTx" id="ajRot"></label>
      <textarea id="ajTx" rows="5" maxlength="1500" required></textarea>
      <input type="text" name="site" tabindex="-1" autocomplete="off" aria-hidden="true" class="aj-hp">
      <p class="aj-n">Vão junto: a página em que você está, o tamanho da tela e o navegador. A localização do terreno não vai.</p>
      <div class="aj-bt"><button type="submit" class="pri">Enviar</button><button type="button" data-fb="volta">Cancelar</button></div>
    </form>
    <p class="aj-s" role="status"></p>
  </section>`);
    const f = $('.aj-f', aj), tx = $('#ajTx'), st = $('.aj-s', aj), bts = $('.aj-fb > .aj-bt', aj); let tipo = 'ideia';
    const ROT = { erro: 'O que aconteceu? Diga o que você fez e o que apareceu na tela.', ideia: 'O que tornaria o Raio-X melhor para você?', duvida: 'Qual é a sua dúvida?' };
    $('.aj-fb', aj).addEventListener('click', (e) => {
      const b = e.target.closest('[data-fb]'); if (!b) return;
      if (b.dataset.fb === 'volta') { f.hidden = true; bts.hidden = false; st.textContent = ''; return; }
      tipo = b.dataset.fb; $('#ajRot').textContent = ROT[tipo]; f.hidden = false; bts.hidden = true; st.textContent = ''; tx.focus();
    });
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); const b = $('[type=submit]', f); if (tx.value.trim().length < 5) { st.textContent = ERRO.texto; tx.focus(); return; }
      b.disabled = true; st.textContent = 'Enviando…';
      const r = await manda({ tipo, texto: tx.value, site: f.site.value }); b.disabled = false;
      if (!r.ok) { st.textContent = erro(r); return; }
      tx.value = ''; f.hidden = true; bts.hidden = false; st.textContent = 'Recebido. Obrigado por ajudar a melhorar o Raio-X.';
    });
  }
  /* atalho no menu */
  const sair = $('#btSair'), menu = $('#menu');
  if (menu && !$('#mnAjuda')) { const a = document.createElement('a'); a.href = '#'; a.id = 'mnAjuda'; a.dataset.faz = 'ajuda'; a.textContent = 'Ajuda e feedback'; sair && sair.parentNode === menu ? menu.insertBefore(a, sair) : menu.appendChild(a); }

  /* ---- "isto ajudou?" depois de um resultado ---- */
  const res = $('#res'), K = 'tv-raiox-opina', DIAS = 14;
  const devo = () => Date.now() - (+le(K) || 0) > DIAS * 864e5;
  const pergunta = () => {
    if (!res || !$('.verd', res) || $('.opina', res) || !devo()) return;
    res.insertAdjacentHTML('beforeend', `<section class="opina" aria-labelledby="opT"><h3 id="opT">Este Raio-X ajudou?</h3>
      <div class="aj-bt" role="group" aria-labelledby="opT"><button type="button" data-n="3">Ajudou</button><button type="button" data-n="2">Em parte</button><button type="button" data-n="1">Não ajudou</button></div>
      <form class="op-f" hidden novalidate><label for="opTx">O que faltou ou o que você mudaria? (opcional)</label><textarea id="opTx" rows="3" maxlength="1500"></textarea>
      <div class="aj-bt"><button type="submit" class="pri">Enviar</button></div></form><p class="aj-s" role="status"></p></section>`);
    const o = $('.opina', res), f = $('.op-f', o), st = $('.aj-s', o); let nota = 0;
    o.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-n]'); if (!b) return;
      nota = +b.dataset.n; poe(K, String(Date.now())); $('.aj-bt', o).hidden = true; f.hidden = false; st.textContent = 'Anotado, obrigado.';
      manda({ tipo: 'nota', nota });
    });
    f.addEventListener('submit', async (e) => {
      e.preventDefault(); const tx = $('#opTx'); if (tx.value.trim().length < 5) { f.hidden = true; return; }
      const r = await manda({ tipo: 'nota', nota, texto: tx.value, segue: true });
      if (!r.ok) { st.textContent = erro(r); return; }
      f.hidden = true; st.textContent = 'Recebido. Obrigado por ajudar a melhorar o Raio-X.';
    });
  };
  if (res) { new MutationObserver(pergunta).observe(res, { childList: true, subtree: true }); pergunta(); }

  /* ---- tour de boas-vindas: na primeira entrada no mapa, mostra as funções principais, uma por vez; cada toque fecha a atual e abre a próxima ---- */
  const KT = 'tv-raiox-tour';
  const PASSOS = [
    ['#busca', 'Comece por aqui', 'Cole o link do Google Maps, uma coordenada ou o nome do lugar. O Raio-X abre o terreno no mapa e analisa.'],
    ['#drop', 'Ou envie um arquivo', 'KMZ, PDF ou foto do documento do terreno. O arquivo é lido no seu aparelho e não sai dele.'],
    ['#btTopMapa, #btTop', 'Melhores escolhas', 'Um toque mostra os imóveis à venda mais bem colocados em documentação, preço e localização.'],
    ['#btCamadas', 'Camadas do mapa', 'Ligue e desligue zoneamento, áreas protegidas, terrenos da União e as outras bases.'],
    ['.abas', 'Mais ferramentas', 'Preços de mercado, Simulador de retorno e Leis por município ficam nesta barra.'],
    ['.top [data-faz=ajuda]', 'Ajuda e feedback', 'Dúvida, problema ou ideia? Toque no ponto de interrogação a qualquer momento.'],
  ];
  const visivel = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(e).visibility !== 'hidden'; };
  function tour() {
    const P = PASSOS.map(([s, t, x]) => { const e = [...document.querySelectorAll(s)].find(visivel); return [e, s.startsWith('#btTopMapa') && e ? (e.querySelector('b') || e).textContent.trim() : t, x]; }).filter((p) => p[0]);   // o botão dourado leva o nome no idioma da pessoa
    if (!P.length || $('.tour')) return;
    const T = document.createElement('div'); T.className = 'tour'; T.setAttribute('role', 'dialog'); T.setAttribute('aria-modal', 'true'); T.setAttribute('aria-label', 'Tour de boas-vindas');
    T.innerHTML = '<div class="tour-foco"></div><div class="tour-b"><p class="tour-n"></p><h3></h3><p class="tour-x"></p><div class="aj-bt"><button type="button" class="pri" data-t="mais"></button><button type="button" data-t="fim">Pular o tour</button></div></div>';
    document.body.appendChild(T);
    const foco = $('.tour-foco', T), bal = $('.tour-b', T); let i = 0;
    const fim = () => { poe(KT, '1'); T.remove(); removeEventListener('resize', poePasso); };
    function poePasso() {
      const [el, t, x] = P[i], r = el.getBoundingClientRect(), m = 6;
      Object.assign(foco.style, { left: r.left - m + 'px', top: r.top - m + 'px', width: r.width + 2 * m + 'px', height: r.height + 2 * m + 'px' });
      $('.tour-n', T).textContent = `${i + 1} de ${P.length}`; $('h3', T).textContent = t; $('.tour-x', T).textContent = x; $('[data-t=mais]', T).textContent = i === P.length - 1 ? 'Começar a usar' : 'Entendi, próximo';
      const bw = Math.min(340, innerWidth - 24); bal.style.width = bw + 'px'; const bh = bal.offsetHeight, embaixo = r.bottom + 14 + bh < innerHeight || r.top - 14 - bh < 0;
      bal.style.left = Math.max(12, Math.min(innerWidth - bw - 12, r.left + r.width / 2 - bw / 2)) + 'px'; bal.style.top = Math.max(12, Math.min(innerHeight - bh - 12, embaixo ? r.bottom + 14 : r.top - 14 - bh)) + 'px';
      $('[data-t=mais]', T).focus({ preventScroll: true });
    }
    T.addEventListener('click', (e) => { if (e.target.closest('[data-t=fim]')) return fim(); if (++i >= P.length) return fim(); poePasso(); });
    T.addEventListener('keydown', (e) => { if (e.key === 'Escape') fim(); });
    addEventListener('resize', poePasso); poePasso();
  }
  window.RaioXTour = () => { const a = $('#ajuda'); if (a && a.open) a.close(); scrollTo(0, 0); setTimeout(tour, 250); };
  const h = document.documentElement, noMapa = !!$('#map') && !!$('#busca');
  if (noMapa) {
    const fb = $('.aj-fb', aj || document); if (fb) { const b = document.createElement('button'); b.type = 'button'; b.className = 'aj-tour'; b.textContent = 'Ver o tour de boas-vindas de novo'; b.onclick = window.RaioXTour; fb.parentNode.insertBefore(b, fb); }
    const forca = /[?&]tour=1/.test(location.search);   // navegador de teste automático não vê o tour, a não ser com ?tour=1
    if (forca || (!le(KT) && !navigator.webdriver)) { const espera = setInterval(() => {   // só começa com o app aberto, sem aviso legal na frente e sem um terreno já carregado pelo link
      if (h.classList.contains('trancado') || document.querySelector('dialog[open]') || $('#tvMedir')) return;
      clearInterval(espera); if (forca || (!location.hash && !$('.verd'))) setTimeout(tour, 600); else poe(KT, '1');
    }, 700); }
  }
})();
