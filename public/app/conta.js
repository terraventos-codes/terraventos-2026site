/* Contas do Raio-X. Quem não é da equipe entra com e-mail e um código enviado por e-mail, sem senha.
   Cadastro novo fica aguardando aprovação (painel em /app/admin/). Cada pessoa tem um link de indicação (/app/?ref=CÓDIGO).
   Servidor: /api/conta. A entrada da equipe, com senha, continua no porta.js ("Sou da equipe"; link direto: /app/?equipe). */
(function(){
const GS='tv-raiox-sessao',GR='tv-raiox-ref',GA='tv-raiox-aceite',$=s=>document.querySelector(s),P=$('#porta'),F=$('#portaF');
if(!P||!F)return;
const le=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}},poe=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}};
/* número deste aparelho: nasce aqui, fica só no navegador e vai junto na entrada. Serve para a conta valer em poucos aparelhos (não identifica a pessoa). */
const GD='tv-raiox-aparelho',aparelho=()=>{let d=le(GD);if(!/^[A-Za-z0-9_-]{8,40}$/.test(d)){d=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(15)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');poe(GD,d)}return d};
const api=(a,d={})=>fetch('/api/conta',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a,...d}),signal:AbortSignal.timeout(25000)}).then(r=>r.json()).catch(()=>({erro:'conexao'}));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const t=(k,v)=>window.Idi?window.Idi.t(k,v):k;   // textos em cinco idiomas: ver i18n.js
const msg=e=>{const k='m.'+e,x=t(k);return x===k?t('m.banco'):x},MSG=new Proxy({},{get:(_,e)=>msg(String(e))});
const GOOGLE_ID='107675842500-bqqnk4ek3lk4dk2ec7cchl3nncl17j4r.apps.googleusercontent.com';   // ID de cliente OAuth do Google (público). Vazio: sem botão do Google. Tem de ser igual ao ID_FIXO de api/_google.js
const GOOGLE_ABERTO=true;   // o app está publicado no Google (em produção desde 28/12/2026). false esconde o botão, que então só aparece com ?google=1 no endereço
const lg=window.Idi?window.Idi.lang:'pt',qs=new URLSearchParams(location.search),rf=(qs.get('ref')||'').toUpperCase();
if(qs.has('ref')){if(/^[A-Z0-9]{6}$/.test(rf)&&!le(GS))poe(GR,rf);   // convite só vale para quem ainda não tem conta neste aparelho; depois sai do endereço
  try{const u=new URL(location.href);u.searchParams.delete('ref');history.replaceState(null,'',u)}catch(e){}}

/* praias, faixas de valor e documentos das perguntas do cadastro e das indicações (as mesmas chaves do servidor: api/_crm.js) */
const PR=[['prea','Preá'],['barrinha','Barrinha'],['tatajuba','Tatajuba'],['guriu','Guriú'],['guajiru','Ilha do Guajiru'],['icaraizinho','Icaraizinho'],['curimas','Curimãs'],['bitupita','Bitupitá']],FX=['ate500','de500a1','de1a3','mais3','nao_sei'],DC=['matricula','idace','posse','nao_sei'];
const opc=(lista,pre,vazio)=>(vazio?`<option value="">${t('ped.escolha')}</option>`:'')+lista.map(k=>`<option value="${k}">${t(pre+k)}</option>`).join('');
const digitos=v=>String(v||'').replace(/\D/g,'').length;
function perguntas(pf){   // as perguntas mudam com o perfil: comprador e vendedor dizem onde, o quê e quanto; corretor informa o Creci
  if(pf==='comprador'||pf==='vendedor'){const v=pf==='vendedor';
    return `<fieldset class="ct-fs" id="ctOnde"><legend>${t(v?'q.onde_v':'q.onde_c')}</legend><div class="ct-chips">${PR.map(x=>`<label><input type="checkbox" value="${x[0]}"><span>${x[1]}</span></label>`).join('')}<label><input type="checkbox" value="outra"><span>${t('q.outra')}</span></label></div></fieldset>
  <label for="ctT">${t(v?'q.tipo_v':'q.tipo_c')}</label><select id="ctT">${opc(['terreno','casa','ambos'],'q.',true)}</select>
  <label for="ctV">${t(v?'q.valor_v':'q.valor_c')}</label><select id="ctV">${opc(FX,'f.',true)}</select>${v?`
  <label for="ctD">${t('q.doc')}</label><select id="ctD">${opc(DC,'d.',true)}</select>`:''}`}
  if(pf==='corretor')return `<p class="ct-nota">${t('q.corretor')}</p><label for="ctK">${t('q.creci')}</label><input id="ctK" maxlength="30" autocapitalize="characters" spellcheck="false"><label for="ctO">${t('q.atua')}</label><input id="ctO" maxlength="80">`;
  if(pf==='advogado'||pf==='arquiteto')return `<label for="ctO">${t('q.atua')}</label><input id="ctO" maxlength="80">`;
  return ''}
