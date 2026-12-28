/* Painel de acessos do Raio-X: aprova ou recusa cadastros, bloqueia e apaga cadastro; mostra os pedidos de contato de compradores e vendedores,
   as indicações de cliente e de terreno e os pedidos de laudo antigos.
   Usa a sessão criada na entrada do app (/app). Só responde para e-mail de administrador (RAIOX_ADMINS no servidor). */
(function(){
const $=s=>document.querySelector(s),T=(()=>{try{return localStorage.getItem('tv-raiox-sessao')||''}catch(e){return ''}})();
const api=(a,d={})=>fetch('/api/conta',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({a,t:T,...d}),signal:AbortSignal.timeout(40000)}).then(r=>r.json()).catch(()=>({erro:'conexao'}));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const dia=v=>v?new Date(v).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric'}):'';
const ROT={pendente:'Aguardando aprovação',aprovado:'Aprovado',recusado:'Recusado',bloqueado:'Bloqueado',novo:'E-mail não confirmado'};
let US=[],CT=[],IN=[],filtro='pendente';
const zap=f=>{const d=String(f||'').replace(/\D/g,'');return d.length>=10?`<a href="https://wa.me/${d.length<=11?'55'+d:d}" target="_blank" rel="noopener noreferrer">${esc(f)}</a>`:esc(f||'')};
const PF={comprador:'Comprador',advogado:'Advogado',vendedor:'Vendedor ou proprietário',corretor:'Corretor',arquiteto:'Arquiteto ou incorporador',outro:'Outro'},FX={ate500:'até R$ 500 mil',de500a1:'R$ 500 mil a R$ 1 milhão',de1a3:'R$ 1 a 3 milhões',mais3:'acima de R$ 3 milhões',nao_sei:'valor a definir'},DC={matricula:'matrícula',idace:'título do Idace',posse:'posse sem registro',nao_sei:'documento a conferir'};
const SN={cadastro:'pediu acesso',analise:'analisou',pesquisa:'só pesquisando',comprar:'quer comprar',vender:'quer vender',indica_cliente:'indicou cliente',indica_terreno:'indicou terreno'};
const onde=t=>t?[t.vila,t.mun].filter(Boolean).join(', ')+(t.area?`, ${Number(t.area).toLocaleString('pt-BR')} m²`:''):'';
const mapa=t=>t&&t.lat!=null?` · <a href="https://www.google.com/maps/search/?api=1&query=${Number(t.lat)},${Number(t.lon)}" target="_blank" rel="noopener noreferrer">ver no mapa</a>`:'';
function contato(p){const d=p.de||{},t=p.terreno,x=[p.valor?FX[p.valor]:'',p.doc?DC[p.doc]:''].filter(Boolean).join(' · ');
  return `<div class="cd"><h2>${esc(d.nome)} <span class="st pendente">${p.tipo==='comprar'?'Quer comprar':'Quer vender'}</span>${p.parceria?'<span class="st">Corretor · parceria 50/50</span>':''}</h2>
  <p>${esc(PF[d.perfil]||d.perfil)} · <a href="mailto:${esc(d.email)}">${esc(d.email)}</a>${d.fone?' · '+zap(d.fone):''}</p>${t?`<p>Terreno: ${esc(onde(t))} · ${esc(t.tit)}${mapa(t)}</p>`:''}${x?`<p>${esc(x)}</p>`:''}${p.obs?`<p>${esc(p.obs)}</p>`:''}
  <p class="dt">Pedido em ${dia(p.em)}${d.ref?' · veio pelo convite '+esc(d.ref):''}</p></div>`}
function indicacao(p){const d=p.de||{},q=p.quem||{},t=p.terreno;
  return `<div class="cd"><h2>${esc(q.nome||'Terreno')} <span class="st pendente">${p.tipo==='indica_cliente'?'Cliente indicado':'Terreno indicado'}</span></h2>
  <p>${q.fone?zap(q.fone)+' · ':''}${esc(p.onde||'')}</p>${t?`<p>Terreno: ${esc(onde(t))}${mapa(t)}</p>`:''}${p.obs?`<p>${esc(p.obs)}</p>`:''}
  <p class="dt">Indicado por ${esc(d.nome)} (${esc(PF[d.perfil]||d.perfil)}, convite ${esc(d.cod)}) em ${dia(p.em)} · <a href="mailto:${esc(d.email)}">${esc(d.email)}</a>${d.fone?' · '+zap(d.fone):''}</p></div>`}
const some=m=>{$('#sub').innerHTML=m;$('#corpo').hidden=true};
const rede=u=>/^https:\/\/([a-z0-9-]+\.)*(instagram|linkedin)\.com\//.test(u||'')?`<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u.replace(/^https:\/\/(www\.)?/,''))}</a>`:esc(u||'');
function cartao(u){const quem=u.ref?US.find(x=>x.cod===u.ref):null,ac=[];
  if(u.status!=='aprovado')ac.push(['aprovar','Aprovar','ok']);
  if(u.status==='pendente')ac.push(['recusar','Recusar','nao']);
  if(u.status==='aprovado'&&!u.admin)ac.push(['bloquear','Bloquear','nao']);
  if(u.status==='aprovado'&&!u.admin)ac.push(u.exporta?['exporta_nao','Tirar exportação','ne']:['exporta_sim','Liberar exportação (PDF e KML)','ok']);
  if((u.aparelhos||[]).length)ac.push(['encerrar','Desconectar aparelhos','ne']);
  if(!u.admin)ac.push(['apagar','Apagar cadastro','ne']);
  return `<li class="cd" data-id="${esc(u.id)}"><h2>${esc(u.nome)} <span class="st ${esc(u.status)}">${ROT[u.status]||esc(u.status)}</span>${u.admin?'<span class="st">Administrador</span>':''}</h2>
  <p>${esc(u.perfil)} · <a href="mailto:${esc(u.email)}">${esc(u.email)}</a>${u.fone?' · '+zap(u.fone):''}${u.rede?' · '+rede(u.rede):''}</p>${u.busca?`<p>${esc(u.busca)}</p>`:''}${u.perfil==='Corretor'&&u.status==='pendente'?'<p><b>Corretor:</b> aprove só como parceiro, com comissão em 50/50.</p>':''}${(u.sinais||[]).some(e=>e.t!=='cadastro')?`<p class="dt">Últimos sinais: ${u.sinais.filter(e=>e.t!=='cadastro').map(e=>esc(`${dia(e.em)} ${SN[e.t]||e.t}${e.mun?' em '+(e.vila||e.mun):''}`)).join(' · ')}</p>`:''}
  <p class="dt">Cadastro em ${dia(u.criado)}${u.aprovado?' · aprovado em '+dia(u.aprovado):''}${u.ultimo?' · última visita em '+dia(u.ultimo):''} · ${u.visitas} ${u.visitas===1?'visita':'visitas'}</p>
  <p class="dt">Código de convite ${esc(u.cod)} · convidou ${u.ind.cad} (${u.ind.apr} ${u.ind.apr===1?'aprovada':'aprovadas'})${u.ref?' · veio pelo convite de '+esc(quem?quem.nome:u.ref):''}</p>
  <p class="dt">${u.exporta?'Pode exportar o relatório':'Sem exportação'} · ${(u.aparelhos||[]).length?(u.aparelhos.length===1?'1 aparelho conectado':u.aparelhos.length+' aparelhos conectados')+' ('+u.aparelhos.map(a=>esc(a.ap)).join(', ')+')':'nenhum aparelho conectado'} · ${u.entradas30||0} ${u.entradas30===1?'entrada':'entradas'} em 30 dias${(u.entradas30||0)>=8||(u.redes30||0)>=6?' · <b>muitas entradas: pode estar emprestando o acesso</b>':''}</p>
  <div class="pn-ac">${ac.map(a=>`<button type="button" class="${a[2]}" data-o="${a[0]}">${a[1]}</button>`).join('')}</div></li>`}
function pinta(){const q=$('#busca').value.trim().toLowerCase(),n=s=>US.filter(u=>s==='todos'||u.status===s).length;
  $('#filtros').innerHTML=[['pendente','Aguardando'],['aprovado','Aprovados'],['recusado','Recusados'],['bloqueado','Bloqueados'],['todos','Todos']].map(f=>`<button type="button" data-f="${f[0]}" aria-pressed="${filtro===f[0]}">${f[1]} (${n(f[0])})</button>`).join('');
  const v=US.filter(u=>(filtro==='todos'||u.status===filtro)&&(!q||[u.nome,u.email,u.cod,u.rede].join(' ').toLowerCase().includes(q))).sort((a,b)=>String(b.criado).localeCompare(String(a.criado)));
  $('#lista').innerHTML=v.map(cartao).join('')||`<li class="vazio">${q?'Nenhum cadastro com essa busca.':filtro==='pendente'?'Nenhum pedido aguardando aprovação.':'Nenhum cadastro nesta lista.'}</li>`}
const diz=(t,erro)=>{const a=$('#aviso');a.textContent=t;a.className=erro?'erro':''};
async function carrega(){if(!T)return some('Entre no <a href="/app/">Raio-X</a> com um e-mail de administrador e volte a esta página.');
  const r=await api('adm_lista');
  if(r.erro==='conexao')return some('Sem resposta do servidor. Verifique a conexão e recarregue a página.');
  if(!r.usuarios)return some('Esta página é só para administradores. Entre no <a href="/app/">Raio-X</a> com um e-mail de administrador.');
  US=r.usuarios;$('#corpo').hidden=false;
  $('#sub').textContent=`${US.filter(u=>u.status==='aprovado').length} com acesso · ${US.filter(u=>u.status==='pendente').length} aguardando`;
  $('#equipe').innerHTML=r.equipe.length?'<table><tr><th>E-mail informado</th><th>Visitas</th><th>Última</th></tr>'+r.equipe.sort((a,b)=>String(b.ultimo).localeCompare(String(a.ultimo))).map(e=>`<tr><td>${esc(e.email)}</td><td>${e.visitas}</td><td>${dia(e.ultimo)}</td></tr>`).join('')+'</table>':'<p>Nenhuma visita registrada ainda.</p>';
  const V=r.vigia,pend=V?V.itens.filter(x=>x.pendente):[];$('#sVigia').textContent=V&&V.ultima?`Vigia das fontes (${pend.length} para revisar · conferido em ${dia(V.ultima)})`:'Vigia das fontes (ainda não rodou)';$('#dVigia').open=pend.length>0;
  $('#vigia').innerHTML=V&&V.ultima?'<p>A cada 15 dias o vigia relê as páginas oficiais e avisa por e-mail o que mudou. Ele não altera o app: depois de conferir e atualizar o dado, marque a fonte como revisada.</p>'+V.itens.sort((a,b)=>b.pendente-a.pendente||a.n.localeCompare(b.n)).map(x=>`<div class="cd" data-v="${esc(x.id)}"><h2>${esc(x.n)} <span class="st ${x.pendente?'pendente':x.manual?'':x.falhas>=2?'recusado':'aprovado'}">${x.pendente?'Mudou na origem':x.manual?'Conferir à mão':x.falhas>=2?'Fora do ar':'Sem mudança'}</span></h2>
    <p><a href="${esc(/^https:\/\//.test(x.u)?x.u:'#')}" target="_blank" rel="noopener noreferrer">${esc(x.u.replace(/^https:\/\/(www\.)?/,'').slice(0,70))}</a></p>${x.novo.length?`<p>Texto novo: ${x.novo.map(esc).join(' · ')}</p>`:''}
    <p class="dt">${x.manual?'Pasta do Google Drive: o vigia não consegue ler.':x.visto?'Lida em '+dia(x.visto):'Ainda não lida'}${x.mudou?' · mudou em '+dia(x.mudou):''}${x.erro?' · '+esc(x.erro):''}</p>${x.pendente?'<div class="pn-ac"><button type="button" class="ok" data-rev="1">Marcar como revisada</button></div>':''}</div>`).join(''):'<p>O vigia roda sozinho nos dias 1 e 15 de cada mês.</p>';
  CT=r.contatos||[];IN=r.indicacoes||[];const novo=a=>a.some(p=>Date.now()-Date.parse(p.em)<7*864e5);
  $('#sCont').textContent=`Compradores e vendedores que pediram contato (${CT.length})`;$('#dCont').open=novo(CT);$('#cont').innerHTML=CT.length?CT.map(contato).join(''):'<p>Nenhum pedido de contato ainda.</p>';
  $('#sInd').textContent=`Indicações de cliente e de terreno (${IN.length})`;$('#dInd').open=novo(IN);$('#ind').innerHTML=IN.length?IN.map(indicacao).join(''):'<p>Nenhuma indicação ainda.</p>';
  const FB=r.recados||[],NT=FB.filter(x=>x.tipo==='nota'&&!x.segue),ab=FB.filter(x=>x.texto&&!x.feito),TP={erro:'Problema',ideia:'Sugestão',duvida:'Dúvida',nota:'Avaliação'},NV=['','não ajudou','ajudou em parte','ajudou'];
  $('#sRecados').textContent=`Ajuda e feedback (${ab.length} em aberto)`;$('#dRecados').open=ab.length>0;
  $('#recados').innerHTML=(NT.length?`<p><b>"Este Raio-X ajudou?"</b> ${NT.length} ${NT.length===1?'resposta':'respostas'}: ${NT.filter(x=>x.nota===3).length} ajudou, ${NT.filter(x=>x.nota===2).length} em parte, ${NT.filter(x=>x.nota===1).length} não ajudou.</p>`:'')+
    (FB.filter(x=>x.texto).length?FB.filter(x=>x.texto).map(x=>`<div class="cd${x.feito?' feito':''}"><h2>${TP[x.tipo]||'Recado'}${x.nota?' · '+NV[x.nota]:''}</h2><p>${esc(x.nome||'Sem conta')}${x.email?` · <a href="mailto:${esc(x.email)}">${esc(x.email)}</a>`:''}</p><p class="rc-t">${esc(x.texto)}</p><p class="dt">${dia(x.em)} · ${esc(x.pg||'')} · tela ${esc(x.tela||'?')} · ${esc(x.nav||'')}</p><p><button type="button" class="pn-x" data-rc="${esc(x.id)}" data-feito="${x.feito?0:1}">${x.feito?'Reabrir':'Marcar como resolvido'}</button>${x.feito?` <span class="dt">resolvido em ${dia(x.feito.em)}</span>`:''}</p></div>`).join(''):'<p>Nenhum recado ainda.</p>');
  const L=r.laudos||[];$('#sLaudos').textContent=`Pedidos de laudo (${L.length})`;$('#dLaudos').open=L.length>0;
  $('#laudos').innerHTML=L.length?L.map(p=>{const t=p.terreno||{},f=String(p.fone||'').replace(/\D/g,''),m=/^https:\/\/www\.google\.com\/maps\//.test(p.mapa||'')?p.mapa:'';
    return `<div class="cd"><h2>${esc(p.nome)}</h2><p><a href="mailto:${esc(p.email)}">${esc(p.email)}</a>${f.length>=10?` · <a href="https://wa.me/${f.length<=11?'55'+f:f}" target="_blank" rel="noopener noreferrer">${esc(p.fone)}</a>`:p.fone?' · '+esc(p.fone):''}</p>
    <p>Terreno${t.mun?' em '+esc(t.mun):''}, ${Number(t.area||0).toLocaleString('pt-BR')} m² · ${esc(t.tit)}${m?` · <a href="${esc(m)}" target="_blank" rel="noopener noreferrer">ver no mapa</a>`:''}</p>${p.obs?`<p>${esc(p.obs)}</p>`:''}<p class="dt">Pedido em ${dia(p.em)}${p.conta?' · tem conta no Raio-X':''}</p></div>`}).join(''):'<p>Nenhum pedido de laudo ainda.</p>';
  pinta()}
$('#recados').onclick=async e=>{const b=e.target.closest('[data-rc]');if(!b)return;b.disabled=true;const r=await api('adm_recado',{id:b.dataset.rc,feito:b.dataset.feito==='1'});if(r.ok)carrega();else b.disabled=false};
$('#filtros').onclick=e=>{const b=e.target.closest('[data-f]');if(b){filtro=b.dataset.f;pinta()}};
$('#busca').oninput=pinta;
$('#vigia').onclick=async e=>{const b=e.target.closest('[data-rev]');if(!b)return;b.disabled=true;const r=await api('adm_vigia',{id:b.closest('.cd').dataset.v});if(r.ok)carrega();else b.disabled=false};
$('#lista').onclick=async e=>{const b=e.target.closest('[data-o]');if(!b)return;const li=b.closest('.cd'),u=US.find(x=>x.id===li.dataset.id),o=b.dataset.o;
  const PERG={apagar:`Apagar o cadastro de ${u.nome}? Não dá para desfazer.`,recusar:`Recusar o pedido de ${u.nome}?`,bloquear:`Bloquear o acesso de ${u.nome}?`,encerrar:`Desconectar ${u.nome} de todos os aparelhos? A pessoa entra de novo com um código.`};
  if(PERG[o]&&!confirm(PERG[o]))return;
  for(const x of li.querySelectorAll('button'))x.disabled=true;diz('Gravando…');
  const r=await api('adm_muda',{id:u.id,o});
  if(!r.ok){for(const x of li.querySelectorAll('button'))x.disabled=false;return diz('Não consegui gravar. Tente de novo.',true)}
  if(r.apagado)US=US.filter(x=>x.id!==r.apagado);else US[US.indexOf(u)]=r.usuario;
  diz({aprovar:`${u.nome} aprovado. Enviamos o e-mail de liberação.`,recusar:'Pedido recusado.',bloquear:'Acesso bloqueado.',apagar:'Cadastro apagado.',exporta_sim:'Exportação liberada para esta conta.',exporta_nao:'Exportação retirada.',encerrar:'Aparelhos desconectados.'}[o]);pinta()};
const cel=v=>{v=String(v??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};
const baixa=(nome,linhas)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+linhas.map(l=>l.map(cel).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download=nome;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
$('#btCsv').onclick=()=>{const c=['nome','email','fone','rede','perfil','busca','status','cod','ref','criado','aprovado','ultimo','visitas'];baixa('raio-x-cadastros.csv',[c,...US.map(u=>c.map(k=>u[k]))])};
$('#btCont').onclick=()=>baixa('raio-x-contatos-e-indicacoes.csv',[['data','tipo','nome','perfil','email','whatsapp','convite de origem','local','área m²','resultado','valor','documento','pessoa indicada','whatsapp da pessoa indicada','recado','mapa'],
  ...[...CT,...IN].sort((a,b)=>String(b.em).localeCompare(String(a.em))).map(p=>{const d=p.de||{},t=p.terreno||{},q=p.quem||{};
    return [dia(p.em),SN[p.tipo]||p.tipo,d.nome,PF[d.perfil]||d.perfil,d.email,d.fone,d.ref,[t.vila,t.mun].filter(Boolean).join(', ')||p.onde,t.area,t.tit,p.valor?FX[p.valor]:'',p.doc?DC[p.doc]:'',q.nome,q.fone,p.obs,t.lat!=null?`https://www.google.com/maps/search/?api=1&query=${t.lat},${t.lon}`:'']})]);
carrega();
})();
