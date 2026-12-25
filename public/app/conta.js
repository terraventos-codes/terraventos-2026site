/* Contas do Raio-X. Quem não é da equipe entra com e-mail e um código enviado por e-mail, sem senha.
   Cadastro novo fica aguardando aprovação (painel em /app/admin/). Cada pessoa tem um link de indicação (/app/?ref=CÓDIGO).
   O plano profissional é pedido em "Minha conta" e confirmado à mão no painel; preço e link de pagamento ficam em dados/planos.json.
   Servidor: /api/conta. A entrada da equipe, com senha, continua no porta.js ("Sou da equipe"; link direto: /app/?equipe). */
(function(){
const GS='tv-raiox-sessao',GR='tv-raiox-ref',GA='tv-raiox-aceite',$=s=>document.querySelector(s),P=$('#porta'),F=$('#portaF');
if(!P||!F)return;
const le=k=>{try{return localStorage.getItem(k)||''}catch(e){return ''}},poe=(k,v)=>{try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}};
const api=(a,d={})=>fetch('/api/conta',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a,...d}),signal:AbortSignal.timeout(25000)}).then(r=>r.json()).catch(()=>({erro:'conexao'}));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const MSG={conexao:'Sem resposta do servidor. Verifique a conexão e tente de novo.',sem_cadastro:'Não encontramos cadastro com este e-mail. Peça seu acesso.',espere:'Acabamos de enviar um código. Espere um minuto para pedir outro.',
  muitos:'Muitos pedidos em pouco tempo. Tente de novo mais tarde.',email:'Não conseguimos enviar o e-mail agora. Tente de novo em instantes.',email_invalido:'Informe um e-mail válido.',codigo:'Código incorreto. Confira os 6 números do e-mail.',
  expirou:'Este código venceu. Peça um novo.',tentativas:'Muitas tentativas com este código. Peça um novo.',nome:'Informe seu nome completo.',rede:'Informe seu Instagram (@seuperfil) ou o link do seu LinkedIn.',perfil:'Escolha a opção que mais combina com você.',
  aceite:'Para pedir acesso, é preciso aceitar o aviso legal.',sem_banco:'O cadastro está fora do ar no momento. Tente mais tarde.',banco:'Não conseguimos gravar agora. Tente de novo em instantes.',sessao:'Sua sessão venceu. Entre de novo.'};
const msg=e=>MSG[e]||MSG.banco;
const qs=new URLSearchParams(location.search),rf=(qs.get('ref')||'').toUpperCase();
if(qs.has('ref')){if(/^[A-Z0-9]{6}$/.test(rf)&&!le(GS))poe(GR,rf);   // convite só vale para quem ainda não tem conta neste aparelho; depois sai do endereço
  try{const u=new URL(location.href);u.searchParams.delete('ref');history.replaceState(null,'',u)}catch(e){}}

