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
const valor=x=>x.preco?(x.precoRot?x.precoRot+' ':'')+grana(x.preco)+(x.precoTipo==='pago'?' (pago)':''):x.precoTxt?x.precoTxt.charAt(0)+x.precoTxt.slice(1).toLowerCase():'';
const semAc=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();

/* ---------- pinos e cartão ao passar o cursor ---------- */
const cartao=x=>`<div class="ct">${x.img?`<img src="${esc(x.img)}" alt="" loading="lazy">`:''}<p class="ct-g ct-${x.g}">${GRU[x.g]}${x.oculto?', oculto no site':''}</p><b>${esc(x.nome)}</b>
  <dl>${x.praia?`<div><dt>Local</dt><dd>${esc(x.praia)}${x.mun?', '+esc(x.mun):''}</dd></div>`:''}${x.area?`<div><dt>Tamanho</dt><dd>${tam(x.area)}</dd></div>`:''}${valor(x)?`<div><dt>Valor</dt><dd>${esc(valor(x))}</dd></div>`:''}${x.pm2?`<div><dt>Por m²</dt><dd>R$ ${nf(x.pm2)}</dd></div>`:''}<div><dt>Documentação</dt><dd class="s-${DOC[x.doc][1]}">${DOC[x.doc][0]}</dd></div></dl>
  ${x.aprox?'<p class="ct-a">Posição aproximada</p>':''}</div>`;
const grupo={v:L.layerGroup().addTo(map),a:L.layerGroup().addTo(map),i:L.layerGroup().addTo(map)};
for(const x of IT){
  x.mk=L.marker([x.lat,x.lon],{icon:L.divIcon({className:'',html:`<i class="pin pin-${x.g} d-${DOC[x.doc][1]}${x.aprox?' apx':''}"></i>`,iconSize:[22,22],iconAnchor:[11,11]}),title:x.nome,keyboard:false,riseOnHover:true});
  x.mk.bindTooltip(cartao(x),{direction:'top',offset:[0,-10],className:'cartao',opacity:1});
  x.mk.on('click',()=>escolhe(x,false));
  if(x.anel)x.pg=L.polygon(x.anel.map(p=>[p[1],p[0]]),{color:'#ffd58a',weight:2,fillColor:'#ffd58a',fillOpacity:.18,interactive:false});
}

/* ---------- informativo: áreas com disputa e imóveis com matrícula ---------- */
L.geoJSON(atencao,{style:{color:'#ff9a3c',weight:2,dashArray:'7 6',fillColor:'#ff9a3c',fillOpacity:.07},
  onEachFeature(f,l){const p=f.properties;l.bindTooltip(`<div class="ct"><p class="ct-g ct-i">Informativo: disputa de terra</p><b>${esc(p.n)}</b><p>${esc(p.r)}</p></div>`,{sticky:true,className:'cartao',opacity:1});l.on('click',()=>info(p))}}).addTo(grupo.i);
const comMat=sigef.features.filter(f=>f.properties.m);
L.geoJSON(sigef,{style:{color:'#6fc7ea',weight:1.5,fillColor:'#6fc7ea',fillOpacity:.06},
  onEachFeature(f,l){const p=f.properties;l.bindTooltip(`<div class="ct"><p class="ct-g ct-i">Informativo: imóvel certificado no Incra</p><b>${p.m?'Matrícula '+esc(p.m):'Sem matrícula informada'}</b><dl><div><dt>Situação</dt><dd>${p.s==='REGISTRADA'?'Registrada em cartório':'Titulada, sem registro'}</dd></div><div><dt>Tamanho</dt><dd>${tam(p.a*1e4)}</dd></div><div><dt>Certificada em</dt><dd>${esc(p.d)}</dd></div></dl></div>`,{sticky:true,className:'cartao',opacity:1});
    l.on('click',()=>info({n:(p.m?'Matrícula '+p.m:'Imóvel certificado')+`, ${tam(p.a*1e4)}`,r:`Parcela georreferenciada e certificada pelo Incra em ${p.d}. ${p.s==='REGISTRADA'?'Consta como registrada em cartório.':'Consta como titulada, ainda sem registro.'}`,d:['O número é o que o dono informou ao Incra. Confirme sempre com a certidão atualizada da matrícula no cartório de imóveis da comarca.','Quem vende um lote dentro desta área precisa mostrar o desmembramento ou a cadeia de cessões.'],f:[['Ver a parcela no SIGEF','https://sigef.incra.gov.br/geo/parcela/detalhe/'+encodeURIComponent(p.c)+'/']],lim:'Fonte: Incra, SIGEF.'}))}}).addTo(grupo.i);
