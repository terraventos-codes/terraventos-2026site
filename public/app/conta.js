/* Contas do Raio-X. Quem não é da equipe entra com e-mail e um código enviado por e-mail, sem senha.
   Cadastro novo fica aguardando aprovação (painel em /app/admin/). Cada pessoa tem um link de indicação (/app/?ref=CÓDIGO).
   Servidor: /api/conta. A entrada da equipe, com senha, continua no porta.js ("Sou da equipe"; link direto: /app/?equipe). */
(function(){
const GS='tv-raiox-sessao',GR='tv-raiox-ref',GA='tv-raiox-aceite',$=s=>document.querySelector(s),P=$('#porta'),F=$('#portaF');
if(!P||!F)return;
const le=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}},poe=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}};
const api=(a,d={})=>fetch('/api/conta',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a,...d}),signal:AbortSignal.timeout(25000)}).then(r=>r.json()).catch(()=>({erro:'conexao'}));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const t=(k,v)=>window.Idi?window.Idi.t(k,v):k;   // textos em cinco idiomas: ver i18n.js
const msg=e=>{const k='m.'+e,x=t(k);return x===k?t('m.banco'):x},MSG=new Proxy({},{get:(_,e)=>msg(String(e))});
const lg=window.Idi?window.Idi.lang:'pt',qs=new URLSearchParams(location.search),rf=(qs.get('ref')||'').toUpperCase();
if(qs.has('ref')){if(/^[A-Z0-9]{6}$/.test(rf)&&!le(GS))poe(GR,rf);   // convite só vale para quem ainda não tem conta neste aparelho; depois sai do endereço
  try{const u=new URL(location.href);u.searchParams.delete('ref');history.replaceState(null,'',u)}catch(e){}}

/* ---------- telas da entrada ---------- */
const C=document.createElement('div');C.id='conta';
C.innerHTML=`${window.Idi?window.Idi.seletor():''}<form id="ctAbre" novalidate><h1>Raio-X do litoral</h1><p class="porta-lead">${t('abre')}</p></form>
<form id="ctEntrar" novalidate hidden><h1>Raio-X do litoral</h1><p class="porta-lead">${t('ent.lead')}</p>
  <label for="ctE">${t('ent.email')}</label><input id="ctE" type="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false">
  <button>${t('ent.bt')}</button><p class="ct-erro" role="alert"></p>
  <p class="ct-links"><button type="button" class="ct-lk" data-vai="ctPedir">${t('ent.pedir')}</button><button type="button" class="ct-lk" data-vai="portaF" id="ctEquipe">${t('ent.equipe')}</button></p></form>
<form id="ctCod" novalidate hidden><h1>${t('cod.h')}</h1><p class="porta-lead">${t('cod.a')}<b id="ctPara"></b>${t('cod.b')}</p>
  <label for="ctC">${t('cod.label')}</label><input id="ctC" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*" class="ct-cod">
  <button>${t('cod.bt')}</button><p class="ct-erro" role="alert"></p>
  <p class="ct-links"><button type="button" class="ct-lk" id="ctDeNovo">${t('cod.denovo')}</button><button type="button" class="ct-lk" data-vai="ctEntrar">${t('cod.outro')}</button></p></form>
<form id="ctPedir" novalidate hidden><h1>${t('ped.h')}</h1><p class="porta-lead">${t('ped.lead')}</p>
  <p class="ct-ref" id="ctRef" hidden></p>
  <label for="ctN">${t('ped.nome')}</label><input id="ctN" autocomplete="name" maxlength="80">
  <label for="ctM">${t('ped.email')}</label><input id="ctM" type="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false">
  <label for="ctR">${t('ped.rede')}</label><input id="ctR" autocapitalize="none" spellcheck="false" placeholder="${t('ped.rede_ph')}" aria-describedby="ctRd"><p class="porta-dica" id="ctRd">${t('ped.rede_dica')}</p>
  <label for="ctQ">${t('ped.voce')}</label><select id="ctQ"><option value="">${t('ped.escolha')}</option>${['comprador','advogado','vendedor','corretor','arquiteto','outro'].map(x=>`<option value="${x}">${t('p.'+x)}</option>`).join('')}</select>
  <input id="ctS" name="site" tabindex="-1" autocomplete="off" aria-hidden="true" class="ct-mel">
  <label class="ct-ck"><input id="ctA" type="checkbox"><span>${t('ped.ac_a')}<a href="/app/termos/" target="_blank" rel="noopener">${t('ped.ac_l')}</a>${t('ped.ac_b')}</span></label>
  <button>${t('ped.h')}</button><p class="ct-erro" role="alert"></p>
  <p class="ct-links"><button type="button" class="ct-lk" data-vai="ctEntrar">${t('ped.entrar')}</button></p></form>
<form id="ctEspera" novalidate hidden><h1 id="ctEt">${t('esp.h')}</h1><p class="porta-lead" id="ctEp"></p>
  <button>${t('esp.bt')}</button><p class="ct-erro" role="alert"></p>
  <p class="ct-links"><a class="ct-lk" href="https://wa.me/5585985572807" target="_blank" rel="noopener">${t('esp.wa')}</a><button type="button" class="ct-lk" id="ctSai">${t('sair')}</button></p></form>`;