/* ---------- telas da entrada ---------- */
const C=document.createElement('div');C.id='conta';
C.innerHTML=`<form id="ctAbre" novalidate><h1>Raio-X do litoral</h1><p class="porta-lead">Abrindo…</p></form>
<form id="ctEntrar" novalidate hidden><h1>Raio-X do litoral</h1><p class="porta-lead">Entre com seu e-mail. Enviamos um código na hora, sem senha.</p>
  <label for="ctE">Seu e-mail</label><input id="ctE" type="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false">
  <button>Receber código</button><p class="ct-erro" role="alert"></p>
  <p class="ct-links"><button type="button" class="ct-lk" data-vai="ctPedir">Ainda não tem acesso? Pedir acesso</button><button type="button" class="ct-lk" data-vai="portaF" id="ctEquipe">Sou da equipe Terra Ventos</button></p></form>
<form id="ctCod" novalidate hidden><h1>Confira seu e-mail</h1><p class="porta-lead">Enviamos um código de 6 números para <b id="ctPara"></b>. Ele vale por 15 minutos. Se não chegar, olhe a caixa de spam.</p>
  <label for="ctC">Código</label><input id="ctC" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]*" class="ct-cod">
  <button>Entrar</button><p class="ct-erro" role="alert"></p>
  <p class="ct-links"><button type="button" class="ct-lk" id="ctDeNovo">Enviar outro código</button><button type="button" class="ct-lk" data-vai="ctEntrar">Usar outro e-mail</button></p></form>
<form id="ctPedir" novalidate hidden><h1>Pedir acesso</h1><p class="porta-lead">O acesso é gratuito nesta fase. Conferimos cada perfil antes de liberar.</p>
  <p class="ct-ref" id="ctRef" hidden></p>
  <label for="ctN">Nome completo</label><input id="ctN" autocomplete="name" maxlength="80">
  <label for="ctM">E-mail</label><input id="ctM" type="email" autocomplete="email" inputmode="email" autocapitalize="none" spellcheck="false">
  <label for="ctR">Instagram ou LinkedIn</label><input id="ctR" autocapitalize="none" spellcheck="false" placeholder="@seuperfil ou link do LinkedIn" aria-describedby="ctRd"><p class="porta-dica" id="ctRd">É por ele que conferimos quem está pedindo.</p>
  <label for="ctQ">Você é</label><select id="ctQ"><option value="">Escolha</option><option value="comprador">Comprador</option><option value="advogado">Advogado</option><option value="vendedor">Vendedor ou proprietário</option><option value="corretor">Corretor</option><option value="arquiteto">Arquiteto ou incorporador</option><option value="outro">Outro</option></select>
  <input id="ctS" name="site" tabindex="-1" autocomplete="off" aria-hidden="true" class="ct-mel">
  <label class="ct-ck"><input id="ctA" type="checkbox"><span>Li e aceito o <a href="/app/termos/" target="_blank" rel="noopener">aviso legal e os termos de uso</a>. Meus dados serão usados para liberar o acesso e para a Terra Ventos falar comigo.</span></label>
  <button>Pedir acesso</button><p class="ct-erro" role="alert"></p>
  <p class="ct-links"><button type="button" class="ct-lk" data-vai="ctEntrar">Já tenho acesso: entrar</button></p></form>
<form id="ctEspera" novalidate hidden><h1 id="ctEt">Pedido recebido</h1><p class="porta-lead" id="ctEp"></p>
  <button>Verificar de novo</button><p class="ct-erro" role="alert"></p>
  <p class="ct-links"><a class="ct-lk" href="https://wa.me/5585985572807" target="_blank" rel="noopener">Falar com a Terra Ventos no WhatsApp</a><button type="button" class="ct-lk" id="ctSai">Sair</button></p></form>`;
P.appendChild(C);C.appendChild(F);F.hidden=true;
F.insertAdjacentHTML('beforeend','<p class="ct-links"><button type="button" class="ct-lk" data-vai="ctEntrar">Não sou da equipe: entrar com meu e-mail</button></p>');
const TELAS=['ctAbre','ctEntrar','ctCod','ctPedir','ctEspera','portaF'],er=(f,t)=>{f.querySelector('.ct-erro').textContent=t||''};
let mailAtual='';
function mostra(id){for(const t of TELAS)$('#'+t).hidden=t!==id;
  if(id==='ctPedir'){const r=le(GR),e=$('#ctRef');e.hidden=!r;e.textContent=r?'Você veio pelo convite '+r+'.':'';if(mailAtual&&!$('#ctM').value)$('#ctM').value=mailAtual}
  if(id==='ctEntrar'&&mailAtual)$('#ctE').value=mailAtual;
  const f=$('#'+id).querySelector(id==='portaF'?(($('#email')||{}).value?'#senha':'#email'):'input:not(.ct-mel),button');f&&f.focus({preventScroll:true})}
const ocupa=(f,on,txt)=>{const b=f.querySelector('button:not(.ct-lk)');b.disabled=on;if(on){b.dataset.t=b.textContent;b.textContent=txt}else if(b.dataset.t)b.textContent=b.dataset.t};
C.addEventListener('click',e=>{const b=e.target.closest('[data-vai]');if(b){for(const x of C.querySelectorAll('.ct-erro'))x.textContent='';mostra(b.dataset.vai)}});
const sair=()=>{poe(GS,'');location.reload()};
function espera(eu){$('#ctEt').textContent=eu.status==='pendente'?'Pedido recebido':'Acesso não liberado';
  $('#ctEp').textContent=eu.status==='pendente'?`Obrigado, ${eu.nome.split(' ')[0]}. Vamos conferir seu perfil e avisar em ${eu.email} quando o acesso estiver liberado.`:'Este cadastro não está liberado para usar o Raio-X. Se achar que é engano, fale com a gente.';
  $('#ctEspera button').hidden=eu.status!=='pendente';mostra('ctEspera')}