function info(p){mostraSel(`<p class="sel-g ct-i">Informativo</p><h3>${esc(p.n)}</h3><p>${esc(p.r)}</p>${p.d.map(x=>`<p>${esc(x)}</p>`).join('')}<p class="sel-f">${p.f.map(f=>`<a target="_blank" rel="noopener" href="${esc(f[1])}">${esc(f[0])}</a>`).join(' · ')}</p><p class="fonte">${esc(p.lim)}</p>`)}

/* ---------- filtros e lista ---------- */
const F={g:{v:true,a:true,i:true},q:''};
const praias=[...new Set(IT.map(x=>x.praia).filter(Boolean))].sort((a,b)=>IT.filter(x=>x.praia===b).length-IT.filter(x=>x.praia===a).length);
$('#fPraia').insertAdjacentHTML('beforeend',praias.map(p=>`<option>${esc(p)}</option>`).join(''));
if(priv.pendente){const b=$('#tipos button[data-g=a]');b.querySelector('span').textContent='lista interna ainda não publicada';b.disabled=true}
$('#nV').textContent=IT.filter(x=>x.g==='v').length;$('#nA').textContent=IT.filter(x=>x.g==='a').length;$('#nI').textContent=atencao.features.length+comMat.length;
function passa(x){if(!F.g[x.g])return false;const pr=$('#fPraia').value,tp=$('#fTipo').value,dc=$('#fDoc').value,pm=+$('#fPreco').value,am=+$('#fArea').value;
  if(pr&&x.praia!==pr)return false;if(tp&&x.tipo!==tp)return false;
  if(dc&&!(dc==='pos'?/pos|esc/.test(x.doc):x.doc===dc))return false;
  if(pm&&!(x.preco&&x.preco<=pm))return false;if(am&&!(x.area&&x.area>=am))return false;
  if(F.q&&!semAc([x.nome,x.praia,x.loc,x.mun,x.nota,x.docTxt,DOC[x.doc][0],GRU[x.g]].join(' ')).includes(F.q))return false;
  return true}