P.appendChild(C);C.appendChild(F);F.hidden=true;
F.insertAdjacentHTML('beforeend','<p class="ct-links"><button type="button" class="ct-lk" data-vai="ctEntrar">'+t('eq.voltar')+'</button></p>');
const TELAS=['ctAbre','ctEntrar','ctCod','ctPedir','ctEspera','portaF'],er=(f,t)=>{f.querySelector('.ct-erro').textContent=t||''};
let mailAtual='';
function mostra(id){for(const t of TELAS)$('#'+t).hidden=t!==id;
  if(id==='ctPedir'){const r=le(GR),e=$('#ctRef');e.hidden=!r;e.textContent=r?t('ped.ref',{cod:r}):'';if(mailAtual&&!$('#ctM').value)$('#ctM').value=mailAtual}
  if(id==='ctEntrar'&&mailAtual)$('#ctE').value=mailAtual;
  const f=$('#'+id).querySelector(id==='portaF'?(($('#email')||{}).value?'#senha':'#email'):'input:not(.ct-mel),button');f&&f.focus({preventScroll:true})}
const ocupa=(f,on,txt)=>{const b=f.querySelector('button:not(.ct-lk)');b.disabled=on;if(on){b.dataset.t=b.textContent;b.textContent=txt}else if(b.dataset.t)b.textContent=b.dataset.t};
C.addEventListener('click',e=>{const b=e.target.closest('[data-vai]');if(b){for(const x of C.querySelectorAll('.ct-erro'))x.textContent='';mostra(b.dataset.vai)}});
const sair=()=>{poe(GS,'');location.reload()};
function espera(eu){$('#ctEt').textContent=t(eu.status==='pendente'?'esp.h':'esp.h2');
  $('#ctEp').textContent=eu.status==='pendente'?t('esp.p',{nome:eu.nome.split(' ')[0],email:eu.email}):t('esp.p2');
  $('#ctEspera button').hidden=eu.status!=='pendente';mostra('ctEspera')}
async function decide(eu){if(eu.status!=='aprovado')return espera(eu);
  await window.PortaConta(eu);   // mostra o aviso legal e abre o app
  const k='tv-raiox-conta-visto'+location.pathname;let ja=false;try{ja=!!sessionStorage.getItem(k);sessionStorage.setItem(k,'1')}catch(e){}
  if(!ja)api('eu',{t:le(GS),v:1,pg:location.pathname,ev:'visita',aceite:le(GA)});
  noApp(eu)}
$('#ctEntrar').onsubmit=async e=>{e.preventDefault();const f=e.target,m=$('#ctE').value.trim().toLowerCase();er(f);
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)){er(f,MSG.email_invalido);$('#ctE').focus();return}
  mailAtual=m;ocupa(f,true,t('enviando'));const r=await api('codigo',{email:m,lang:lg});ocupa(f,false);
  if(r.ok||r.erro==='espere'){$('#ctPara').textContent=m;$('#ctC').value='';mostra('ctCod');er($('#ctCod'),r.ok?'':MSG.espere)}else er(f,msg(r.erro))};
$('#ctDeNovo').onclick=async()=>{const f=$('#ctCod');er(f,t('enviando'));const r=await api('codigo',{email:mailAtual,lang:lg});er(f,r.ok?t('cod.novo'):msg(r.erro))};
$('#ctCod').onsubmit=async e=>{e.preventDefault();const f=e.target,c=$('#ctC').value.replace(/\D/g,'');er(f);
  if(c.length!==6){er(f,MSG.codigo);$('#ctC').focus();return}
  ocupa(f,true,t('conferindo'));const r=await api('entrar',{email:mailAtual,codigo:c});ocupa(f,false);
  if(!r.t){er(f,msg(r.erro));$('#ctC').select();return}
  poe(GS,r.t);poe(GR,'');decide(r.eu)};
$('#ctC').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,6)});
$('#ctPedir').onsubmit=async e=>{e.preventDefault();const f=e.target,m=$('#ctM').value.trim().toLowerCase();er(f);
  const falta=$('#ctN').value.trim().length<3?['nome','#ctN']:!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)?['email_invalido','#ctM']:!$('#ctR').value.trim()?['rede','#ctR']:!$('#ctQ').value?['perfil','#ctQ']:!$('#ctA').checked?['aceite','#ctA']:null;
  if(falta){er(f,MSG[falta[0]]);$(falta[1]).focus();return}
  mailAtual=m;ocupa(f,true,t('enviando'));
  const r=await api('cadastro',{nome:$('#ctN').value,email:m,rede:$('#ctR').value,perfil:$('#ctQ').value,ref:le(GR),aceite:true,site:$('#ctS').value,lang:lg});ocupa(f,false);
  if(r.ok||r.erro==='espere'){$('#ctPara').textContent=m;$('#ctC').value='';mostra('ctCod');er($('#ctCod'),r.existe?t('cod.existe'):r.ok?'':MSG.espere)}
  else{er(f,msg(r.erro));const c={rede:'#ctR',nome:'#ctN',email_invalido:'#ctM',perfil:'#ctQ'}[r.erro];c&&$(c).focus()}};