async function decide(eu){if(eu.status!=='aprovado')return espera(eu);
  await window.PortaConta(eu);   // mostra o aviso legal e abre o app
  const k='tv-raiox-conta-visto'+location.pathname;let ja=false;try{ja=!!sessionStorage.getItem(k);sessionStorage.setItem(k,'1')}catch(e){}
  if(!ja)api('eu',{t:le(GS),v:1,pg:location.pathname,ev:'visita',aceite:le(GA)});
  noApp(eu)}
$('#ctEntrar').onsubmit=async e=>{e.preventDefault();const f=e.target,m=$('#ctE').value.trim().toLowerCase();er(f);
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)){er(f,MSG.email_invalido);$('#ctE').focus();return}
  mailAtual=m;ocupa(f,true,'Enviando…');const r=await api('codigo',{email:m});ocupa(f,false);
  if(r.ok||r.erro==='espere'){$('#ctPara').textContent=m;$('#ctC').value='';mostra('ctCod');er($('#ctCod'),r.ok?'':MSG.espere)}else er(f,msg(r.erro))};
$('#ctDeNovo').onclick=async()=>{const f=$('#ctCod');er(f,'Enviando…');const r=await api('codigo',{email:mailAtual});er(f,r.ok?'Enviamos um código novo. Vale o mais recente.':msg(r.erro))};
$('#ctCod').onsubmit=async e=>{e.preventDefault();const f=e.target,c=$('#ctC').value.replace(/\D/g,'');er(f);
  if(c.length!==6){er(f,MSG.codigo);$('#ctC').focus();return}
  ocupa(f,true,'Conferindo…');const r=await api('entrar',{email:mailAtual,codigo:c});ocupa(f,false);
  if(!r.t){er(f,msg(r.erro));$('#ctC').select();return}
  poe(GS,r.t);poe(GR,'');decide(r.eu)};
$('#ctC').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,6)});
$('#ctPedir').onsubmit=async e=>{e.preventDefault();const f=e.target,m=$('#ctM').value.trim().toLowerCase();er(f);
  const falta=$('#ctN').value.trim().length<3?['nome','#ctN']:!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m)?['email_invalido','#ctM']:!$('#ctR').value.trim()?['rede','#ctR']:!$('#ctQ').value?['perfil','#ctQ']:!$('#ctA').checked?['aceite','#ctA']:null;
  if(falta){er(f,MSG[falta[0]]);$(falta[1]).focus();return}
  mailAtual=m;ocupa(f,true,'Enviando…');
  const r=await api('cadastro',{nome:$('#ctN').value,email:m,rede:$('#ctR').value,perfil:$('#ctQ').value,ref:le(GR),aceite:true,site:$('#ctS').value});ocupa(f,false);
  if(r.ok||r.erro==='espere'){$('#ctPara').textContent=m;$('#ctC').value='';mostra('ctCod');er($('#ctCod'),r.existe?'Este e-mail já tinha cadastro. Enviamos o código para entrar.':r.ok?'':MSG.espere)}
  else{er(f,msg(r.erro));const c={rede:'#ctR',nome:'#ctN',email_invalido:'#ctM',perfil:'#ctQ'}[r.erro];c&&$(c).focus()}};
$('#ctEspera').onsubmit=async e=>{e.preventDefault();const f=e.target;er(f);ocupa(f,true,'Verificando…');const r=await api('eu',{t:le(GS)});ocupa(f,false);
  if(!r.eu)return sair();if(r.eu.status==='pendente')er(f,'Ainda em conferência. Avisamos por e-mail assim que liberar.');decide(r.eu)};
$('#ctSai').onclick=sair;

/* ---------- dentro do app: Minha conta, convite e plano ---------- */
let EU=null,PL=null;
function noApp(eu){EU=eu;const s=$('#btSair');if(!s||$('#ctMenu'))return;
  s.insertAdjacentHTML('beforebegin','<a href="#" id="ctMenu" data-faz="conta">Minha conta e convites</a>'+(eu.admin?'<a href="/app/admin/">Painel de acessos</a>':''))}