let visiveis=[];
function pinta(){
  visiveis=IT.filter(passa);const ord=$('#fOrd').value,inf=v=>v??Infinity;
  visiveis.sort(ord==='pm2'?(a,b)=>inf(a.pm2)-inf(b.pm2):ord==='preco'?(a,b)=>inf(a.preco)-inf(b.preco):ord==='area'?(a,b)=>(b.area||0)-(a.area||0):(a,b)=>(a.g===b.g?0:a.g==='v'?-1:1)||praias.indexOf(a.praia)-praias.indexOf(b.praia)||inf(a.preco)-inf(b.preco));
  for(const x of IT){const on=visiveis.includes(x);on?x.mk.addTo(grupo[x.g]):grupo[x.g].removeLayer(x.mk);if(x.pg)on?x.pg.addTo(grupo[x.g]):grupo[x.g].removeLayer(x.pg)}
  F.g.i?grupo.i.addTo(map):map.removeLayer(grupo.i);
  const nv=visiveis.filter(x=>x.g==='v').length,na=visiveis.length-nv,filtrado=visiveis.length<IT.length;
  $('#conta').textContent=visiveis.length?`${filtrado?'Filtro: ':''}${nv} à venda e ${na} em análise.${F.g.i?` No mapa, ${atencao.features.length} áreas com disputa de terra e ${comMat.length} imóveis com matrícula certificada.`:''}`:'Nada com esses filtros. Limpe um deles para ver mais.';
  let cab='';
  $('#lista').innerHTML=visiveis.map(x=>{const h=ord?'':GRU[x.g]+(x.praia?' · '+x.praia:''),sep=h&&h!==cab?`<li class="cab cab-${x.g}">${esc(cab=h)}</li>`:'';
    return `${sep}<li><button data-id="${esc(x.id)}"><i class="pin pin-${x.g} d-${DOC[x.doc][1]}"></i><span class="nm">${esc(x.nome)}</span><span class="pr">${[ord?GRU[x.g]+', '+(x.praia||''):'',x.area?tam(x.area):'',valor(x),x.pm2?'R$ '+nf(x.pm2)+'/m²':''].filter(Boolean).map(esc).join(' · ')}</span><span class="dc s-${DOC[x.doc][1]}">${DOC[x.doc][0]}</span></button></li>`}).join('');
}
$('#tipos').onclick=e=>{const b=e.target.closest('button');if(!b)return;const g=b.dataset.g;F.g[g]=!F.g[g];b.setAttribute('aria-pressed',F.g[g]);pinta()};
$('#filtros').onchange=pinta;
$('#fLimpa').onclick=()=>{for(const s of document.querySelectorAll('#filtros select'))s.value='';F.q='';$('#q').value='';pinta()};
$('#lista').onclick=e=>{const b=e.target.closest('button');if(b)escolhe(IT.find(x=>x.id===b.dataset.id),true)};
$('#lista').onmouseover=e=>{const b=e.target.closest('button'),x=b&&IT.find(y=>y.id===b.dataset.id);if(x&&map.getBounds().contains(x.mk.getLatLng()))x.mk.openTooltip()};
$('#lista').onmouseout=e=>{const b=e.target.closest('button'),x=b&&IT.find(y=>y.id===b.dataset.id);x&&x.mk.closeTooltip()};

/* ---------- item escolhido ---------- */
const quadrado=(lat,lon,m=30)=>{const d=m/2/111320,dx=d/Math.cos(lat*Math.PI/180);return [[lon-dx,lat-d],[lon+dx,lat-d],[lon+dx,lat+d],[lon-dx,lat+d]]};
function mostraSel(h){const s=$('#sel');s.innerHTML=`<button class="sel-x" aria-label="Fechar">Fechar</button>${h}`;s.hidden=false;s.querySelector('.sel-x').onclick=()=>s.hidden=true;if(document.body.classList.contains('ver-res'))return;if(s.getBoundingClientRect().top<0||s.getBoundingClientRect().top>innerHeight*.7)s.scrollIntoView({block:'nearest'})}
function escolhe(x,voa){
  if(voa)map.flyTo([x.lat,x.lon],Math.max(map.getZoom(),x.g==='a'&&x.anel?17:16),{duration:.8});
  mostraSel(`<p class="sel-g ct-${x.g}">${GRU[x.g]}${x.oculto?', oculto no site':''}${x.orig?', enviado por '+esc(x.orig):''}</p><h3>${esc(x.nome)}</h3>
   <dl class="fatos">${[['Local',[x.praia,x.mun].filter(Boolean).join(', ')||x.loc],['Tamanho',x.area&&tam(x.area)],['Valor',valor(x)],['Por m²',x.pm2&&'R$ '+nf(x.pm2)],['Documentação',DOC[x.doc][0]],['Visto em',x.data]].filter(f=>f[1]).map(f=>`<div><dt>${f[0]}</dt><dd>${esc(f[1])}</dd></div>`).join('')}</dl>
   ${x.docTxt?`<p>${esc(x.docTxt)}</p>`:''}${x.nota?`<p>${esc(x.nota)}</p>`:''}${x.aprox?'<p class="s-amb"><strong>Posição aproximada.</strong> O pino marca a localidade, não o terreno. Peça o KMZ antes de confiar no resultado.</p>':''}
   <div class="acoes"><button class="pri" id="selRx">${x.anel?'Rodar o Raio-X no contorno':'Rodar o Raio-X neste ponto'}</button>${x.url?`<a target="_blank" rel="noopener" href="${esc(x.url)}">Ver o anúncio</a>`:''}<a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${x.lat.toFixed(6)},${x.lon.toFixed(6)}">Google Maps</a></div>`);
  $('#selRx').onclick=()=>{$('#sel').hidden=true;roda({nome:x.nome,anel:x.anel||quadrado(x.lat,x.lon),aprox:!x.anel},true)};
}

