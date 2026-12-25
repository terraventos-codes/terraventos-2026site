/* Painel de acessos do Raio-X: aprova ou recusa cadastros, bloqueia, marca o plano como pago e apaga cadastro a pedido da pessoa.
   Usa a sessão criada na entrada do app (/app). Só responde para e-mail de administrador (RAIOX_ADMINS no servidor). */
(function(){
const $=s=>document.querySelector(s),T=(()=>{try{return localStorage.getItem('tv-raiox-sessao')||''}catch(e){return ''}})();
const api=(a,d={})=>fetch('/api/conta',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a,t:T,...d}),signal:AbortSignal.timeout(40000)}).then(r=>r.json()).catch(()=>({erro:'conexao'}));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const dia=v=>v?new Date(v).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'}):'';
const ROT={pendente:'Aguardando aprovação',aprovado:'Aprovado',recusado:'Recusado',bloqueado:'Bloqueado',novo:'E-mail não confirmado'};
let US=[],filtro='pendente';
const some=m=>{$('#sub').innerHTML=m;$('#corpo').hidden=true};
const rede=u=>/^https:\/\/([a-z0-9-]+\.)*(instagram|linkedin)\.com\//.test(u||'')?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u.replace(/^https:\/\/(www\.)?/,''))}</a>`:esc(u||'');
function cartao(u){const quem=u.ref?US.find(x=>x.cod===u.ref):null,ac=[];
  if(u.status!=='aprovado')ac.push(['aprovar','Aprovar','ok']);
  if(u.status==='pendente')ac.push(['recusar','Recusar','nao']);
  if(u.status==='aprovado'&&!u.admin)ac.push(['bloquear','Bloquear','nao']);
  if(u.status==='aprovado')ac.push(u.plano==='pro'?['gratis','Voltar para o plano gratuito','ne']:['pago','Marcar plano profissional como pago','ne']);
  if(!u.admin)ac.push(['apagar','Apagar cadastro','ne']);
  return `<li class="cd" data-id="${esc(u.id)}"><h2>${esc(u.nome)} <span class="st ${esc(u.status)}">${ROT[u.status]||esc(u.status)}</span>${u.plano==='pro'?'<span class="st pro">Plano profissional</span>':''}${u.pedido?'<span class="st pendente">Pediu o plano profissional</span>':''}${u.admin?'<span class="st">Administrador</span>':''}</h2>
  <p>${esc(u.perfil)} · <a href="mailto:${esc(u.email)}">${esc(u.email)}</a>${u.rede?' · '+rede(u.rede):''}</p>
  <p class="dt">Cadastro em ${dia(u.criado)}${u.aprovado?' · aprovado em '+dia(u.aprovado):''}${u.ultimo?' · última visita em '+dia(u.ultimo):''} · ${u.visitas} ${u.visitas===1?'visita':'visitas'}${u.pago?' · pago em '+dia(u.pago):''}</p>
  <p class="dt">Código de convite ${esc(u.cod)} · convidou ${u.ind.cad} (${u.ind.apr} ${u.ind.apr===1?'aprovada':'aprovadas'})${u.ref?' · veio pelo convite de '+esc(quem?quem.nome:u.ref):''}</p>
  <div class="pn-ac">${ac.map(a=>`<button type="button" class="${a[2]}" data-o="${a[0]}">${a[1]}</button>`).join('')}</div></li>`}
function pinta(){const q=$('#busca').value.trim().toLowerCase(),n=s=>US.filter(u=>s==='todos'||(s==='pro'?u.plano==='pro'||u.pedido:u.status===s)).length;
  $('#filtros').innerHTML=[['pendente','Aguardando'],['aprovado','Aprovados'],['pro','Plano profissional'],['recusado','Recusados'],['bloqueado','Bloqueados'],['todos','Todos']].map(f=>`<button type="button" data-f="${f[0]}" aria-pressed="${filtro===f[0]}">${f[1]} (${n(f[0])})</button>`).join('');
  const v=US.filter(u=>(filtro==='todos'||(filtro==='pro'?u.plano==='pro'||u.pedido:u.status===filtro))&&(!q||[u.nome,u.email,u.cod,u.rede].join(' ').toLowerCase().includes(q))).sort((a,b)=>String(b.criado).localeCompare(String(a.criado)));
  $('#lista').innerHTML=v.map(cartao).join('')||`<li class="vazio">${q?'Nenhum cadastro com essa busca.':filtro==='pendente'?'Nenhum pedido aguardando aprovação.':'Nenhum cadastro nesta lista.'}</li>`}
