/* Pedido de laudo ao advogado recomendado pela Terra Ventos. O cartão fica no fim do resultado (o app.js chama Laudo.cartao e Laudo.abre).
   O botão abre um formulário; o servidor (/api/conta, ação "laudo") salva o pedido no cofre e avisa info@terraventos.com por e-mail.
   Os pedidos aparecem no painel /app/admin/. Para trocar o advogado ou a foto, mude ADV aqui embaixo. */
(function(){
const ADV={nome:'Alexandre M.',foto:'/app/img/advogado-temp.svg'};   // foto provisória: troque pelo retrato (ex.: /app/img/advogado.jpg) quando ele chegar
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const le=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}};
const t=(k,v)=>window.Idi?window.Idi.t(k,v):k;   // textos em cinco idiomas: ver i18n.js
const MSG={get nome(){return t('m.nome')},get email_invalido(){return t('m.email_invalido')},get aceite(){return t('ld.m_aceite')},get muitos(){return t('m.muitos')},get terreno(){return t('ld.m_terreno')},get conexao(){return t('m.conexao')}};
let TR=null;
function cartao(){return `<section class="adv" aria-labelledby="advT"><img src="${ADV.foto}" alt="" width="64" height="64">
  <div><p class="adv-s">${t('ld.rec')}</p><h3 id="advT">${esc(ADV.nome)}</h3><p>${t('ld.cartao')}</p></div>
  <button type="button" id="btLaudo">${t('ld.bt')}</button></section>`}
function monta(){const d=document.createElement('dialog');d.id='laudoD';d.setAttribute('aria-labelledby','ldT');
  d.innerHTML=`<form method="dialog"><button class="sel-x" aria-label="${t('fechar')}">${t('fechar')}</button></form>
  <div class="ld-q"><img src="${ADV.foto}" alt="" width="52" height="52"><div><p>${t('ld.rec')}</p><b>${esc(ADV.nome)}</b></div></div>
  <h2 id="ldT">${t('ld.bt')}</h2>
  <form id="laudoF" novalidate><p class="ld-t" id="ldTer"></p>
    <label for="ldN">${t('ped.nome')}</label><input id="ldN" autocomplete="name" maxlength="80">
    <label for="ldE">${t('ped.email')}</label><input id="ldE" type="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false">
    <label for="ldF">WhatsApp <span>${t('opc')}</span></label><input id="ldF" type="tel" autocomplete="tel" inputmode="tel" maxlength="30" placeholder="(85) 90000-0000">
    <label for="ldO">${t('ld.obs')} <span>${t('opc')}</span></label><textarea id="ldO" rows="3" maxlength="1000" placeholder="${t('ld.obs_ph')}"></textarea>
    <input id="ldS" name="site" tabindex="-1" autocomplete="off" aria-hidden="true" class="ld-mel">
    <label class="ld-ck"><input id="ldA" type="checkbox"><span>${t('ld.aut')}</span></label>
    <button id="ldB">${t('ld.enviar')}</button><p class="ld-e" role="alert"></p>
    <p class="ld-p">${t('ld.pe')}</p></form>
  <div id="laudoOk" hidden><p class="ld-ok">${t('ld.ok')}<b id="ldPara"></b>.</p><form method="dialog"><button class="ld-f">${t('fechar')}</button></form></div>`;
  document.body.appendChild(d);d.addEventListener('click',e=>{if(e.target===d)d.close()});d.addEventListener('input',()=>{d.querySelector('.ld-e').textContent=''});
  $('#laudoF').onsubmit=async e=>{e.preventDefault();const er=t=>{d.querySelector('.ld-e').textContent=t||''},b=$('#ldB'),m=$('#ldE').value.trim().toLowerCase();er();
    const falta=$('#ldN').value.trim().length<3?['nome','#ldN']:!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)?['email_invalido','#ldE']:!$('#ldA').checked?['aceite','#ldA']:null;
    if(falta){er(MSG[falta[0]]);$(falta[1]).focus();return}
    b.disabled=true;b.textContent=t('enviando');
    const r=await fetch('/api/conta',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(25000),
      body:JSON.stringify({a:'laudo',nome:$('#ldN').value,email:m,fone:$('#ldF').value,obs:$('#ldO').value,aceite:true,site:$('#ldS').value,t:le('tv-raiox-sessao'),terreno:TR})}).then(x=>x.json()).catch(()=>({erro:'conexao'}));
    b.disabled=false;b.textContent=t('ld.enviar');
    if(!r.ok)return er(MSG[r.erro]||t('ld.m_falha'));
    $('#ldPara').textContent=m;$('#laudoF').hidden=true;$('#laudoOk').hidden=false;$('#laudoOk button').focus()};
  return d}
function abre(tr){TR=tr;const d=$('#laudoD')||monta(),eu=window.ContaEu&&window.ContaEu();
  $('#laudoF').hidden=false;$('#laudoOk').hidden=true;d.querySelector('.ld-e').textContent='';
  $('#ldTer').textContent=t('ld.ter',{em:tr.mun?t('ld.em')+tr.mun:'',area:Math.round(tr.area).toLocaleString('pt-BR'),tit:String(tr.tit||'').toLowerCase()});
  if(!$('#ldN').value&&eu)$('#ldN').value=eu.nome;if(!$('#ldE').value)$('#ldE').value=eu?eu.email:le('tv-raiox-email');
  d.showModal?d.showModal():d.setAttribute('open','');($('#ldN').value?$('#ldF'):$('#ldN')).focus({preventScroll:true})}
window.Laudo={ADV,cartao,abre};
})();
