/* Pedido de laudo ao advogado recomendado pela Terra Ventos. O cartão fica no fim do resultado (o app.js chama Laudo.cartao e Laudo.abre).
   O botão abre um formulário; o servidor (/api/conta, ação "laudo") salva o pedido no cofre e avisa info@terraventos.com por e-mail.
   Os pedidos aparecem no painel /app/admin/. Para trocar o advogado ou a foto, mude ADV aqui embaixo. */
(function(){
const ADV={nome:'Alexandre M.',foto:'/app/img/advogado-temp.svg'};   // foto provisória: troque pelo retrato (ex.: /app/img/advogado.jpg) quando ele chegar
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const le=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}};
const MSG={nome:'Informe seu nome completo.',email_invalido:'Informe um e-mail válido.',aceite:'Para enviar, é preciso autorizar o envio dos dados ao advogado.',muitos:'Muitos pedidos em pouco tempo. Tente de novo mais tarde.',terreno:'Não consegui identificar o terreno. Refaça a análise e tente de novo.',conexao:'Sem resposta do servidor. Verifique a conexão e tente de novo.'};
let TR=null;
function cartao(){return `<section class="adv" aria-labelledby="advT"><img src="${ADV.foto}" alt="" width="64" height="64">
  <div><p class="adv-s">Advogado recomendado pela Terra Ventos</p><h3 id="advT">${esc(ADV.nome)}</h3><p>O Raio-X é uma triagem com dados públicos. Antes de comprar, peça o laudo jurídico deste terreno.</p></div>
  <button type="button" id="btLaudo">Solicitar laudo</button></section>`}
function monta(){const d=document.createElement('dialog');d.id='laudoD';d.setAttribute('aria-labelledby','ldT');
  d.innerHTML=`<form method="dialog"><button class="sel-x" aria-label="Fechar o pedido de laudo">Fechar</button></form>
  <div class="ld-q"><img src="${ADV.foto}" alt="" width="52" height="52"><div><p>Advogado recomendado pela Terra Ventos</p><b>${esc(ADV.nome)}</b></div></div>
  <h2 id="ldT">Solicitar laudo</h2>
  <form id="laudoF" novalidate><p class="ld-t" id="ldTer"></p>
    <label for="ldN">Nome completo</label><input id="ldN" autocomplete="name" maxlength="80">
    <label for="ldE">E-mail</label><input id="ldE" type="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false">
    <label for="ldF">WhatsApp <span>(opcional)</span></label><input id="ldF" type="tel" autocomplete="tel" inputmode="tel" maxlength="30" placeholder="(85) 90000-0000">
    <label for="ldO">O que você quer saber <span>(opcional)</span></label><textarea id="ldO" rows="3" maxlength="1000" placeholder="Por exemplo: o vendedor só tem posse, quero saber se dá para regularizar."></textarea>
    <input id="ldS" name="site" tabindex="-1" autocomplete="off" aria-hidden="true" class="ld-mel">
    <label class="ld-ck"><input id="ldA" type="checkbox"><span>Autorizo a Terra Ventos a enviar meus dados de contato e a localização deste terreno ao advogado, para ele responder ao pedido.</span></label>
    <button id="ldB">Enviar pedido</button><p class="ld-e" role="alert"></p>
    <p class="ld-p">A Terra Ventos recebe o pedido e responde no seu e-mail com as condições do laudo. O laudo é um serviço do advogado.</p></form>
  <div id="laudoOk" hidden><p class="ld-ok">Pedido enviado. A Terra Ventos vai responder em <b id="ldPara"></b>.</p><form method="dialog"><button class="ld-f">Fechar</button></form></div>`;
  document.body.appendChild(d);d.addEventListener('click',e=>{if(e.target===d)d.close()});d.addEventListener('input',()=>{d.querySelector('.ld-e').textContent=''});
  $('#laudoF').onsubmit=async e=>{e.preventDefault();const er=t=>{d.querySelector('.ld-e').textContent=t||''},b=$('#ldB'),m=$('#ldE').value.trim().toLowerCase();er();
    const falta=$('#ldN').value.trim().length<3?['nome','#ldN']:!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)?['email_invalido','#ldE']:!$('#ldA').checked?['aceite','#ldA']:null;
    if(falta){er(MSG[falta[0]]);$(falta[1]).focus();return}
    b.disabled=true;b.textContent='Enviando…';
    const r=await fetch('/api/conta',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(25000),
      body:JSON.stringify({a:'laudo',nome:$('#ldN').value,email:m,fone:$('#ldF').value,obs:$('#ldO').value,aceite:true,site:$('#ldS').value,t:le('tv-raiox-sessao'),terreno:TR})}).then(x=>x.json()).catch(()=>({erro:'conexao'}));
    b.disabled=false;b.textContent='Enviar pedido';
    if(!r.ok)return er(MSG[r.erro]||'Não consegui enviar agora. Tente de novo em instantes.');
    $('#ldPara').textContent=m;$('#laudoF').hidden=true;$('#laudoOk').hidden=false;$('#laudoOk button').focus()};
  return d}
function abre(tr){TR=tr;const d=$('#laudoD')||monta(),eu=window.ContaEu&&window.ContaEu();
  $('#laudoF').hidden=false;$('#laudoOk').hidden=true;d.querySelector('.ld-e').textContent='';
  $('#ldTer').textContent=`Terreno${tr.mun?' em '+tr.mun:''}, ${Math.round(tr.area).toLocaleString('pt-BR')} m². Resultado do Raio-X: ${String(tr.tit||'').toLowerCase()}.`;
  if(!$('#ldN').value&&eu)$('#ldN').value=eu.nome;if(!$('#ldE').value)$('#ldE').value=eu?eu.email:le('tv-raiox-email');
  d.showModal?d.showModal():d.setAttribute('open','');($('#ldN').value?$('#ldF'):$('#ldN')).focus({preventScroll:true})}
window.Laudo={ADV,cartao,abre};
})();
