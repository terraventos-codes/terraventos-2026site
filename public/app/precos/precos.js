/* Página Preços: quanto se pede por terreno e casa em cada vila, e onde um preço fica frente ao mercado.
   Depende do porta.js (window.Porta) e do mercado.js (window.Mercado). */
(async()=>{'use strict';
const {$,esc,nf,rs,curto,tam,data,estat,num,carrega,MIN,PORTES,porte,referencia,barras}=window.Mercado;
const EN=()=>document.documentElement.lang==='en';   // os trechos novos já saem no idioma certo e levam data-pt para o tradutor não mexer
await window.Porta;
let D;try{D=await carrega()}catch(e){$('#pCorpo').innerHTML='<p class="veredito">Não foi possível carregar os dados de preços. Tente de novo em instantes.</p>';return}
const q=new URLSearchParams(location.search);
const F={t:q.get('t')==='casa'?'casa':'terreno',v:D.p.vilas.includes(q.get('v'))?q.get('v'):'',f:'',a:''};
const nomeT=()=>F.t==='casa'?'casas':'terrenos';
const passa=(x,fora)=>x.t===F.t&&(fora==='v'||!F.v||x.v===F.v)&&(fora==='f'||!F.f||x.f===F.f)&&(()=>{if(!F.a)return true;const [de,ate]=F.a.split('-').map(Number);return x.a!=null&&x.a>=de&&x.a<ate})();
const grupo=(linhas,chave)=>{const g=new Map;for(const x of linhas){if(x.m==null)continue;(g.get(x[chave])||g.set(x[chave],[]).get(x[chave])).push(x.m)}return [...g].map(([k,v])=>({k,...estat(v)}))};

$('#pBase').textContent=`${nf(D.p.total)} anúncios de ${D.p.fontes} fontes, coletados em ${data(D.p.coletado)}.`;
$('#fVila').innerHTML='<option value="">Todas as vilas</option>'+D.p.vilas.map(v=>`<option>${esc(v)}</option>`).join('');
$('#fFaixa').innerHTML='<option value="">Qualquer distância</option>'+D.p.faixas.map(f=>`<option value="${esc(f)}">${esc(f[0].toUpperCase()+f.slice(1))}</option>`).join('');

function pinta(){
  for(const r of document.querySelectorAll('input[name=tipo]'))r.checked=r.value===F.t;
  $('#fVila').value=F.v;$('#fFaixa').value=F.f;$('#fArea').value=F.a;$('#cAreaR').textContent=F.t==='casa'?'Área construída':'Área do terreno';
  const L=D.L.filter(x=>passa(x)),S=estat(L.map(x=>x.m)),P=estat(L.map(x=>x.p));
  const tv=estat(L.filter(x=>x.tv).map(x=>x.m)),ou=estat(L.filter(x=>!x.tv).map(x=>x.m));
  // com menos de MIN anúncios com preço e área, a mediana não aparece: amostra pequena engana
  /* vila "em breve": os poucos anúncios públicos não mostram o mercado de lá, então não sai número nenhum (lista em precos.json) */
  const breve=(D.p.em_breve||[]).includes(F.v),txtBreve=EN()?`Coming soon: we are collecting real values in ${F.v} with residents and local brokers. The few public listings there do not show the local market.`:`Em breve: estamos reunindo valores reais de ${F.v} com moradores e corretores locais. Os poucos anúncios públicos não mostram o mercado de lá.`;
  const pouco=S.n<MIN,semMed=breve?`<div class="num" data-pt><p class="aviso">${EN()?'Coming soon':'Em breve'}</p><b>—</b><p class="aviso">${esc(txtBreve)}</p></div>`:`<div class="num" data-pt><p class="aviso">${EN()?'Too few listings for a median':'Poucos anúncios para dar a mediana'}</p><b>—</b><p class="aviso">${EN()?`Only ${nf(S.n)} with price and area in this filter. The median appears from ${MIN} listings up.`:`Só ${nf(S.n)} com preço e área neste filtro. A mediana aparece a partir de ${MIN} anúncios.`}</p></div>`;
  $('#nums').innerHTML=`
    ${pouco?semMed:`<div class="num forte"><p>Mediana pedida por m²: o preço do meio</p><b>${rs(S.mediana)}</b><p>${S.q1!=null?`metade dos anúncios entre ${rs(S.q1)} e ${rs(S.q3)}`:'poucos anúncios para dar a faixa'}</p></div>`}
    <div class="num"><p>Anúncios de ${nomeT()}</p><b>${nf(L.length)}</b><p>${nf(S.n)} informam preço e área</p></div>
    ${P.n<MIN?'':`<div class="num"><p>Preço pedido mediano</p><b>${curto(P.mediana)}</b><p>valor total do anúncio</p></div>`}
    ${pouco||ou.n<MIN?'':`<div class="num"><p>Terra Ventos e os outros, por m²</p><b>${rs(tv.mediana)}</b><p>${tv.n?`em ${nf(tv.n)} anúncios nossos. Nos outros, ${rs(ou.mediana)} em ${nf(ou.n)}`:'sem anúncios nossos neste filtro'}</p></div>`}`;
  const txt=r=>`<b>${rs(r.mediana)}</b> · ${nf(r.n)} ${r.n===1?'anúncio':'anúncios'}`;
  const gv=grupo(D.L.filter(x=>passa(x,'v')),'v'),eb=D.p.em_breve||[],fora=gv.filter(r=>r.n<MIN&&!eb.includes(r.k)).sort((a,b)=>b.n-a.n);
  barras($('#gVila'),gv.filter(r=>r.n>=MIN).sort((a,b)=>b.mediana-a.mediana),{nome:'k',atual:F.v,texto:txt,aoClicar:r=>{F.v=F.v===r.k?'':r.k;pinta()}});
  $('#gVilaFora').innerHTML=fora.length?`<span data-pt>${EN()?`Left out, with fewer than ${MIN} listings with price and area: `:`Fora do gráfico, com menos de ${MIN} anúncios com preço e área: `}</span>`+fora.map(r=>`<span>${esc(r.k)}</span> (${r.n})`).join(', ')+'.':'';
  if(eb.length)$('#gVilaFora').insertAdjacentHTML('beforeend',` <span data-pt>${EN()?'Coming soon: ':'Em breve: '}</span>`+eb.map(v=>`<span>${esc(v)}</span>`).join(', ')+'.');
  const pf=new Map(grupo(D.L.filter(x=>passa(x,'f')),'f').filter(r=>r.n>=MIN).map(r=>[r.k,r]));
  if(pf.size)barras($('#gMar'),D.p.faixas.filter(f=>pf.has(f)).map(f=>pf.get(f)),{nome:'k',atual:F.f,texto:txt,aoClicar:r=>{F.f=F.f===r.k?'':r.k;pinta()}});
  else $('#gMar').innerHTML=`<p class="peq aviso" data-pt>${EN()?`No distance band has ${MIN} listings in this filter.`:`Nenhuma faixa de distância tem ${MIN} anúncios neste filtro.`}</p>`;
  contexto();
  dispersao(L.filter(x=>x.m>0&&x.a>0));
  nossos(L.filter(x=>x.tv));
  confere()}

/* turismo, acessos e investimentos: números públicos com fonte e data (dados/contexto.json); com vila escolhida, o grupo dela vem primeiro */
let CTX=null;fetch('/app/dados/contexto.json').then(r=>r.ok?r.json():null).then(j=>{CTX=j;contexto()}).catch(()=>{});
function contexto(){const el=$('#ctxCorpo');if(!el||!CTX)return;const en=EN(),T=o=>esc(en?o.en:o.pt);
  const fonte=i=>i.u?`<a href="${esc(i.u)}" target="_blank" rel="noopener nofollow">${esc(i.f)}, ${esc(i.d)}</a>`:`<em class="ctx-f">${esc(en&&i.fEn?i.fEn:i.f)}, ${esc(i.d)}</em>`;   /* sem link: consulta local, não é dado público nem de anúncio */
  const item=i=>`<div class="ctx-i${i.local?' local':''}"><b>${esc(en&&i.nEn?i.nEn:i.n)}</b><span>${T(i)}</span>${fonte(i)}</div>`;
  const bloco=g=>`<div class="ctx-g"><h3>${T(g)}</h3><div class="ctx-l">${g.itens.map(item).join('')}</div></div>`;
  const G=CTX.grupos,daVila=F.v?G.filter(g=>g.vilas&&g.vilas.includes(F.v)):[],resto=G.filter(g=>!daVila.includes(g));
  const sem=F.v&&!daVila.length?`<p class="peq aviso">${en?'We have not yet found reliable public data on tourism or investment for ':'Ainda não achamos dado público confiável de turismo ou investimento para '}${esc(F.v)}.</p>`:'';
  el.innerHTML=sem+daVila.map(bloco).join('')+resto.map(bloco).join('')+`<p class="peq" style="margin-top:14px">${T(CTX.vendas)}</p>`}

/* tamanho × R$/m², escalas logarítmicas; o toque mostra o ponto mais próximo */
function dispersao(P){const el=$('#gDisp');
  if((D.p.em_breve||[]).includes(F.v)){el.innerHTML=`<p class="peq aviso" data-pt>${EN()?`Coming soon for ${esc(F.v)}.`:`Em breve para ${esc(F.v)}.`}</p>`;return}
  if(P.length<3){el.innerHTML='<p class="peq">Poucos anúncios com preço e área para desenhar.</p>';return}
  const W=Math.max(300,el.clientWidth||700),H=Math.round(Math.max(250,Math.min(400,W*.56))),mg={t:10,r:16,b:28,l:66};
  const lim=f=>{let a=Math.min(...P.map(f)),b=Math.max(...P.map(f));if(a===b){a/=2;b*=2}return [Math.pow(10,Math.floor(Math.log10(a))),Math.pow(10,Math.ceil(Math.log10(b)))]};
  const dx=lim(p=>p.a),dy=lim(p=>p.m),lg=Math.log10;
  const X=v=>mg.l+(lg(v)-lg(dx[0]))/(lg(dx[1])-lg(dx[0]))*(W-mg.l-mg.r),Y=v=>H-mg.b-(lg(v)-lg(dy[0]))/(lg(dy[1])-lg(dy[0]))*(H-mg.t-mg.b);
  const pot=d=>{const o=[];for(let e=Math.round(lg(d[0]));e<=Math.round(lg(d[1]));e++)o.push(Math.pow(10,e));return o};
  let tx=pot(dx);if(W<460&&tx.length>4)tx=tx.filter((_,i)=>i%2===0);
  const O=[...P].sort((a,b)=>a.tv-b.tv);
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Dispersão de ${P.length} anúncios: tamanho na horizontal e preço pedido por metro quadrado na vertical">
    ${pot(dy).map(v=>`<line x1="${mg.l}" x2="${W-mg.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e7dfd0"/><text x="${mg.l-8}" y="${Y(v)+4}" text-anchor="end">${curto(v)}</text>`).join('')}
    ${tx.map((v,i)=>`<text x="${X(v)}" y="${H-7}" text-anchor="${i===0?'start':i===tx.length-1?'end':'middle'}">${tam(v)}</text>`).join('')}
    ${O.map((p,i)=>`<circle data-i="${i}" cx="${X(p.a).toFixed(1)}" cy="${Y(p.m).toFixed(1)}" r="${p.tv?5.5:3.5}" fill="${p.tv?'#c4803d':'#15242f'}" fill-opacity="${p.tv?.95:.42}" ${p.tv?'stroke="#fff"':''}/>`).join('')}
  </svg><div class="dica-g" hidden></div>`;
  const svg=$('svg',el),dica=$('.dica-g',el);
  let atual=null,antes=null,toque=false;   // o ponto mostrado na dica; só anúncio da Terra Ventos abre ao clicar (os outros aparecem só como números). No toque, o primeiro mostra os números e o segundo abre
  const mostra=ev=>{const c=el.getBoundingClientRect(),k=W/svg.getBoundingClientRect().width,px=(ev.clientX-c.left)*k,py=(ev.clientY-c.top)*k;
    let m=null,dm=30;O.forEach(p=>{const d=Math.hypot(X(p.a)-px,Y(p.m)-py);if(d<dm){dm=d;m=p}});
    atual=m;svg.style.cursor=m&&m.tv&&m.u?'pointer':'';
    if(!m){dica.hidden=true;return}
    dica.innerHTML=`<b>${esc(m.tv?m.n:(m.t==='casa'?'Casa':'Terreno')+' em '+m.v)}</b>${esc(curto(m.p))} · ${esc(tam(m.a))} · ${esc(rs(m.m))}/m²${m.tv?'<br>Anúncio da Terra Ventos'+(m.u?(ev.pointerType==='touch'?' · toque de novo para abrir':' · clique para abrir'):''):''}`;dica.hidden=false;
    const cx=X(m.a)/k,cy=Y(m.m)/k;dica.style.left=Math.max(0,Math.min(c.width-dica.offsetWidth,cx-dica.offsetWidth/2))+'px';dica.style.top=(cy-dica.offsetHeight-12<0?cy+14:cy-dica.offsetHeight-12)+'px'};
  svg.onpointermove=mostra;svg.onpointerdown=ev=>{antes=atual;toque=ev.pointerType==='touch';mostra(ev)};svg.onpointerleave=ev=>{if(ev.pointerType!=='touch'){dica.hidden=true;atual=null}};
  svg.onclick=()=>{if(toque&&antes!==atual)return;if(atual&&atual.tv&&/^https:\/\/www\.terraventos\.com\//.test(atual.u||''))window.open(atual.u,'_blank','noopener')}}

/* nossos anúncios do filtro, com a comparação com a mediana da vila e o atalho para simular */
function nossos(L){const el=$('#tNossos');
  if(!L.length){el.innerHTML='<p class="peq">Nenhum anúncio da Terra Ventos neste filtro. Tire um filtro para ver mais.</p>';return}
  const linhas=L.map(x=>{const r=x.m!=null?referencia(D,x.t,x.v,x.a):null,dif=r&&r.mediana?x.m/r.mediana-1:null;return {...x,r,dif}}).sort((a,b)=>(a.dif??9)-(b.dif??9));
  el.innerHTML=`<div class="rolar"><table class="tabela"><thead><tr><th>Anúncio</th><th>Vila</th><th class="d">Preço</th><th class="d">Área</th><th class="d">R$/m²</th><th>Frente ao mercado</th><th></th></tr></thead><tbody>${linhas.map(x=>`<tr>
    <td><a href="${esc(x.u)}" target="_blank" rel="noopener">${esc(x.n)}</a></td><td>${esc(x.v)}</td><td class="d">${curto(x.p)}</td><td class="d">${tam(x.a)}</td><td class="d">${x.m!=null?rs(x.m):'—'}</td>
    <td>${x.dif==null?'—':`<span class="${x.dif<=-.1?'bom':x.dif>=.25?'meio':''}">${x.dif<0?nf(-x.dif*100)+'% abaixo':x.dif>0?nf(x.dif*100)+'% acima':'na mediana'}</span> <span class="peq" style="display:inline">(${esc(x.r.onde)}${x.r.porte?', '+esc(x.r.porte):''}, ${nf(x.r.n)} anúncios)</span>`}</td>
    <td><a href="/app/simulador/?c=${x.t==='casa'?'airbnb':'terreno'}&v=${encodeURIComponent(x.v)}&p=${x.p}&a=${x.a??''}">Simular</a></td></tr>`).join('')}</tbody></table></div>`}

/* conferir um preço: onde ele fica entre os anúncios parecidos */
function confere(){const p=num($('#cPreco').value),a=num($('#cArea').value),el=$('#cRes');
  if(!p||!a){el.innerHTML=`<p class="peq">Digite o preço e ${F.t==='casa'?'a área construída':'a área do terreno'} para comparar com os anúncios de ${nomeT()}${F.v?' em '+esc(F.v):''}.</p>`;return}
  const b=F.t==='terreno'&&!F.a?porte(a):-1;   // sem filtro de tamanho, o terreno é comparado só com os do mesmo porte
  const m2=p/a,am=D.L.filter(x=>passa(x)&&x.m!=null&&(b<0||porte(x.a)===b)).map(x=>x.m),S=estat(am);
  if((D.p.em_breve||[]).includes(F.v)){el.innerHTML=`<p class="veredito" data-pt>${EN()?`Comparison for ${esc(F.v)}: coming soon. We are collecting real values with residents and local brokers.`:`Comparação para ${esc(F.v)}: em breve. Estamos reunindo valores reais com moradores e corretores locais.`}</p>`;return}
  if(S.n<MIN){el.innerHTML=`<p class="veredito">Dá <b>${rs(m2)} por m²</b>. Há só ${nf(S.n)} ${S.n===1?'anúncio parecido':'anúncios parecidos'} neste filtro, pouco para comparar. Tire um filtro (vila, distância ou tamanho).</p>`;return}
  const abaixo=am.filter(v=>v<m2).length/am.length,dif=m2/S.mediana-1;
  const fala=dif<=-.15?['bom','abaixo do mercado']:dif>=.25?['meio','acima do mercado']:['','dentro da faixa do mercado'];
  el.innerHTML=`<p class="veredito">Dá <b>${rs(m2)} por m²</b>, <b class="${fala[0]}">${fala[1]}</b>: ${dif<0?nf(-dif*100)+'% abaixo':nf(dif*100)+'% acima'} da mediana de ${rs(S.mediana)} e mais caro que ${nf(abaixo*100)}% dos ${nf(S.n)} anúncios de ${nomeT()}${b>=0?' '+PORTES[b][2]:''}${F.v?' em '+esc(F.v):' da região'}${F.f?', '+esc(F.f):''}. É preço de anúncio: a venda costuma fechar abaixo.${b>=0?' <span class="peq">A comparação usa só terrenos do mesmo porte, por isso a mediana aqui pode ser diferente da do quadro acima.</span>':''}</p>
  <div class="bts-l"><button type="button" class="bt" id="cEnvia">Enviar no WhatsApp</button><a class="bt sec" href="/app/simulador/?c=${F.t==='casa'?'airbnb':'terreno'}&v=${encodeURIComponent(F.v)}&p=${Math.round(p)}&a=${Math.round(a)}">Simular o retorno</a><a class="bt sec" href="/app">Conferir a documentação no Raio-X</a></div>`;
  $('#cEnvia').onclick=()=>{const tx=`Preço no litoral do Ceará: ${el.querySelector('.veredito').textContent.replace(/\s+/g,' ').replace(/ A comparação usa só.*$/,'').trim()} Fonte: anúncios coletados pela Terra Ventos, https://www.terraventos.com/app/precos/`;
    if(navigator.share&&matchMedia('(hover:none)').matches)navigator.share({text:tx}).catch(()=>{});else open('https://wa.me/?text='+encodeURIComponent(tx),'_blank','noopener')}}

document.addEventListener('change',e=>{const t=e.target;
  if(t.name==='tipo'){F.t=t.value;F.a='';pinta()}else if(t.id==='fVila'){F.v=t.value;pinta()}else if(t.id==='fFaixa'){F.f=t.value;pinta()}else if(t.id==='fArea'){F.a=t.value;pinta()}});
$('#fLimpa').onclick=()=>{F.v=F.f=F.a='';pinta()};
$('#cForm').oninput=confere;$('#cForm').onsubmit=e=>{e.preventDefault();confere()};
$('#pExtra').innerHTML=`<p>${D.p.reducoes.n?`<b>${nf(D.p.reducoes.n)}</b> anúncios de portal mostram o preço anterior: a redução mediana foi de <b>${nf(D.p.reducoes.mediana)}%</b> e a maior, de <b>${nf(D.p.reducoes.maior)}%</b>.`:''} ${D.p.dolar.n?`Em portais internacionais de alto padrão há <b>${nf(D.p.dolar.n)}</b> imóveis da região anunciados em dólar, com mediana de <b>${curto(D.p.dolar.mediana,'US$ ')}</b> e o mais caro a <b>${curto(D.p.dolar.maior,'US$ ')}</b>; eles ficam fora das medianas em reais.`:''}</p>`;
if(q.get('p'))$('#cPreco').value=q.get('p');if(q.get('a'))$('#cArea').value=q.get('a');
let lw=0;addEventListener('resize',()=>{if(Math.abs(innerWidth-lw)>40){lw=innerWidth;pinta()}});
pinta();
})();