/* ---------- busca: itens, praias, coordenada, link do Google Maps e endereço ---------- */
function coord(t){let m=t.match(/@(-?\d{1,2}\.\d{3,}),(-?\d{1,3}\.\d{3,})/)||t.match(/[?&](?:q|query|ll)=(-?\d{1,2}\.\d{3,}),\s*(-?\d{1,3}\.\d{3,})/)||t.match(/^\s*(-?\d{1,2}[.,]\d{3,})\s*[,; ]\s*(-?\d{1,3}[.,]\d{3,})\s*$/);
  if(m)return [+m[1].replace(',','.'),+m[2].replace(',','.')];
  m=[...t.matchAll(/(\d{1,3})\s*°\s*(\d{1,2})\s*['’′]\s*([\d.,]+)\s*["”″]?\s*([NSLEWO])/gi)];
  if(m.length===2){const v=m.map(g=>(+g[1]+g[2]/60+parseFloat(g[3].replace(',','.'))/3600)*(/[SWO]/i.test(g[4])?-1:1));return /[NS]/i.test(m[0][4])?v:[v[1],v[0]]}
  return null}
let alvo=null;
function vai(lat,lon,z=16,nome='Ponto buscado'){alvo&&map.removeLayer(alvo);alvo=L.marker([lat,lon],{icon:L.divIcon({className:'',html:'<i class="alvo"></i>',iconSize:[30,30],iconAnchor:[15,15]})}).addTo(map);map.flyTo([lat,lon],z,{duration:.8});
  mostraSel(`<p class="sel-g">Ponto no mapa</p><h3>${esc(nome)}</h3><p>${lat.toFixed(6)}, ${lon.toFixed(6)}</p><div class="acoes"><button class="pri" id="selRx">Rodar o Raio-X neste ponto</button><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${lat.toFixed(6)},${lon.toFixed(6)}">Google Maps</a></div>`);
  $('#selRx').onclick=()=>{$('#sel').hidden=true;roda({nome,anel:quadrado(lat,lon),aprox:true},true)}}
let sugs=[];
function sugere(){const t=$('#q').value.trim(),q=semAc(t),S=$('#sug');F.q=coord(t)?'':q;pinta();sugs=[];
  if(!t){S.hidden=true;return}
  const c=coord(t);if(c)sugs.push({r:`Ir para ${c[0].toFixed(5)}, ${c[1].toFixed(5)}`,s:'Coordenada',f:()=>vai(c[0],c[1])});
  else{for(const p of PRAIAS)if(semAc(p[0]).includes(q))sugs.push({r:p[0],s:'Praia',f:()=>map.flyTo([p[1],p[2]],p[3],{duration:.8})});
    for(const x of visiveis.slice(0,6))sugs.push({r:x.nome,s:GRU[x.g]+(x.praia?', '+x.praia:''),f:()=>escolhe(x,true)});
    if(t.length>3)sugs.push({r:`Procurar “${t}” como endereço`,s:'OpenStreetMap',f:()=>endereco(t)})}
  S.innerHTML=sugs.map((s,i)=>`<li><button type="button" data-i="${i}"><b>${esc(s.r)}</b><span>${esc(s.s)}</span></button></li>`).join('');S.hidden=!sugs.length}
async function endereco(t){const S=$('#sug');S.hidden=false;S.innerHTML='<li class="vz">Procurando…</li>';
  try{const r=await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=br&viewbox=-41.6,-2.5,-38.5,-3.9&q='+encodeURIComponent(t),{signal:AbortSignal.timeout(12000)}).then(r=>r.json());
    if(!r.length){S.innerHTML='<li class="vz">Não achei esse lugar. Tente o nome da praia ou cole a coordenada.</li>';return}
    sugs=r.map(x=>({r:x.display_name.split(',').slice(0,3).join(','),s:'Endereço',f:()=>vai(+x.lat,+x.lon,15,x.display_name.split(',')[0])}));
    S.innerHTML=sugs.map((s,i)=>`<li><button type="button" data-i="${i}"><b>${esc(s.r)}</b><span>${esc(s.s)}</span></button></li>`).join('')}
  catch(e){S.innerHTML='<li class="vz">A busca de endereço não respondeu. Tente de novo ou cole a coordenada.</li>'}}
$('#q').oninput=sugere;$('#q').onfocus=()=>{if($('#q').value.trim())sugere()};
$('#busca').onsubmit=e=>{e.preventDefault();if(sugs[0]){const f=sugs[0].f;if(sugs[0].s!=='OpenStreetMap')$('#sug').hidden=true;f()}};
$('#sug').onclick=e=>{const b=e.target.closest('button');if(!b)return;const s=sugs[b.dataset.i];if(s.s!=='OpenStreetMap')$('#sug').hidden=true;s.f()};
document.addEventListener('click',e=>{if(!e.composedPath().includes($('#busca')))$('#sug').hidden=true});

/* ---------- consultar um ponto com um clique ---------- */
let ponto=false;
const saiPonto=()=>{ponto=false;$('#pontoBar').hidden=true;map.getContainer().style.cursor=''};
$('#btPonto').onclick=()=>{R.limpa();ponto=true;$('#pontoBar').hidden=false;map.getContainer().style.cursor='crosshair';document.querySelector('.mapa').scrollIntoView({block:'start'})};
$('#ptX').onclick=saiPonto;
$('#btDesenhar').addEventListener('click',saiPonto);
map.on('click',e=>{if(!ponto)return;saiPonto();roda({nome:'Ponto consultado no mapa',anel:quadrado(e.latlng.lat,e.latlng.lng),aprox:true},true)});

/* ---------- troca entre visão geral e resultado ---------- */
const geral=()=>map.flyToBounds([[-3.06,-41.3],[-2.78,-39.6]],{duration:.8});
new MutationObserver(()=>{const tem=!!$('#res').children.length;document.body.classList.toggle('ver-res',tem);$('#btVolta').hidden=!tem;if(tem){alvo&&map.removeLayer(alvo);$('#sel').hidden=true}}).observe($('#res'),{childList:true});
$('#btVolta').onclick=()=>{R.fecha();geral();document.querySelector('.painel').scrollTo?.({top:0});scrollTo({top:0})};

/* ---------- fontes ---------- */
$('#fontes').innerHTML=[...new Set(fontes.map(f=>f.g))].map(g=>`<h3>${esc(g)}</h3><ul>${fontes.filter(f=>f.g===g).map(f=>`<li><b>${f.u?`<a ${/^http/.test(f.u)?'target="_blank" rel="noopener" ':''}href="${esc(f.u)}">${esc(f.n)}</a>`:esc(f.n)}</b><span>${esc(f.o)}</span><p>${esc(f.t)}</p>${f.em?`<small>${f.q?nf(f.q)+' registros. ':''}Arquivo atualizado em ${esc(f.em)}.</small>`:''}</li>`).join('')}</ul>`).join('');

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
    if(P.p){const c=decodeURIComponent(P.p).split(',').map(Number);if(!isFinite(c[0])||!isFinite(c[1]))throw 0;const [lat,lon]=Math.abs(c[0])<=30?c:[c[1],c[0]];roda({nome,anel:quadrado(lat,lon),aprox:true},true);return true}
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
