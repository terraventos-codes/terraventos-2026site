/* Roda antes de a página aparecer. Quem ainda não entrou neste aparelho vê a tela de entrada direto;
   quem já entrou vê só o cabeçalho e um ícone de carregando enquanto a entrada é conferida (regra em tema.css). */
(function () {
  var h = document.documentElement, entrou = false;
  try { entrou = !!(localStorage.getItem('tv-raiox-sessao') || localStorage.getItem('tv-raiox-chave')); } catch (e) { /* sem armazenamento: tela de entrada */ }
  if (!entrou || /[?&]equipe\b/.test(location.search)) h.classList.add('porta-on');
})();