const diz=(t,erro)=>{const a=$('#aviso');a.textContent=t;a.className=erro?'erro':''};
async function carrega(){if(!T)return some('Entre no <a href="/app/">Raio-X</a> com um e-mail de administrador e volte a esta página.');
  const r=await api('adm_lista');
  if(r.erro==='conexao')return some('Sem resposta do servidor. Verifique a conexão e recarregue a página.');
  if(!r.usuarios)return some('Esta página é só para administradores. Entre no <a href="/app/">Raio-X</a> com um e-mail de administrador.');
  US=r.usuarios;$('#corpo').hidden=false;
  $('#sub').textContent=`${US.filter(u=>u.status==='aprovado').length} com acesso · ${US.filter(u=>u.status==='pendente').length} aguardando · ${US.filter(u=>u.plano==='pro').length} no plano profissional`;
  $('#equipe').innerHTML=r.equipe.length?'<table><tr><th>E-mail informado</th><th>Visitas</th><th>Última</th></tr>'+r.equipe.sort((a,b)=>String(b.ultimo).localeCompare(String(a.ultimo))).map(e=>`<tr><td>${esc(e.email)}</td><td>${e.visitas}</td><td>${dia(e.ultimo)}</td></tr>`).join('')+'</table>':'<p>Nenhuma visita registrada ainda.</p>';
  pinta()}
$('#filtros').onclick=e=>{const b=e.target.closest('[data-f]');if(b){filtro=b.dataset.f;pinta()}};
$('#busca').oninput=pinta;
$('#lista').onclick=async e=>{const b=e.target.closest('[data-o]');if(!b)return;const li=b.closest('.cd'),u=US.find(x=>x.id===li.dataset.id),o=b.dataset.o;
  const PERG={apagar:`Apagar o cadastro de ${u.nome}? Não dá para desfazer.`,recusar:`Recusar o pedido de ${u.nome}?`,bloquear:`Bloquear o acesso de ${u.nome}?`,pago:`Confirmar que ${u.nome} pagou o plano profissional? A pessoa recebe um e-mail.`};
  if(PERG[o]&&!confirm(PERG[o]))return;
  for(const x of li.querySelectorAll('button'))x.disabled=true;diz('Gravando…');
  const r=await api('adm_muda',{id:u.id,o});
  if(!r.ok){for(const x of li.querySelectorAll('button'))x.disabled=false;return diz('Não consegui gravar. Tente de novo.',true)}
  if(r.apagado)US=US.filter(x=>x.id!==r.apagado);else US[US.indexOf(u)]=r.usuario;
  diz({aprovar:`${u.nome} aprovado. Enviamos o e-mail de liberação.`,recusar:'Pedido recusado.',bloquear:'Acesso bloqueado.',pago:'Plano profissional ativo. A pessoa foi avisada por e-mail.',gratis:'Voltou para o plano gratuito.',apagar:'Cadastro apagado.'}[o]);pinta()};
$('#btCsv').onclick=()=>{const c=['nome','email','rede','perfil','status','plano','cod','ref','criado','aprovado','ultimo','visitas'],cel=v=>{v=String(v??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
  const t='\ufeff'+[c.join(';'),...US.map(u=>c.map(k=>cel(u[k])).join(';'))].join('\r\n'),a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([t],{type:'text/csv;charset=utf-8'}));a.download='raio-x-cadastros.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
carrega();
})();
