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
})();