function respostas(pf){const v=i=>($(i)||{}).value||'',q={};
  if(pf==='comprador'||pf==='vendedor'){q.onde=[...document.querySelectorAll('#ctOnde input:checked')].map(x=>x.value);q.tipo=v('#ctT');q.valor=v('#ctV');if(pf==='vendedor')q.doc=v('#ctD')}
  else{q.atua=v('#ctO').trim();if(pf==='corretor')q.creci=v('#ctK').trim()}
  return q}

/* ---------- telas da entrada ---------- */
const C=document.createElement('div');C.id='conta';
C.innerHTML=`${window.Idi?window.Idi.seletor():''}<form id="ctAbre" novalidate><h1>Raio-X do litoral</h1><p class="porta-lead">${t('abre')}</p></form>
<form id="ctEntrar" novalidate hidden><h1>Raio-X do litoral</h1><p class="porta-lead">${t('ent.lead')}</p>
  <div class="ct-g" id="ctG" hidden><div id="ctGbt"></div><p class="ct-ou"><span>${t('ent.ou')}</span></p></div>
  <label for="ctE">${t('ent.email')}</label><input id="ctE" type="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false">
  <button>${t('ent.bt')}</button><p class="ct-erro" role="alert"></p>
  <p class="ct-links"><button type="button" class="ct-lk" data-vai="ctPedir">${t('ent.pedir')}</button><a class="ct-lk" id="ctVender" target="_blank" rel="noopener" href="https://wa.me/5585985572807?text=${encodeURIComponent('Olá! Quero vender um imóvel no litoral. Vim pelo Raio-X.')}">${t('ent.vender')}</a><button type="button" class="ct-lk" data-vai="portaF" id="ctEquipe">${t('ent.equipe')}</button></p></form>
<form id="ctCod" novalidate hidden><h1>${t('cod.h')}</h1><p class="porta-lead">${t('cod.a')}<b id="ctPara"></b>${t('cod.b')}</p>
  <label for="ctC">${t('cod.label')}</label><input id="ctC" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*" class="ct-cod">
  <button>${t('cod.bt')}</button><p class="ct-erro" role="alert"></p>
  <p class="ct-links"><button type="button" class="ct-lk" id="ctDeNovo">${t('cod.denovo')}</button><button type="button" class="ct-lk" data-vai="ctEntrar">${t('cod.outro')}</button></p></form>
<form id="ctPedir" novalidate hidden><h1>${t('ped.h')}</h1><p class="porta-lead">${t('ped.lead')}</p>
  <p class="ct-ref" id="ctRef" hidden></p>
  <label for="ctN">${t('ped.nome')}</label><input id="ctN" autocomplete="name" maxlength="80">
  <label for="ctM">${t('ped.email')}</label><input id="ctM" type="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false">
  <label for="ctF">${t('ped.fone')}</label><input id="ctF" type="tel" autocomplete="tel" inputmode="tel" maxlength="30" placeholder="${t('ped.fone_ph')}">
  <label for="ctR">${t('ped.rede')}</label><input id="ctR" autocapitalize="none" spellcheck="false" placeholder="${t('ped.rede_ph')}" aria-describedby="ctRd"><p class="porta-dica" id="ctRd">${t('ped.rede_dica')}</p>
  <label for="ctQ">${t('ped.voce')}</label><select id="ctQ"><option value="">${t('ped.escolha')}</option>${['comprador','vendedor','corretor','advogado','arquiteto','outro'].map(x=>`<option value="${x}">${t('p.'+x)}</option>`).join('')}</select>
  <div id="ctX"></div>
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
function mostra(id){document.documentElement.classList.add('porta-on');   // só agora a tela de entrada aparece inteira; até aqui, quem já entrou vê apenas o ícone de carregando
  if(id==='ctEntrar')ligaGoogle();for(const t of TELAS)$('#'+t).hidden=t!==id;
  if(id==='ctPedir'){const r=le(GR),e=$('#ctRef');e.hidden=!r;e.textContent=r?t('ped.ref',{cod:r}):'';if(mailAtual&&!$('#ctM').value)$('#ctM').value=mailAtual}
  if(id==='ctEntrar'&&mailAtual)$('#ctE').value=mailAtual;
  const f=$('#'+id).querySelector(id==='portaF'?(($('#email')||{}).value?'#senha':'#email'):'input:not(.ct-mel),button');f&&f.focus({preventScroll:true})}
const ocupa=(f,on,txt)=>{const b=f.querySelector('button:not(.ct-lk)');b.disabled=on;if(on){b.dataset.t=b.textContent;b.textContent=txt}else if(b.dataset.t)b.textContent=b.dataset.t};
C.addEventListener('click',e=>{const b=e.target.closest('[data-vai]');if(b){for(const x of C.querySelectorAll('.ct-erro'))x.textContent='';mostra(b.dataset.vai)}});
const sair=async()=>{const t=le(GS);poe(GS,'');if(t)await Promise.race([api('sair',{t}),new Promise(r=>setTimeout(r,1500))]);location.reload()};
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
/* entrada com Google: o Google confirma o e-mail no lugar do código. Sem cadastro, abre o pedido de acesso já com e-mail e nome */
let gCred='';
const comGoogle=async cred=>{const f=$('#ctEntrar');er(f);ocupa(f,true,t('conferindo'));const r=await api('google',{cred,d:aparelho(),lang:lg});ocupa(f,false);
  if(r.t){poe(GS,r.t);poe(GR,'');decide(r.eu);return}
  if(r.erro==='sem_cadastro'){gCred=cred;mailAtual=r.email;$('#ctM').value=r.email;$('#ctM').readOnly=true;if(r.nome&&!$('#ctN').value)$('#ctN').value=r.nome;mostra('ctPedir');er($('#ctPedir'),t('g.falta'));return}
  er(f,msg(r.erro))};
window.PortaGoogle=comGoogle;
/* o botão só é pedido ao Google quando a tela de entrada aparece: quem já está com a conta aberta não fala com o Google */
var gLigado;
function ligaGoogle(){if(gLigado||!GOOGLE_ID||!((GOOGLE_ABERTO&&/(^|\.)terraventos\.com$/.test(location.hostname))||qs.has('google')))return;   // o ID só vale no site de verdade; em endereço de teste ou de prévia, só com ?google=1
 gLigado=true;const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;
  s.onload=()=>{try{google.accounts.id.initialize({client_id:GOOGLE_ID,callback:x=>comGoogle(x.credential),ux_mode:'popup',auto_select:false,itp_support:true});
    google.accounts.id.renderButton($('#ctGbt'),{type:'standard',theme:'outline',size:'large',shape:'pill',text:'continue_with',logo_alignment:'center',width:300,locale:lg});$('#ctG').hidden=false}catch(e){}};
  document.head.appendChild(s)}
$('#ctDeNovo').onclick=async()=>{const f=$('#ctCod');er(f,t('enviando'));const r=await api('codigo',{email:mailAtual,lang:lg});er(f,r.ok?t('cod.novo'):msg(r.erro))};
$('#ctCod').onsubmit=async e=>{e.preventDefault();const f=e.target,c=$('#ctC').value.replace(/\D/g,'');er(f);
  if(c.length!==6){er(f,MSG.codigo);$('#ctC').focus();return}
  ocupa(f,true,t('conferindo'));const r=await api('entrar',{email:mailAtual,codigo:c,d:aparelho()});ocupa(f,false);
  if(!r.t){er(f,msg(r.erro));$('#ctC').select();return}
  poe(GS,r.t);poe(GR,'');decide(r.eu)};
$('#ctC').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,6)});
$('#ctQ').onchange=e=>{$('#ctX').innerHTML=perguntas(e.target.value)};
$('#ctPedir').onsubmit=async e=>{e.preventDefault();const f=e.target,m=$('#ctM').value.trim().toLowerCase(),pf=$('#ctQ').value,q=respostas(pf);er(f);
  const falta=$('#ctN').value.trim().length<3?['nome','#ctN']:!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)?['email_invalido','#ctM']:digitos($('#ctF').value)<8?['fone','#ctF']:!$('#ctR').value.trim()?['rede','#ctR']:!pf?['perfil','#ctQ']
    :(pf==='comprador'||pf==='vendedor')&&!q.onde.length?['perfil_q','#ctOnde input']:(pf==='comprador'||pf==='vendedor')&&!q.tipo?['perfil_q','#ctT']:pf==='corretor'&&q.creci.length<3?['perfil_q','#ctK']:!$('#ctA').checked?['aceite','#ctA']:null;
  if(falta){er(f,MSG[falta[0]]);$(falta[1]).focus();return}
  mailAtual=m;ocupa(f,true,t('enviando'));
  const r=await api('cadastro',{nome:$('#ctN').value,email:m,fone:$('#ctF').value,rede:$('#ctR').value,perfil:pf,q,ref:le(GR),aceite:true,site:$('#ctS').value,lang:lg,g:gCred&&m===mailAtual?gCred:undefined});ocupa(f,false);
  if(r.t){poe(GS,r.t);poe(GR,'');decide(r.eu);return}
  if(r.ok||r.erro==='espere'){$('#ctPara').textContent=m;$('#ctC').value='';mostra('ctCod');er($('#ctCod'),r.existe?t('cod.existe'):r.ok?'':MSG.espere)}
  else{er(f,msg(r.erro));const c={rede:'#ctR',nome:'#ctN',email_invalido:'#ctM',perfil:'#ctQ',fone:'#ctF'}[r.erro];c&&$(c).focus()}};
$('#ctEspera').onsubmit=async e=>{e.preventDefault();const f=e.target;er(f);ocupa(f,true,t('verificando'));const r=await api('eu',{t:le(GS)});ocupa(f,false);
  if(!r.eu)return sair();if(r.eu.status==='pendente')er(f,t('esp.ainda'));decide(r.eu)};
$('#ctSai').onclick=sair;

/* ---------- dentro do app: Minha conta e convite ---------- */
let EU=null;
window.ContaEu=()=>EU;   // quem está logado, para outras partes do app
/* sinais para a equipe: terreno analisado, pedido de contato para comprar ou vender, indicação. Só para convidado aprovado; a equipe não gera sinal */
window.ContaSinal=(tipo,d={})=>EU&&!EU.admin?api('sinal',{t:le(GS),tipo,...d}).then(r=>{if(r.ok&&d.fone)EU.fone=d.fone;return r}):Promise.resolve({erro:'sem_conta'});
/* Proteção do conteúdo para quem entra com conta própria: a marca d'água leva o e-mail da conta e a data (quem fotografa a tela leva junto de quem veio),
   e salvar em PDF, imprimir e baixar o KML só valem para contas liberadas no painel (eu.exporta). É barreira de uso, não cofre: quem domina o navegador ainda copia. */
function protege(eu){const h=document.documentElement,q=new Date().toLocaleDateString('pt-BR'),tx=`${eu.email} · ${q}`;
  h.classList.toggle('sem-exporta',!eu.exporta);
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="340" height="230"><text x="14" y="128" transform="rotate(-24 170 115)" font-family="Arial,sans-serif" font-size="13" fill="#0f1e28" fill-opacity=".085">${esc(tx)}</text></svg>`;
  h.style.setProperty('--marca',`url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  const r=$('#res');if(r)r.dataset.marca=`Relatório gerado para ${eu.email} em ${q}. Uso pessoal: é proibido repassar, revender ou publicar. terraventos.com/app`}
function noApp(eu){protege(eu);EU=eu;document.documentElement.classList.add('convidado');   // esconde o que é só da equipe (ver home.css)
  const s=$('#btSair');if(!s||$('#ctMenu'))return;
  /* caminhos de quem vende e de quem é corretor: sempre no menu, com o WhatsApp da Terra Ventos e a regra da parceria */
  s.insertAdjacentHTML('beforebegin',(eu.admin?'':`<a id="mnVender" target="_blank" rel="noopener" href="https://wa.me/5585985572807?text=${encodeURIComponent('Olá! Quero vender ou anunciar um imóvel no litoral. Vim pelo Raio-X.')}">Vender ou anunciar um imóvel</a><a href="#" id="mnParceria">Parceria para corretores</a>`)+'<a href="#" id="ctMenu" data-faz="conta">'+t('mc.menu')+'</a>'+(eu.admin?'<a href="/app/admin/">Painel de acessos</a>':''));
  const pc=$('#mnParceria');if(pc)pc.onclick=e=>{e.preventDefault();let d=$('#parceria');
    if(!d){d=document.createElement('dialog');d.id='parceria';d.className='parc';d.setAttribute('aria-labelledby','parcT');
      d.innerHTML=`<h2 id="parcT">Parceria para corretores</h2><p>${t('q.corretor')}</p><p>Para registrar um cliente ou um imóvel, use “Minha conta e convites” no menu ou fale direto com a gente.</p><div class="parc-a"><a class="pri" target="_blank" rel="noopener" href="https://wa.me/5585985572807?text=${encodeURIComponent('Olá! Sou corretor e quero falar sobre a parceria do Raio-X.')}">Falar no WhatsApp</a><button type="button" data-x>Fechar</button></div>`;
      document.body.appendChild(d);d.querySelector('[data-x]').onclick=()=>d.close()}
    const m=$('#menu'),b=$('#btMenu');if(m&&!m.hidden&&b)b.click();d.showModal()}}
const convite=()=>location.origin+'/app/?ref='+EU.cod;
function pinta(){const d=$('#contaD'),n=EU.ind||{cad:0,apr:0};
  d.querySelector('.cd-c').innerHTML=`<p class="cd-q"><b>${esc(EU.nome)}</b><br>${esc(EU.email)}</p>
  <h3>${t('mc.conv_h')}</h3><p>${t('mc.conv_p')}</p>
  <div class="cd-l"><input id="cdLink" readonly value="${esc(convite())}" aria-label="${t('mc.link')}"><button type="button" id="cdCopia">${t('mc.copiar')}</button></div>
  ${navigator.share?'<button type="button" class="cd-bt cd-2" id="cdManda">'+t('mc.manda')+'</button>':''}
  <p class="cd-n" id="cdN">${n.cad===0?t('mc.n0'):lg==='pt'?`${n.cad} ${n.cad===1?'pessoa pediu':'pessoas pediram'} acesso pelo seu link. ${n.apr} ${n.apr===1?'aprovada':'aprovadas'}.`:t('mc.n',n)}</p>
  ${EU.admin?'':`<h3>${t('mc.ind_h')}</h3><p>${t('mc.ind_p')}</p><button type="button" class="cd-bt" data-ind="cliente">${t('mc.ind_c')}</button><button type="button" class="cd-bt cd-2" data-ind="terreno">${t('mc.ind_t')}</button>`}
  <p class="cd-e" role="status"></p>${window.Idi?window.Idi.seletor():''}`}
function indica(tp){const c=tp==='cliente',d=$('#contaD');   // formulário de indicação, no lugar do conteúdo de Minha conta
  d.querySelector('.cd-c').innerHTML=`<form id="cdInd" novalidate><h3>${t(c?'mc.ind_c':'mc.ind_t')}</h3>
  <label for="inN">${t(c?'in.nome_c':'in.nome_t')}</label><input id="inN" maxlength="80" autocomplete="off">
  <label for="inF">${t(c?'in.fone_c':'in.fone_t')}</label><input id="inF" type="tel" inputmode="tel" maxlength="30" autocomplete="off">
  <label for="inO">${t('in.onde')}</label><select id="inO"><option value="">${t('ped.escolha')}</option>${PR.map(x=>`<option value="${x[0]}">${x[1]}</option>`).join('')}<option value="outra">${t('q.outra')}</option></select>
  <label for="inB">${t(c?'in.obs_c':'in.obs_t')}</label><textarea id="inB" rows="3" maxlength="600"></textarea>
  <label class="cd-ck"><input id="inA" type="checkbox"><span>${t('in.aut')}</span></label>
  <button class="cd-bt">${t('in.bt')}</button><button type="button" class="cd-bt cd-2" id="inV">${t('in.volta')}</button>
  <p class="cd-e cd-er" role="alert"></p><p class="cd-r">${t('in.regra')}</p></form>`;
  const f=$('#cdInd'),e=f.querySelector('.cd-e');$('#inV').onclick=pinta;$('#inN').focus();
  f.onsubmit=async ev=>{ev.preventDefault();const nome=$('#inN').value.trim(),fone=$('#inF').value.trim(),obs=$('#inB').value.trim(),onde=$('#inO').value;e.textContent='';
    const falta=c&&nome.length<3?['in_nome','#inN']:c&&digitos(fone)<8?['in_fone','#inF']:!c&&!onde&&obs.length<10?['in_obs','#inB']:nome&&!$('#inA').checked?['in_aut','#inA']:null;
    if(falta){e.textContent=MSG[falta[0]];$(falta[1]).focus();return}
    const b=f.querySelector('button');b.disabled=true;const r=await window.ContaSinal(c?'indica_cliente':'indica_terreno',{quem:{nome,fone},onde,obs,autorizo:$('#inA').checked});b.disabled=false;
    if(!r.ok){e.textContent=msg(r.erro);return}
    pinta();d.querySelector('.cd-e').textContent=t('in.ok')}}
async function abreConta(){let d=$('#contaD');
  if(!d){d=document.createElement('dialog');d.id='contaD';d.setAttribute('aria-labelledby','cdT');
    d.innerHTML='<form method="dialog"><button class="sel-x" aria-label="'+t('fechar')+'">'+t('fechar')+'</button></form><h2 id="cdT">'+t('mc.h')+'</h2><div class="cd-c"></div>';document.body.appendChild(d);
    d.addEventListener('click',async e=>{const st=d.querySelector('.cd-e');if(e.target===d){d.close();return}
      if(e.target.id==='cdCopia'){try{await navigator.clipboard.writeText(convite());st.textContent=t('mc.copiado')}catch(x){$('#cdLink').select();st.textContent=t('mc.selecione')}}
      if(e.target.id==='cdManda')navigator.share({title:'Raio-X do litoral',text:t('mc.share'),url:convite()}).catch(()=>{});
      if(e.target.dataset.ind)indica(e.target.dataset.ind)})}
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
  if(t){
    /* conta conferida nesta aba há menos de 10 minutos: abre na hora e confere de novo em segundo plano, para a troca de página não esperar o servidor */
    const KE='tv-raiox-eu',marca=t.slice(-12),guarda=eu=>{try{sessionStorage.setItem(KE,JSON.stringify({m:marca,q:Date.now(),eu}))}catch(e){}},limpa=()=>{try{sessionStorage.removeItem(KE)}catch(e){}};
    let rec=null;try{rec=JSON.parse(sessionStorage.getItem(KE)||'null')}catch(e){}
    if(rec&&rec.m===marca&&Date.now()-rec.q<6e5&&rec.eu&&rec.eu.status==='aprovado'){
      decide(rec.eu);
      api('eu',{t}).then(r=>{if(r.eu){guarda(r.eu);if(r.eu.status!=='aprovado'||!!r.eu.exporta!==!!rec.eu.exporta)location.reload()}
        else if(r.erro!=='conexao'){poe(GS,'');limpa();location.reload()}});   // sessão encerrada ou aberta em outro aparelho: fecha
      return}
    const r=await api('eu',{t});
    if(r.eu){guarda(r.eu);return decide(r.eu)}limpa();if(r.erro!=='conexao')poe(GS,'');else{mostra('ctEntrar');er($('#ctEntrar'),MSG.conexao);return}
    if(r.motivo==='outro_aparelho'){mostra('ctEntrar');er($('#ctEntrar'),t('ent.outro'));return}}
  mostra(le(GR)?'ctPedir':'ctEntrar')})();
})();