const convite=()=>location.origin+'/app/?ref='+EU.cod;
function plano(){const p=(PL&&PL.pro)||{},nome=esc(p.nome||'Plano profissional');
  if(EU.plano==='pro')return `<p class="cd-ok">${nome} ativo${EU.pago?' desde '+new Date(EU.pago).toLocaleDateString('pt-BR'):''}.</p>`;
  let u=p.link||'';if(/^https:\/\/buy\.stripe\.com\//.test(u))u+=(u.includes('?')?'&':'?')+'prefilled_email='+encodeURIComponent(EU.email)+'&client_reference_id='+EU.cod;
  const paga=/^https:\/\//.test(u)?`<a class="cd-bt" id="cdPaga" href="${esc(u)}" target="_blank" rel="noopener">${EU.pedido?'Abrir a página de pagamento':'Assinar o plano profissional'}</a>`:'';
  if(EU.pedido)return `<p class="cd-ok">Recebemos seu pedido do plano profissional. ${paga?'Depois do pagamento, confirmamos por e-mail.':'A Terra Ventos vai falar com você por e-mail.'}</p>${paga}`;
  return `<p>Seu plano hoje: gratuito.</p><div class="cd-pl"><b>${nome}</b>${p.preco?`<span>${esc(p.preco)}</span>`:''}<p>${esc(p.resumo||'')}${p.preco?'':' Preço e condições em definição.'}</p></div>
    ${paga||'<button type="button" class="cd-bt" id="cdQuero">Tenho interesse no plano profissional</button>'}`}
function pinta(){const d=$('#contaD'),n=EU.ind||{cad:0,apr:0};
  d.querySelector('.cd-c').innerHTML=`<p class="cd-q"><b>${esc(EU.nome)}</b><br>${esc(EU.email)}</p>
  <h3>Convide alguém</h3><p>Quem pedir acesso pelo seu link fica registrado como convite seu.</p>
  <div class="cd-l"><input id="cdLink" readonly value="${esc(convite())}" aria-label="Seu link de convite"><button type="button" id="cdCopia">Copiar</button></div>
  ${navigator.share?'<button type="button" class="cd-bt cd-2" id="cdManda">Enviar convite</button>':''}
  <p class="cd-n" id="cdN">${n.cad===0?'Ninguém pediu acesso pelo seu link ainda.':`${n.cad} ${n.cad===1?'pessoa pediu':'pessoas pediram'} acesso pelo seu link. ${n.apr} ${n.apr===1?'aprovada':'aprovadas'}.`}</p>
  <h3>Plano</h3><div id="cdPl">${plano()}</div><p class="cd-e" role="status"></p>`}
async function abreConta(){let d=$('#contaD');
  if(!d){d=document.createElement('dialog');d.id='contaD';d.setAttribute('aria-labelledby','cdT');
    d.innerHTML='<form method="dialog"><button class="sel-x" aria-label="Fechar a minha conta">Fechar</button></form><h2 id="cdT">Minha conta</h2><div class="cd-c"></div>';document.body.appendChild(d);
    d.addEventListener('click',async e=>{const st=d.querySelector('.cd-e');if(e.target===d){d.close();return}
      if(e.target.id==='cdCopia'){try{await navigator.clipboard.writeText(convite());st.textContent='Link copiado.'}catch(x){$('#cdLink').select();st.textContent='Selecione e copie o link.'}}
      if(e.target.id==='cdManda')navigator.share({title:'Raio-X do litoral',text:'Uso o Raio-X do litoral, da Terra Ventos, para conferir terrenos no litoral do Ceará antes de comprar. Peça acesso por este link:',url:convite()}).catch(()=>{});
      if(e.target.id==='cdQuero'){e.target.disabled=true;const r=await api('plano',{t:le(GS)});if(r.eu){EU=r.eu;pinta();d.querySelector('.cd-e').textContent='Pedido registrado.'}else{e.target.disabled=false;st.textContent=msg(r.erro)}}
      if(e.target.id==='cdPaga'&&!EU.pedido)api('plano',{t:le(GS)}).then(r=>{if(r.eu){EU=r.eu;pinta()}})})}
  pinta();d.showModal?d.showModal():d.setAttribute('open','');
  const [r,p]=await Promise.all([api('eu',{t:le(GS)}),PL?PL:fetch('/app/dados/planos.json').then(x=>x.json()).catch(()=>({}))]);PL=p;if(r.eu)EU=r.eu;pinta()}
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