$('#ctEspera').onsubmit=async e=>{e.preventDefault();const f=e.target;er(f);ocupa(f,true,t('verificando'));const r=await api('eu',{t:le(GS)});ocupa(f,false);
  if(!r.eu)return sair();if(r.eu.status==='pendente')er(f,t('esp.ainda'));decide(r.eu)};
$('#ctSai').onclick=sair;

/* ---------- dentro do app: Minha conta e convite ---------- */
let EU=null;
window.ContaEu=()=>EU;   // o laudo.js usa para preencher nome e e-mail
function noApp(eu){EU=eu;document.documentElement.classList.add('convidado');   // esconde o que é só da equipe (ver home.css)
  const s=$('#btSair');if(!s||$('#ctMenu'))return;
  s.insertAdjacentHTML('beforebegin','<a href="#" id="ctMenu" data-faz="conta">'+t('mc.menu')+'</a>'+(eu.admin?'<a href="/app/admin/">Painel de acessos</a>':''))}
const convite=()=>location.origin+'/app/?ref='+EU.cod;
function pinta(){const d=$('#contaD'),n=EU.ind||{cad:0,apr:0};
  d.querySelector('.cd-c').innerHTML=`<p class="cd-q"><b>${esc(EU.nome)}</b><br>${esc(EU.email)}</p>
  <h3>${t('mc.conv_h')}</h3><p>${t('mc.conv_p')}</p>
  <div class="cd-l"><input id="cdLink" readonly value="${esc(convite())}" aria-label="${t('mc.link')}"><button type="button" id="cdCopia">${t('mc.copiar')}</button></div>
  ${navigator.share?'<button type="button" class="cd-bt cd-2" id="cdManda">'+t('mc.manda')+'</button>':''}
  <p class="cd-n" id="cdN">${n.cad===0?t('mc.n0'):lg==='pt'?`${n.cad} ${n.cad===1?'pessoa pediu':'pessoas pediram'} acesso pelo seu link. ${n.apr} ${n.apr===1?'aprovada':'aprovadas'}.`:t('mc.n',n)}</p>
  <p class="cd-e" role="status"></p>${window.Idi?window.Idi.seletor():''}`}
async function abreConta(){let d=$('#contaD');
  if(!d){d=document.createElement('dialog');d.id='contaD';d.setAttribute('aria-labelledby','cdT');
    d.innerHTML='<form method="dialog"><button class="sel-x" aria-label="'+t('fechar')+'">'+t('fechar')+'</button></form><h2 id="cdT">'+t('mc.h')+'</h2><div class="cd-c"></div>';document.body.appendChild(d);
    d.addEventListener('click',async e=>{const st=d.querySelector('.cd-e');if(e.target===d){d.close();return}
      if(e.target.id==='cdCopia'){try{await navigator.clipboard.writeText(convite());st.textContent=t('mc.copiado')}catch(x){$('#cdLink').select();st.textContent=t('mc.selecione')}}
      if(e.target.id==='cdManda')navigator.share({title:'Raio-X do litoral',text:t('mc.share'),url:convite()}).catch(()=>{})})}
  pinta();d.showModal?d.showModal():d.setAttribute('open','');
  const r=await api('eu',{t:le(GS)});if(r.eu){EU=r.eu;pinta()}}
document.addEventListener('click',e=>{if(e.target.id==='btSair'||e.target.closest('#termo .te-nao'))poe(GS,'');   // sair e "não aceito" também encerram a conta
  if(e.target.closest('[data-faz=conta]')){e.preventDefault();abreConta()}},true);

/* ---------- começo ---------- */
(async()=>{const t=le(GS),tr=()=>document.documentElement.classList.contains('trancado');
  if(qs.has('equipe'))return mostra('portaF');
  if(le('tv-raiox-chave')&&le('tv-raiox-email')){   // a equipe já entrou neste aparelho: o porta.js abre sozinho; se a chave não servir mais, mostra a senha
    for(let i=0;i<60&&tr()&&le('tv-raiox-chave');i++)await new Promise(r=>setTimeout(r,250));
    if(!tr()||le('tv-raiox-chave'))return;return mostra('portaF')}
  if(t){const r=await api('eu',{t});
    if(r.eu)return decide(r.eu);if(r.erro!=='conexao')poe(GS,'');else{mostra('ctEntrar');er($('#ctEntrar'),MSG.conexao);return}}
  mostra(le(GR)?'ctPedir':'ctEntrar')})();
})();
