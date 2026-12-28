/* Home do Raio-X: mapa com três grupos (à venda, em análise, informativo), busca, filtros e fontes.
   Depende do app.js (window.__raiox) e do porta.js (window.Porta). Dados em dados/venda.json, privado.bin, atencao.json, sigef.json e fontes.json. */
(async function(){
'use strict';
const R=window.__raiox,{map,roda,nf,esc,PRAIAS}=R,$=s=>document.querySelector(s);
const priv=await window.Porta;
const pega=n=>fetch(`/app/dados/${n}.json`).then(r=>r.json());
const [venda,atencao,sigef,fontes]=await Promise.all([pega('venda'),pega('atencao'),pega('sigef'),pega('fontes')]);

/* ---------- itens ---------- */
const meio=a=>[a.reduce((s,p)=>s+p[1],0)/a.length,a.reduce((s,p)=>s+p[0],0)/a.length];
const IT=[
  ...venda.itens.map(x=>({...x,g:'v'})),
  ...priv.ocultos.map(x=>({...x,g:'v',oculto:true})),
  ...priv.terrenos.map(x=>{const c=x.anel?meio(x.anel):[x.lat,x.lon];const tp=x.tipo||'terreno';return {...x,g:'a',tipo:tp,lat:c[0],lon:c[1],pm2:x.pm2||(tp==='terreno'&&x.preco&&x.area&&x.precoTipo!=='pago'?Math.round(x.preco/x.area):undefined)}})];
const DOC={mat:['Matrícula','ok'],tit:['Título do Idace','ok'],esc:['Escritura pendente','amb'],pos:['Posse','amb'],ni:['Não informada','na']};
const GRU={v:'À venda',a:'Em análise'};
const grana=v=>v>=1e6?'R$ '+nf(v/1e6,v%1e6?(v%1e5?2:1):0).replace(/,?0+$/,'')+' mi':v>=1e3?'R$ '+nf(Math.round(v/1e3))+' mil':'R$ '+nf(v);
const tam=a=>a>=1e4?nf(a/1e4,a>=1e5?1:2)+' ha':nf(a)+' m²';
/* valor anunciado de um anúncio público cujo pino exato cai dentro do contorno analisado (o app.js chama ao rodar um terreno vindo de link ou arquivo).
   Anúncio oculto, terreno em análise e pino aproximado ficam de fora: o preço só aparece quando é público e é mesmo deste terreno. */
window.AnunDe=anel=>{const den=(x,y)=>{let c=false;for(let i=0,j=anel.length-1;i<anel.length;j=i++){const a=anel[i],b=anel[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c},
  x=IT.find(x=>x.g==='v'&&!x.oculto&&!x.aprox&&valor(x)&&den(x.lon,x.lat));return x?{v:valor(x),u:x.url}:null};
const valor=x=>x.preco?(x.precoRot?x.precoRot+' ':'')+grana(x.preco)+(x.precoTipo==='pago'?' (pago)':''):x.precoTxt?x.precoTxt.charAt(0)+x.precoTxt.slice(1).toLowerCase():'';
const semAc=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

/* ---------- Top picks: os anúncios públicos mais bem colocados ----------
   Nota de 0 a 100 por documentação, preço por m² frente à mediana da vila (dados/precos.json), distância do mar e, nas casas,
   aluguel bruto estimado (dados/temporada.json, ocupação de 45%, quartos lidos do nome do anúncio). Terreno: 40, 35 e 25 pontos.
   Casa: 35 de documentação, 25 de distância e 40 de aluguel (o site não traz a área construída, então casa não entra na comparação por m²). Lançamento: 60 e 40.
   Entram os 8 de maior nota, a partir de 45 pontos. Oculto e em análise ficam de fora. Se os dados de mercado não carregarem, o botão não aparece. */
const TOP={n:8,piso:45,ocup:.45};
const NOME_TOP=({pt:'Melhores escolhas',en:'Top picks',es:'Mejores opciones',fr:'Meilleurs choix',it:'Scelte migliori'})[(window.Idi&&window.Idi.lang)||'pt']||'Melhores escolhas';
async function pontua(){
  const [P,Tp]=await Promise.all([pega('precos'),pega('temporada')]);
  const porte=a=>a>0?(a<1000?0:a<5000?1:2):-1;   // o preço por m² cai com o tamanho: terreno só se compara com terreno do mesmo porte
  const linhas=P.mercado.map(m=>({t:m[0]?'casa':'terreno',v:P.vilas[m[1]],m:m[4],b:porte(m[3])})).concat(P.tv.map(x=>({t:x.t,v:x.v,m:x.m,b:porte(x.a)})));
  const med=(tp,v,b)=>{const de=w=>linhas.filter(x=>x.t===tp&&x.m!=null&&x.b===b&&(!w||x.v===w)).map(x=>x.m).sort((a,b)=>a-b),q=a=>a.length?a[Math.floor((a.length-1)/2)]:null;
    const a=v?de(v):[];if(a.length>=5)return {m:q(a),onde:v};const r=de('');return r.length>=5?{m:q(r),onde:'região'}:{m:null,onde:''}};
  const dist=new Map(P.tv.filter(x=>x.d!=null).map(x=>[x.u,x.d])),lim=v=>Math.max(0,Math.min(1,v));
  for(const x of IT){if(x.g!=='v'||x.oculto||!x.preco)continue;
    const casa=x.tipo==='casa'||(x.tipo==='lancamento'&&/casa|villa|bangal/i.test(x.nome)),vila=P.vilas.includes(x.praia)?x.praia:P.vilas.find(v=>v.startsWith(x.praia+' '))||'';
    const lote=x.tipo==='terreno',pm2=lote?x.pm2||(x.area?x.preco/x.area:null):null,r=med('terreno',vila,porte(x.area)),rel=pm2&&r.m?pm2/r.m:null,d=dist.get(x.url);   // só terreno tem R$/m² confiável no site
    const doc={mat:1,tit:.85,esc:.4,pos:.35}[x.doc]||0,preco=rel==null?.4:lim((1.4-rel)/.7),local=d==null?.4:d<=100?1:d<=500?.75:d<=1000?.5:d<=3000?.25:0;
    let nota,rende=null;
    if(casa){const sq=/(\d+)\s*(su[ií]tes?|quartos?)/i.exec(x.nome),cl=sq?String(Math.min(4,Math.max(1,+sq[1]))):'3',tv=Tp.vilas.find(v=>v.v===vila),pv=tv&&tv.por[cl],dia=(pv&&pv.n>=8?pv:Tp.todos[cl]||{}).diaria;   // quartos pelo nome do anúncio; sem isso, 3
      rende=dia?dia*365*TOP.ocup/x.preco:null;nota=35*doc+25*local+40*(rende==null?.3:lim(rende/.25))}
    else if(lote)nota=40*doc+35*preco+25*local;else nota=60*doc+40*local;   // lançamento: sem preço por m² comparável
    const mot=[];if(x.doc==='mat')mot.push('Com matrícula');else if(x.doc==='tit')mot.push('Título do Idace');
    if(rel!=null&&rel<=.92)mot.push(`${Math.round((1-rel)*100)}% abaixo da mediana de terrenos do mesmo porte ${r.onde==='região'?'na região':'em '+r.onde}`);
    if(d!=null&&d<=100)mot.push('Frente mar');else if(d!=null&&d<=500)mot.push(`A ${Math.round(d/10)*10} m do mar`);
    if(rende!=null&&rende>=.12)mot.push('Diária da vila alta para o preço pedido');
    x.pts=Math.round(nota);x.mot=mot}   // pts, não nota: x.nota é a observação do anúncio e aparece no cartão
  const bons=IT.filter(x=>x.pts>=TOP.piso).sort((a,b)=>b.pts-a.pts).slice(0,TOP.n);bons.forEach(x=>x.top=true);return bons.length}

/* ---------- pinos e cartão ao passar o cursor ---------- */
const cartao=x=>`<div class="ct">${x.img?`<img src="${esc(x.img)}" alt="" loading="lazy">`:''}<p class="ct-g ct-${x.g}">${GRU[x.g]}${x.oculto?', oculto no site':''}</p><b>${esc(x.nome)}</b>
  <dl>${x.praia?`<div><dt>Local</dt><dd>${esc(x.praia)}${x.mun?', '+esc(x.mun):''}</dd></div>`:''}${x.area?`<div><dt>Tamanho</dt><dd>${tam(x.area)}</dd></div>`:''}${valor(x)?`<div><dt>Valor</dt><dd>${esc(valor(x))}</dd></div>`:''}${x.pm2?`<div><dt>Por m²</dt><dd>R$ ${nf(x.pm2)}</dd></div>`:''}<div><dt>Documentação</dt><dd class="s-${DOC[x.doc][1]}">${DOC[x.doc][0]}</dd></div></dl>
  ${x.aprox?'<p class="ct-a">Posição aproximada</p>':''}</div>`;
const toque=matchMedia('(hover:none)').matches;
const grupo={v:L.layerGroup().addTo(map),a:L.layerGroup().addTo(map),i:L.layerGroup().addTo(map)};
for(const x of IT){
  x.mk=L.marker([x.lat,x.lon],{icon:L.divIcon({className:'',html:`<i class="pin pin-${x.g} d-${DOC[x.doc][1]}${x.aprox?' apx':''}"></i>`,iconSize:[22,22],iconAnchor:[11,11]}),title:x.nome,keyboard:false,riseOnHover:true});
  if(!toque)x.mk.bindTooltip(cartao(x),{direction:'top',offset:[0,-10],className:'cartao',opacity:1});
  x.mk.on('click',()=>escolhe(x,false));
  if(x.anel)x.pg=L.polygon(x.anel.map(p=>[p[1],p[0]]),{color:'#ffd58a',weight:2,fillColor:'#ffd58a',fillOpacity:.18,interactive:false});
}

/* ---------- informativo: áreas com disputa e imóveis com matrícula ---------- */
const INFA=p=>p,INFS=p=>({n:(p.m?'Matrícula '+p.m:'Imóvel certificado')+`, ${tam(p.a*1e4)}`,r:`É o contorno azul no mapa: um imóvel medido e certificado pelo Incra em ${p.d}. ${p.s==='REGISTRADA'?'Consta como registrado em cartório.':'Consta como titulado, ainda sem registro.'}`,d:['O número da matrícula é o que o dono informou ao Incra. Confirme sempre com a certidão atualizada no cartório de imóveis da comarca.','Quem vende um lote dentro desta área precisa mostrar o desmembramento ou a cadeia de cessões.'],f:[['Ver a parcela no SIGEF','https://sigef.incra.gov.br/geo/parcela/detalhe/'+encodeURIComponent(p.c)+'/']],lim:'Fonte: Incra, SIGEF.'});
const cA=L.geoJSON(atencao,{style:{color:'#ff9a3c',weight:2,dashArray:'7 6',fillColor:'#ff9a3c',fillOpacity:.07}}).addTo(grupo.i);
const comMat=sigef.features.filter(f=>f.properties.m);
const cS=L.geoJSON(sigef,{style:{color:'#6fc7ea',weight:1.5,fillColor:'#6fc7ea',fillOpacity:.06}}).addTo(grupo.i);
if(!toque){cA.eachLayer(l=>l.bindTooltip(`<div class="ct"><p class="ct-g ct-i">Informativo: disputa de terra</p><b>${esc(l.feature.properties.n)}</b><p>Clique para ver o que há neste ponto.</p></div>`,{sticky:true,className:'cartao',opacity:1}));
  cS.eachLayer(l=>{const p=l.feature.properties;l.bindTooltip(`<div class="ct"><p class="ct-g ct-i">Informativo: imóvel certificado no Incra</p><b>${p.m?'Matrícula '+esc(p.m):'Sem matrícula informada'}</b><p>${tam(p.a*1e4)}. Clique para ver o que há neste ponto.</p></div>`,{sticky:true,className:'cartao',opacity:1})})}
function info(p,volta){mostraSel(`<p class="sel-g ct-i">Informativo</p><h3>${esc(p.n)}</h3><p>${esc(p.r)}</p>${p.d.map(x=>`<p>${esc(x)}</p>`).join('')}<p class="sel-f">${p.f.map(f=>`<a target="_blank" rel="noopener" href="${esc(f[1])}">${esc(f[0])}</a>`).join(' · ')}</p><p class="fonte">${esc(p.lim)}</p>${volta?'<div class="acoes"><button id="selVolta">Voltar ao ponto</button></div>':''}`);volta&&($('#selVolta').onclick=volta)}

/* ---------- filtros e lista ---------- */
const F={g:{v:true,a:true,i:true},q:''};
const praias=[...new Set(IT.map(x=>x.praia).filter(Boolean))].sort((a,b)=>IT.filter(x=>x.praia===b).length-IT.filter(x=>x.praia===a).length);
$('#fPraia').insertAdjacentHTML('beforeend',praias.map(p=>`<option>${esc(p)}</option>`).join(''));
if(priv.conta)$('#tipos button[data-g=a]').style.display='none';   // conta de convidado não vê o grupo interno
else if(priv.pendente){const b=$('#tipos button[data-g=a]');b.querySelector('span').textContent=priv.falha?'lista interna fora do ar agora':'lista interna ainda não publicada';b.disabled=true}
$('#nV').textContent=IT.filter(x=>x.g==='v').length;$('#nA').textContent=IT.filter(x=>x.g==='a').length;$('#nI').textContent=atencao.features.length+comMat.length;
function passa(x){if(F.top&&!x.top)return false;if(!F.g[x.g])return false;const pr=$('#fPraia').value,tp=$('#fTipo').value,dc=$('#fDoc').value,pm=+$('#fPreco').value,am=+$('#fArea').value;
  if(pr&&x.praia!==pr)return false;if(tp&&x.tipo!==tp)return false;
  if(dc&&!(dc==='pos'?/pos|esc/.test(x.doc):x.doc===dc))return false;
  if(pm&&!(x.preco&&x.preco<=pm))return false;if(am&&!(x.area&&x.area>=am))return false;
  if(F.q&&!semAc([x.nome,x.praia,x.loc,x.mun,x.nota,x.docTxt,DOC[x.doc][0],GRU[x.g]].join(' ')).includes(F.q))return false;
  return true}
let visiveis=[];
function pinta(){
  visiveis=IT.filter(passa);const ord=$('#fOrd').value,inf=v=>v??Infinity;
  visiveis.sort(F.top?(a,b)=>b.pts-a.pts:ord==='pm2'?(a,b)=>inf(a.pm2)-inf(b.pm2):ord==='preco'?(a,b)=>inf(a.preco)-inf(b.preco):ord==='area'?(a,b)=>(b.area||0)-(a.area||0):(a,b)=>(a.g===b.g?0:a.g==='v'?-1:1)||praias.indexOf(a.praia)-praias.indexOf(b.praia)||inf(a.preco)-inf(b.preco));
  for(const x of IT){const on=visiveis.includes(x);on?x.mk.addTo(grupo[x.g]):grupo[x.g].removeLayer(x.mk);if(x.pg)on?x.pg.addTo(grupo[x.g]):grupo[x.g].removeLayer(x.pg)}
  F.g.i?grupo.i.addTo(map):map.removeLayer(grupo.i);
  const nv=visiveis.filter(x=>x.g==='v').length,na=visiveis.length-nv,filtrado=visiveis.length<IT.length;
  const nf_=[...document.querySelectorAll('#filtros select')].filter(x=>x.value).length;$('#nFiltros').textContent=nf_?`(${nf_} ${nf_>1?'ativos':'ativo'})`:'';
  $('#conta').textContent=F.top&&visiveis.length?`${NOME_TOP}: ${visiveis.length} ${visiveis.length>1?'imóveis':'imóvel'} do nosso portfólio, do mais bem colocado para baixo.`:visiveis.length?`${filtrado?'Filtro: ':''}${nv} à venda e ${na} em análise.${F.g.i?` No mapa, ${atencao.features.length} áreas com disputa de terra e ${comMat.length} imóveis com matrícula certificada.`:''}`:'Nada com esses filtros. Limpe um deles para ver mais.';
  let cab='';
  $('#lista').innerHTML=visiveis.map(x=>{const h=ord||F.top?'':GRU[x.g]+(x.praia?' · '+x.praia:''),sep=h&&h!==cab?`<li class="cab cab-${x.g}">${esc(cab=h)}</li>`:'';
    return `${sep}<li><button data-id="${esc(x.id)}"><i class="pin pin-${x.g} d-${DOC[x.doc][1]}"></i><span class="nm">${esc(x.nome)}</span><span class="pr">${[ord?GRU[x.g]+', '+(x.praia||''):'',x.area?tam(x.area):'',valor(x),x.pm2?'R$ '+nf(x.pm2)+'/m²':''].filter(Boolean).map(esc).join(' · ')}</span><span class="dc s-${DOC[x.doc][1]}">${DOC[x.doc][0]}</span>${F.top&&x.mot&&x.mot.length?`<span class="tp">${x.mot.map(esc).join(' · ')}</span>`:''}</button></li>`}).join('');
}
$('#tipos').onclick=e=>{const b=e.target.closest('button');if(!b)return;const g=b.dataset.g;F.g[g]=!F.g[g];b.setAttribute('aria-pressed',F.g[g]);pinta()};
$('#filtros').onchange=pinta;
/* Top picks: liga pelo botão do painel, pelo botão sobre o mapa ou pelo endereço /app#top */
function topPicks(on){F.top=on;F.g.v=true;F.g.a=F.g.i=!on;
  for(const b of document.querySelectorAll('#tipos button'))b.setAttribute('aria-pressed',F.g[b.dataset.g]);
  for(const b of document.querySelectorAll('#btTop,#btTopMapa'))b.setAttribute('aria-pressed',on);
  $('#topNota').hidden=!on;pinta();
  if(on){$('#tBuscar').open=true;if(visiveis.length)map.fitBounds(L.latLngBounds(visiveis.map(x=>[x.lat,x.lon])).pad(.25),{maxZoom:14});
    if(!matchMedia('(min-width:960px)').matches)$('#btTop').scrollIntoView({block:'start',behavior:'smooth'})}}
/* Vitrine do início: os Top picks em cartões com foto, para a pessoa ir direto ao imóvel */
function vitrine(){const c=$('#topCar'),bons=IT.filter(x=>x.top).sort((a,b)=>b.pts-a.pts);if(!c||!bons.length)return;
  c.innerHTML=bons.map((x,i)=>`<button type="button" data-id="${esc(x.id)}">${x.img?`<img src="${esc(x.img)}" alt=""${i>1?' loading="lazy"':''}>`:'<i class="sem-foto"></i>'}<em class="s-${DOC[x.doc][1]}">${DOC[x.doc][0]}</em><b>${esc(x.nome)}</b><span>${esc([x.praia,valor(x)].filter(Boolean).join(', '))}</span>${x.mot&&x.mot.length?`<span>${esc(x.mot[0])}</span>`:''}</button>`).join('');
  c.hidden=false;c.onclick=e=>{const b=e.target.closest('button');if(b)escolhe(IT.find(x=>x.id===b.dataset.id),true)};
  const n=$('#btTop span');if(n)n.textContent=`ver os ${bons.length} no mapa e na lista`}
pontua().then(n=>{if(!n)return;for(const b of document.querySelectorAll('#btTop,#btTopMapa')){b.hidden=false;b.onclick=()=>topPicks(!F.top)}
  /* nome no idioma da pessoa e dica ao passar o mouse ou focar o botão do mapa */
  $('#btTopMapa').textContent=NOME_TOP;const tb=$('#btTop b');if(tb)tb.textContent=NOME_TOP;
  const dc=$('#topDica'),bm=$('#btTopMapa');if(dc){const liga=v=>{dc.hidden=!v};bm.addEventListener('mouseenter',()=>liga(true));bm.addEventListener('mouseleave',()=>liga(false));bm.addEventListener('focus',()=>liga(true));bm.addEventListener('blur',()=>liga(false));bm.addEventListener('click',()=>liga(false))}
  vitrine();
  if(location.hash==='#top')topPicks(true)}).catch(()=>{});
$('#fLimpa').onclick=()=>{for(const s of document.querySelectorAll('#filtros select'))s.value='';F.q='';$('#q').value='';pinta()};
$('#lista').onclick=e=>{const b=e.target.closest('button');if(b)escolhe(IT.find(x=>x.id===b.dataset.id),true)};
$('#lista').onmouseover=e=>{const b=e.target.closest('button'),x=b&&IT.find(y=>y.id===b.dataset.id);if(x&&map.getBounds().contains(x.mk.getLatLng()))x.mk.openTooltip()};
$('#lista').onmouseout=e=>{const b=e.target.closest('button'),x=b&&IT.find(y=>y.id===b.dataset.id);x&&x.mk.closeTooltip()};

/* ---------- item escolhido ---------- */
const quadrado=(lat,lon,m=30)=>{const d=m/2/111320,dx=d/Math.cos(lat*Math.PI/180);return [[lon-dx,lat-d],[lon+dx,lat-d],[lon+dx,lat+d],[lon-dx,lat+d]]};
const largo=()=>innerWidth>=960;
function fechaSel(){$('#sel').hidden=true;alvo&&map.removeLayer(alvo)}
function mostraSel(h){const s=$('#sel');s.innerHTML=`<button class="sel-x" aria-label="Fechar">Fechar</button>${h}`;s.hidden=false;s.scrollTop=0;s.querySelector('.sel-x').onclick=fechaSel;if(largo()&&!document.body.classList.contains('cheia'))s.scrollIntoView({block:'nearest',behavior:'smooth'})}
function escolhe(x,voa){
  if(voa)map.flyTo([x.lat,x.lon],Math.max(map.getZoom(),x.g==='a'&&x.anel?17:16),{duration:.8});
  mostraSel(`<p class="sel-g ct-${x.g}">${GRU[x.g]}${x.oculto?', oculto no site':''}${x.orig?', enviado por '+esc(x.orig):''}</p><h3>${esc(x.nome)}</h3>
   <div class="acoes"><button class="pri" id="selRx">${x.anel?'Rodar o Raio-X no contorno':'Rodar o Raio-X neste ponto'}</button>${x.url?`<a target="_blank" rel="noopener" href="${esc(x.url)}">Ver o anúncio</a>`:''}<a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${x.lat.toFixed(6)},${x.lon.toFixed(6)}">Google Maps</a></div>
   <dl class="fatos">${[['Local',[x.praia,x.mun].filter(Boolean).join(', ')||x.loc],['Tamanho',x.area&&tam(x.area)],['Valor',valor(x)],['Por m²',x.pm2&&'R$ '+nf(x.pm2)],['Documentação',DOC[x.doc][0]],['Visto em',x.data]].filter(f=>f[1]).map(f=>`<div><dt>${f[0]}</dt><dd>${esc(f[1])}</dd></div>`).join('')}</dl>
   ${x.docTxt?`<p>${esc(x.docTxt)}</p>`:''}${x.nota?`<p>${esc(x.nota)}</p>`:''}${x.aprox?'<p class="s-amb"><strong>Posição aproximada.</strong> O pino marca a localidade, não o terreno. Peça o KMZ antes de confiar no resultado.</p>':''}
`);
  $('#selRx').onclick=()=>{fechaSel();roda({nome:x.nome,anel:x.anel||quadrado(x.lat,x.lon),aprox:!x.anel,ponto:!x.anel,anun:x.g==='v'&&!x.oculto&&valor(x)?{v:valor(x),u:x.url}:null},true)};
}

/* ---------- busca: itens, praias, coordenada, link do Google Maps e endereço ---------- */
function coord(t){try{t=decodeURIComponent(t)}catch(e){}
  let m=t.match(/!3d(-?\d{1,2}\.\d{3,})!4d(-?\d{1,3}\.\d{3,})/)||t.match(/[?&](?:q|query|ll|center|destination)=(?:loc:)?(-?\d{1,2}\.\d{3,}),\s*\+?(-?\d{1,3}\.\d{3,})/)||t.match(/\/(?:search|place|dir)\/(-?\d{1,2}\.\d{3,}),\s*\+?(-?\d{1,3}\.\d{3,})/)||t.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/)||t.match(/^\s*(-?\d{1,2}[.,]\d{3,})\s*[,; ]\s*(-?\d{1,3}[.,]\d{3,})\s*$/);
  if(m)return [+m[1].replace(',','.'),+m[2].replace(',','.')];
  m=[...t.matchAll(/(\d{1,3})\s*°\s*(\d{1,2})\s*['’′]\s*([\d.,]+)\s*["”″]?\s*([NSLEWO])/gi)];
  if(m.length===2){const v=m.map(g=>(+g[1]+g[2]/60+parseFloat(g[3].replace(',','.'))/3600)*(/[SWO]/i.test(g[4])?-1:1));return /[NS]/i.test(m[0][4])?v:[v[1],v[0]]}
  return null}
let alvo=null,vezAqui=0;
const dentroAnel=(p,a)=>{let d=false;for(let i=0,j=a.length-1;i<a.length;j=i++){const A=a[i],B=a[j];if((A[1]>p[1])!==(B[1]>p[1])&&p[0]<(B[0]-A[0])*(p[1]-A[1])/(B[1]-A[1])+A[0])d=!d}return d};
const dentro=(p,g)=>(g.type==='Polygon'?[g.coordinates]:g.coordinates).some(pol=>dentroAnel(p,pol[0])&&!pol.slice(1).some(h=>dentroAnel(p,h)));
const CLZ={p:['preservação','red'],r:['uso restrito','amb'],s:['uso sustentável','ok'],a:['água','inf']};
function marca(lat,lon){alvo&&map.removeLayer(alvo);alvo=L.marker([lat,lon],{interactive:false,icon:L.divIcon({className:'',html:'<i class="alvo"></i>',iconSize:[30,30],iconAnchor:[15,15]})}).addTo(map)}
/* toque no mapa: diz o que existe no ponto antes de qualquer outra coisa */
function aqui(lat,lon,nome){const id=++vezAqui,p=[lon,lat];marca(lat,lon);
  const A=atencao.features.filter(f=>dentro(p,f.geometry)).map(f=>f.properties),S=sigef.features.filter(f=>dentro(p,f.geometry)).sort((a,b)=>a.properties.a-b.properties.a).slice(0,2).map(f=>f.properties);
  const km=PRAIAS.map(b=>[b[0],Math.hypot((b[1]-lat)*111,(b[2]-lon)*111)]).sort((a,b)=>a[1]-b[1])[0],tit=nome||(km[1]<7?'Perto de '+km[0]:'Ponto no mapa');
  const eu=()=>aqui(lat,lon,nome);
  mostraSel(`<p class="sel-g">Você marcou este ponto</p><h3>${esc(tit)}</h3>
   <div class="acoes"><button class="pri" id="selRx">Rodar o Raio-X aqui</button></div>
   <p class="sub">O Raio-X confere marinha, embargos, vizinhos e as outras bases. Já dá para ver:</p>
   <ul class="aqui"><li id="aquiZ"><i class="bol"></i><div><b>Zoneamento</b><span>Procurando…</span></div></li>
   ${A.map((a,i)=>`<li><i class="pin pin-i"></i><div><b>Área com disputa de terra</b><span>${esc(a.n)}</span><button class="lig" data-inf="a${i}">O que isso significa</button></div></li>`).join('')}
   ${S.map((a,i)=>`<li><i class="bol azul"></i><div><b>Imóvel com matrícula certificada</b><span>${a.m?'Matrícula '+esc(a.m):'Sem número informado'}, ${tam(a.a*1e4)} (contorno azul)</span><button class="lig" data-inf="s${i}">O que isso significa</button></div></li>`).join('')}</ul>
   <p class="fonte">${lat.toFixed(6)}, ${lon.toFixed(6)} · <a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lon.toFixed(6)}">abrir no Google Maps</a></p>`);
  $('#selRx').onclick=()=>{fechaSel();roda({nome:nome||tit,anel:quadrado(lat,lon),aprox:true,ponto:true},true)};
  for(const b of document.querySelectorAll('#sel [data-inf]'))b.onclick=()=>{const k=b.dataset.inf;info(k[0]==='a'?INFA(A[k.slice(1)]):INFS(S[k.slice(1)]),eu)};
  R.zonasEm(quadrado(lat,lon,20)).then(z=>{const li=$('#aquiZ');if(id!==vezAqui||!li)return;const c=z.est&&CLZ[z.est.c],L=[];
    if(z.loc.length)L.push(`${esc(z.mun)}: ${z.loc.map(y=>esc(y.t?y.n+' ('+y.t+')':y.n)).join('; ')}`);
    if(z.est)L.push(`Estado: ${esc(z.est.n)}, ${c?c[0]:''}`);
    li.querySelector('i').className='bol '+(c?c[1]:'na');li.querySelector('b').textContent=z.mun?'Zoneamento em '+z.mun:'Zoneamento';
    li.querySelector('span').innerHTML=L.length?L.join('<br>'):z.mun?'Sem zona mapeada neste ponto.':'Fora da área coberta, de Bitupitá a Icaraizinho.'}).catch(()=>{const li=$('#aquiZ');li&&id===vezAqui&&(li.querySelector('span').textContent='Não consegui ler o zoneamento agora.')})}
function vai(lat,lon,z=16,nome){map.flyTo([lat,lon],Math.max(z,map.getZoom()),{duration:.8});aqui(lat,lon,nome)}
/* link do Google Maps, coordenada ou texto colado */
let avisoT;const aviso=(m,ms=4200)=>{const a=$('#aviso');a.textContent=m;a.hidden=false;clearTimeout(avisoT);avisoT=setTimeout(()=>a.hidden=true,ms)};
const curto=t=>/^(https?:\/\/)?(maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/|share\.google|maps\.google\.|(www\.)?google\.[a-z.]+\/maps)/i.test(t.trim());
async function abreLink(t){t=t.trim();const c=coord(t);if(c){aviso('Abrindo o ponto do link.');vai(c[0],c[1]);return true}
  if(!curto(t))return false;aviso('Abrindo o link do Google Maps…',15000);
  try{const r=await fetch('/api/raiox?a=mapa&u='+encodeURIComponent(t.match(/\S+/)[0]),{signal:AbortSignal.timeout(14000)}).then(r=>r.json());
    if(r.lat){aviso(r.nome?'Link aberto: '+r.nome:'Link aberto.');$('#q').value='';vai(r.lat,r.lon,16,r.nome||undefined);return true}
    aviso('Esse link não traz a coordenada. No Google Maps, segure o dedo no lugar para soltar um pino e copie o link do pino.',9000)}
  catch(e){aviso('O Google não respondeu. Cole a coordenada (ex.: -2.8196, -40.4061) ou toque no ponto no mapa.',9000)}
  return true}
async function colaLink(){let t='';try{t=await navigator.clipboard.readText()}catch(e){}
  if(t&&(coord(t)||curto(t))){$('#q').value=t.trim().slice(0,200);abreLink(t);return}
  $('#q').focus();$('#q').select();$('#erro').textContent=t?'O que está copiado não é um link do Google Maps nem uma coordenada. Copie o link no Maps e toque em Colar de novo.':'';if(!t)$('#q').placeholder='Segure aqui e escolha Colar'}
let sugs=[];
function sugere(){$('#erro').textContent='';const t=$('#q').value.trim(),q=semAc(t),S=$('#sug');F.q=coord(t)||curto(t)?'':q;pinta();sugs=[];
  if(!t){S.hidden=true;return}
  const c=coord(t);if(c)sugs.push({r:`Ir para ${c[0].toFixed(5)}, ${c[1].toFixed(5)}`,s:'Coordenada',f:()=>vai(c[0],c[1])});
  else if(curto(t))sugs.push({r:'Abrir este link do Google Maps',s:'Link',f:()=>abreLink(t)});
  else{for(const p of PRAIAS)if(semAc(p[0]).includes(q))sugs.push({r:p[0],s:'Praia',f:()=>map.flyTo([p[1],p[2]],p[3],{duration:.8})});
    for(const x of visiveis.slice(0,5))sugs.push({r:x.nome,s:GRU[x.g]+(x.praia?', '+x.praia:''),f:()=>escolhe(x,true)});
    if(t.length>3)sugs.push({r:`Procurar “${t}” como endereço`,s:'OpenStreetMap',f:()=>endereco(t)})}
  S.innerHTML=sugs.map((s,i)=>`<li><button type="button" data-i="${i}"><b>${esc(s.r)}</b><span>${esc(s.s)}</span></button></li>`).join('');S.hidden=!sugs.length}
async function endereco(t){const S=$('#sug');S.hidden=false;S.innerHTML='<li class="vz">Procurando…</li>';
  try{const r=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=br&viewbox=-41.6,-2.5,-38.5,-3.9&q='+encodeURIComponent(t),{signal:AbortSignal.timeout(12000)}).then(r=>r.json());
    if(!r.length){S.innerHTML='<li class="vz">Não achei esse lugar. Tente o nome da praia ou cole a coordenada.</li>';return}
    sugs=r.map(x=>({r:x.display_name.split(',').slice(0,3).join(','),s:'Endereço',f:()=>vai(+x.lat,+x.lon,15,x.display_name.split(',')[0])}));
    S.innerHTML=sugs.map((s,i)=>`<li><button type="button" data-i="${i}"><b>${esc(s.r)}</b><span>${esc(s.s)}</span></button></li>`).join('')}
  catch(e){S.innerHTML='<li class="vz">A busca de endereço não respondeu. Tente de novo ou cole a coordenada.</li>'}}
$('#q').oninput=sugere;$('#q').addEventListener('paste',()=>setTimeout(()=>{const t=$('#q').value;if(coord(t)||curto(t)){$('#sug').hidden=true;abreLink(t)}},0));$('#q').onfocus=()=>{if($('#q').value.trim())sugere()};
$('#busca').onsubmit=e=>{e.preventDefault();if(sugs[0]){const f=sugs[0].f;if(sugs[0].s!=='OpenStreetMap')$('#sug').hidden=true;f()}};
$('#sug').onclick=e=>{const b=e.target.closest('button');if(!b)return;const s=sugs[b.dataset.i];if(s.s!=='OpenStreetMap')$('#sug').hidden=true;s.f()};
document.addEventListener('click',e=>{if(!e.composedPath().includes($('#busca')))$('#sug').hidden=true});

/* ---------- toque no mapa ---------- */
map.on('click',e=>{if(!$('#desenhoBar').hidden||!$('#posBar').hidden)return;$('#painelCamadas').hidden||($('#btCamadas').click());aqui(e.latlng.lat,e.latlng.lng)});

/* ---------- atalhos, tarefas e barra do celular ---------- */
const noMapa=()=>{document.querySelector('.mapa').scrollIntoView({block:'start',behavior:'smooth'})};
const FAZ={link:colaLink,
  terrenos:()=>{fechaSel();document.body.classList.remove('cheia');if(document.body.classList.contains('ver-res'))R.fecha();const d=$('#tBuscar');d.open=true;d.scrollIntoView({block:'start',behavior:'smooth'})},
  fontes:()=>{const d=$('#fontesD');$('#mais').open=true;d.open=true;d.scrollIntoView({block:'start',behavior:'smooth'})}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-faz]'),f=b&&FAZ[b.dataset.faz];if(!f)return;e.preventDefault();f()});
$('#arq').addEventListener('change',()=>{fechaSel();document.body.classList.remove('cheia')});
$('#btDesenhar').addEventListener('click',()=>{fechaSel();noMapa()});

/* ---------- legenda do zoneamento: recolhe para uma linha e tem um (i) com a explicação ---------- */
{const lg=$('#leg'),bm=$('#legM'),ld=$('#legD'),K='tv-raiox-leg';
  const rec=m=>{lg.classList.toggle('min',m);bm.setAttribute('aria-expanded',!m);try{localStorage.setItem(K,m?'1':'0')}catch(e){}};
  let ini=innerWidth<700;try{const v=localStorage.getItem(K);if(v)ini=v==='1'}catch(e){}   // no celular começa recolhida, para não cobrir o mapa
  rec(ini);bm.onclick=()=>rec(!lg.classList.contains('min'));
  $('#legI').onclick=()=>ld.showModal?ld.showModal():ld.setAttribute('open','');ld.onclick=e=>{if(e.target===ld)ld.close()}}

/* ---------- camadas: marcar tudo, limpar, contar ---------- */
const PC=$('#painelCamadas'),bc=$('#btCamadas');
PC.insertAdjacentHTML('afterbegin','<div class="cam-top"><b>Camadas do mapa</b><button type="button" data-cam="x" aria-label="Fechar as camadas">Fechar</button></div><div class="cam-ac"><button type="button" data-cam="1">Marcar tudo</button><button type="button" data-cam="0">Limpar</button></div><p class="cam-dica">Cada camada desenha no mapa uma regra ou um risco. Marque as que quiser ver.</p>');
const contaCam=()=>{const n=PC.querySelectorAll('input:checked').length;bc.querySelector('span').textContent=n?`Camadas (${n})`:'Camadas';bc.classList.toggle('tem',n>0)};
PC.addEventListener('click',e=>{const b=e.target.closest('[data-cam]');if(!b)return;if(b.dataset.cam==='x'){bc.click();return}
  const on=b.dataset.cam==='1';for(const i of PC.querySelectorAll('input'))if(i.checked!==on)R.liga(i.value,on);setTimeout(contaCam,60);aviso(on?'Todas as camadas ligadas. Aproxime o mapa para ver o zoneamento.':'Camadas desligadas.')});
PC.addEventListener('change',()=>setTimeout(contaCam,60));setTimeout(contaCam,800);

/* ---------- praia atual em destaque ---------- */
map.on('moveend',()=>{const c=map.getCenter(),z=map.getZoom();let m=-1,d=1e9;PRAIAS.forEach((p,i)=>{const k=Math.hypot(p[1]-c.lat,p[2]-c.lng);if(k<d){d=k;m=i}});
  document.querySelectorAll('#praias button').forEach((b,i)=>{const on=z>=13&&i===m&&d<.05;b.classList.toggle('on',on);on?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current')})});

/* ---------- tela cheia: botão e celular deitado ---------- */
const deitado=matchMedia('(orientation:landscape) and (max-height:520px)'),bt=$('#btCheia');
/* No celular as praias saem de cima do mapa e vão para a folha, depois da dica; na tela cheia e no computador voltam para o mapa */
const estreito=matchMedia('(max-width:959px)'),pr=$('#praias'),casaPr=pr.parentNode,dicaPr=$('#home .dica');
function arrumaPraias(){const naFolha=estreito.matches&&!document.body.classList.contains('cheia');
  if(naFolha){if(pr.previousElementSibling!==dicaPr)dicaPr.after(pr)}else if(pr.parentNode!==casaPr)casaPr.appendChild(pr)}
estreito.addEventListener('change',arrumaPraias);new MutationObserver(arrumaPraias).observe(document.body,{attributes:true,attributeFilter:['class']});arrumaPraias();
function cheia(on){document.body.classList.toggle('cheia',on);bt.setAttribute('aria-pressed',on);bt.setAttribute('aria-label',on?'Sair da tela cheia':'Mapa em tela cheia');setTimeout(()=>map.invalidateSize(),60);setTimeout(()=>map.invalidateSize(),400)}
bt.onclick=()=>{const on=!document.body.classList.contains('cheia');cheia(on);on&&!deitado.matches&&aviso('Tela cheia. Toque de novo no botão para sair.')};
/* O teclado do celular encolhe a tela e ela passa a "parecer" deitada. Sem este cuidado, tocar no campo de busca abria o mapa em tela cheia,
   o campo perdia o cursor, o teclado fechava e a página pulava. Só vale como celular deitado se o aparelho girou de fato e ninguém está digitando. */
const digitando=()=>{const a=document.activeElement;return !!a&&(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable)};
const girou=()=>{const o=screen.orientation&&screen.orientation.type;return o?o.startsWith('landscape'):typeof window.orientation==='number'?Math.abs(window.orientation)===90:true};
let porGiro=false;
deitado.addEventListener('change',e=>{if(document.body.classList.contains('ver-res'))return;
  if(e.matches){if(digitando()||!girou())return;porGiro=true;cheia(true)}else if(porGiro){porGiro=false;cheia(false)}});
if(deitado.matches&&girou()){porGiro=true;cheia(true)}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('cheia'))cheia(false)});

/* ---------- troca entre visão geral e resultado ---------- */
const geral=()=>map.flyToBounds([[-3.06,-41.3],[-2.78,-39.6]],{duration:.8});
new MutationObserver(()=>{const tem=!!$('#res').children.length;document.body.classList.toggle('ver-res',tem);$('#btVolta').hidden=!tem;if(tem){fechaSel();document.body.classList.contains('cheia')&&cheia(false)}}).observe($('#res'),{childList:true});
$('#btVolta').onclick=()=>{R.fecha();geral();document.querySelector('.painel').scrollTo?.({top:0});scrollTo({top:0})};

/* ---------- fontes ---------- */
$('#fontes').innerHTML=[...new Set(fontes.map(f=>f.g))].map(g=>`<details><summary>${esc(g)} <span>${fontes.filter(f=>f.g===g).length}</span></summary><ul>${fontes.filter(f=>f.g===g).map(f=>`<li><b>${f.u?`<a ${/^http/.test(f.u)?'target="_blank" rel="noopener" ':''}href="${esc(f.u)}">${esc(f.n)}</a>`:esc(f.n)}</b><span>${esc(f.o)}</span><p>${esc(f.t)}</p>${f.em?`<small>${f.q?nf(f.q)+' registros. ':''}Arquivo atualizado em ${esc(f.em)}.</small>`:''}</li>`).join('')}</ul></details>`).join('');

/* ---------- chegar por link: arquivo, contorno ou ponto (atalho do iPhone, Claude, WhatsApp) ----------
   Tudo vai depois do #, que o navegador não manda ao servidor.
   #f=<arquivo em base64>            KMZ, KML, PDF, Word ou foto (o atalho do iPhone usa este)
   #c=lon,lat;lon,lat;lon,lat&n=Nome contorno do terreno
   #p=lat,lon&n=Nome                 um ponto */
function porLink(){const h=location.hash.slice(1);if(!/^(f|c|p)=/.test(h)&&!/&(f|c|p)=/.test(h))return false;
  const P={};for(const kv of h.split('&')){const i=kv.indexOf('=');if(i>0)P[kv.slice(0,i)]=kv.slice(i+1)}
  let nome='Terreno enviado';try{if(P.n)nome=decodeURIComponent(P.n.replace(/\+/g,' ')).slice(0,80)}catch(e){}
  history.replaceState(null,'',location.pathname+location.search);
  try{
    if(P.c){const anel=decodeURIComponent(P.c).split(';').map(x=>x.split(',').map(Number)).filter(p=>p.length>=2&&isFinite(p[0])&&isFinite(p[1])).map(p=>Math.abs(p[0])<=30&&Math.abs(p[1])>30?[p[1],p[0]]:[p[0],p[1]]);
      if(anel.length<3)throw 0;roda({nome,anel},true);return true}
    if(P.p){const c=decodeURIComponent(P.p).split(',').map(Number);if(!isFinite(c[0])||!isFinite(c[1]))throw 0;const [lat,lon]=Math.abs(c[0])<=30?c:[c[1],c[0]];roda({nome,anel:quadrado(lat,lon),aprox:true,ponto:true},true);return true}
    if(P.f){const b=atob(decodeURIComponent(P.f).replace(/\s/g,'').replace(/-/g,'+').replace(/_/g,'/')),u=Uint8Array.from(b,ch=>ch.charCodeAt(0)),ini=b.slice(0,400);
      let ext='txt',tipo='text/plain';
      if(ini.startsWith('%PDF')){ext='pdf';tipo='application/pdf'}
      else if(ini.startsWith('PK')){const z=Object.keys(fflate.unzipSync(u,{filter:f=>/\.kml$|^word\/document\.xml$/i.test(f.name)}));if(z.some(k=>/^word\//.test(k))){ext='docx';tipo='application/vnd.openxmlformats-officedocument.wordprocessingml.document'}else{ext='kmz';tipo='application/vnd.google-earth.kmz'}}
      else if(/<kml|<Placemark|<\?xml/i.test(ini)){ext='kml';tipo='application/vnd.google-earth.kml+xml'}
      else if(ini.startsWith('\xFF\xD8')){ext='jpg';tipo='image/jpeg'}
      else if(ini.startsWith('\x89PNG')){ext='png';tipo='image/png'}
      R.abre(new File([u],(P.n?nome:'arquivo enviado')+'.'+ext,{type:tipo}));return true}
  }catch(e){$('#erro').textContent='Não consegui ler o que veio no link. Envie o arquivo pelo botão "Enviar KMZ, KML ou documento".'}
  return false}
addEventListener('hashchange',porLink);

pinta();
const veioLink=porLink();
if(!veioLink&&!new URLSearchParams(location.search).get('ver'))map.fitBounds([[-3.06,-41.3],[-2.78,-39.6]],{animate:false});
window.__home={IT,pinta,escolhe};
document.dispatchEvent(new Event('home-pronta'));
})();

/* ---------- vigia das fontes: mostra em "Sobre os dados" quando as fontes oficiais foram reconferidas (api/vigia.js) ---------- */
fetch('/api/vigia?a=estado').then(r=>r.json()).then(v=>{if(!v.ultima||!$('#mais summary'))return;const p=document.createElement('p');p.className='vigia';
  p.textContent=`Fontes oficiais reconferidas em ${new Date(v.ultima).toLocaleDateString('pt-BR')}: ${v.fontes} páginas de leis e bases públicas. ${v.mudaram?`${v.mudaram} ${v.mudaram===1?'mudou na origem e está':'mudaram na origem e estão'} em revisão.`:'Nenhuma mudança pendente.'}`;$('#mais summary').after(p)}).catch(()=>{});
