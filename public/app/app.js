(()=>{'use strict';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=(n,d=0)=>n.toLocaleString('pt-BR',{maximumFractionDigits:d,minimumFractionDigits:d});
const WA='5585985572807';
const PRAIAS=[['Bitupitá',-2.8915,-41.2733,14],['Curimãs',-2.893,-41.222,14],['Tatajuba',-2.8545,-40.690,14],['Guriú',-2.846,-40.590,14],['Preá',-2.818,-40.413,15],['Castelhano',-2.8245,-40.3585,15],['Barrinha',-2.813,-40.353,15],['Ilha do Guajiru',-2.886,-39.915,14],['Icaraizinho',-3.022,-39.646,14]];
/* Exemplo: terreno da própria Terra Ventos no Preá, do KML enviado pelo Bernardo */
const EXEMPLO={nome:'Exemplo: terreno no Preá',anel:[[-40.4062837,-2.8193302],[-40.4060114,-2.8192722],[-40.4059866,-2.8195076],[-40.4059752,-2.8196162],[-40.4059647,-2.8197163],[-40.4059459,-2.8198952],[-40.4060815,-2.8199248],[-40.4060771,-2.8199613],[-40.4061968,-2.8199924],[-40.4062152,-2.8198853],[-40.4062588,-2.819521]]};

/* ---------- mapa ---------- */
const map=L.map('map',{zoomControl:false,maxZoom:20,attributionControl:true}).setView([-2.85,-40.42],10);
L.control.zoom({position:'topleft'}).addTo(map);
map.attributionControl.setPrefix(false);
/* Fundo do mapa: satélite com os nomes dos lugares por cima (padrão) ou mapa claro. A escolha fica guardada no aparelho. */
const ESRI='https://server.arcgisonline.com/ArcGIS/rest/services/',FUNDO={
  sat:[L.tileLayer(ESRI+'World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:17,maxZoom:20,attribution:'Imagem: Esri, Maxar, Earthstar Geographics'}),L.tileLayer(ESRI+'Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:17,maxZoom:20,opacity:.9})],
  claro:[L.tileLayer(ESRI+'World_Topo_Map/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:17,maxZoom:20,attribution:'Mapa: Esri, HERE, Garmin, OpenStreetMap'})]};
let fundo='sat';try{if(localStorage.getItem('tv-raiox-fundo')==='claro')fundo='claro'}catch(e){}
function poeFundo(f){for(const l of FUNDO[fundo])map.removeLayer(l);fundo=f;FUNDO[f].forEach(l=>{l.addTo(map);l.bringToBack()});FUNDO[f][0].bringToBack();
  try{localStorage.setItem('tv-raiox-fundo',f)}catch(e){}const b=$('#btBase');if(b){b.setAttribute('aria-pressed',f==='claro');b.querySelector('span').textContent=f==='claro'?'Satélite':'Mapa';b.title=f==='claro'?'Ver a imagem de satélite':'Ver o mapa claro, com ruas e nomes'}
  document.body.classList.toggle('fundo-claro',f==='claro')}
poeFundo(fundo);if($('#btBase'))$('#btBase').onclick=()=>poeFundo(fundo==='sat'?'claro':'sat');
$('#praias').innerHTML=PRAIAS.map((p,i)=>`<button data-i="${i}">${p[0]}</button>`).join('');
$('#praias').onclick=e=>{const b=e.target.closest('button');if(!b)return;const p=PRAIAS[b.dataset.i];map.setView([p[1],p[2]],p[3])};

/* ---------- dados ---------- */
const cache={};
function dado(n){return cache[n]??=fetch(`/app/dados/${n}.json`).then(r=>{if(!r.ok)throw Error(n);return r.json()}).then(d=>{
  const fs=d.features||[d];for(const f of fs)f.bb=bbox(f.geometry);return {type:'FeatureCollection',features:fs}}).catch(e=>{delete cache[n];throw e});}
function bbox(g){let a=1e9,b=1e9,c=-1e9,d=-1e9;(function r(x){if(typeof x[0]==='number'){a=Math.min(a,x[0]);b=Math.min(b,x[1]);c=Math.max(c,x[0]);d=Math.max(d,x[1])}else x.forEach(r)})(g.coordinates);return[a,b,c,d]}

const CAM=[['zeec','Zoneamento costeiro (ZEEC)','#e2574c'],['mz','Zoneamento municipal','#b06fd8'],['uc','Unidades de conservação','#5fc28a'],['ti','Terras indígenas','#e2793f'],['geo','Dunas e áreas alagáveis','#f3d489'],['sigef','Imóveis certificados (SIGEF)','#6fc7ea'],['car','Cadastro ambiental (CAR)','#ffffff'],['marinha','Terreno de marinha (SPU)','#3f8cff'],['praia','Praia federal demarcada (SPU)','#ffe08a'],['emb','Embargos ambientais','#ff5a45'],['atencao','Áreas com disputa de terra','#ff9a3c'],['infra','Rodovias, aeroportos e parques eólicos','#8fd0ff'],['anm','Processos de mineração','#c9b6a0'],['mata','Área da Lei da Mata Atlântica','#2f9e6b'],['arq','Sítios arqueológicos','#d3a4ff']];
/* o que cada camada quer dizer, em uma frase, para quem não é da área (aparece embaixo do nome no painel) */
const CAMQ={zeec:'Regra do Estado para o litoral. Mostra onde é preservação, uso restrito ou uso sustentável.',
mz:'Zonas da prefeitura. Definem o que se pode construir, a altura e o tamanho mínimo do lote.',
uc:'Parques e áreas protegidas. Dentro delas, construir é proibido ou depende de autorização.',
ti:'Áreas de povos indígenas. Não podem ser compradas nem vendidas.',
geo:'Terreno frágil. Duna, mangue e área que alaga costumam ser protegidos por lei.',
sigef:'Imóveis rurais com medição aprovada pelo Incra. É um bom sinal para a documentação.',
car:'Imóveis rurais declarados pelo próprio ocupante. Não prova propriedade, mas mostra quem declara a área.',
marinha:'Faixa de 33 metros junto ao mar que pertence à União. Para usar, é preciso regularizar na SPU.',
praia:'A praia é de todos. Não pode ser cercada nem receber construção.',
emb:'Áreas interditadas por órgão ambiental. A obrigação de recuperar acompanha o imóvel.',
atencao:'Lugares com conflito conhecido de matrícula ou de posse. Peça atenção redobrada ao advogado.',
infra:'Estradas, aeroportos e parques eólicos por perto. Ao lado deles há faixas onde não se constrói.',
anm:'Pedidos de pesquisa ou de extração mineral registrados na ANM sobre a área.',
mata:'Onde vale a Lei da Mata Atlântica. Cortar vegetação nativa exige autorização.',
arq:'Sítios registrados no Iphan. Obra por perto pode exigir estudo e autorização.'};
const lay={};
/* ZEEC: 21 blocos de 0,1 grau. k = sigla da subzona na lei estadual 19.294/2025 */
const ZE={SZPAfp:['p','faixa de praia'],SZPAria:['p','restingas e ilhas arenosas'],SZPAdm:['p','dunas móveis'],SZPAdf:['p','dunas fixas'],SZPAfd:['p','dunas fixas por diagênese (cascudos)'],SZPApfm:['p','manguezal'],SZPAmd:['p','manguezal degradado'],SZPApfl:['p','margens de rios e lagoas'],SZPAfbt:['p','falésias e bordas de tabuleiro'],SZURas:['r','apicum ou salgado'],SZURsda:['r','deflação ativa, areia ainda em movimento'],SZURpfl:['r','planície de rio ou lagoa'],SZUsde:['s','deflação estabilizada'],SZUSt:['s','tabuleiros'],SZUSou:['s','ocupação urbana'],SUSttd:['s','transição entre tabuleiro e dunas'],SZUSais:['s','inundação sazonal']};
const zc=k=>k[1]===':'?'a':(ZE[k]||['s'])[0],ZCOR={p:'#ff5a45',r:'#ffc13d',s:'#6fcf83',a:'#58aef0'};
const blocoIds=b=>{const o=[];for(let i=Math.floor(b[0]*10);i<=Math.floor(b[2]*10);i++)if(i>=-414&&i<=-394)o.push('zeec/'+(-i));return o};
const MZ={Cruz:'mz_cruz',Barroquinha:'mz_barroquinha','Acaraú':'mz_acarau',Camocim:'mz_camocim'};
const ZPREA={ZETPR:'#ff5a45','ZUT II':'#f2d23c','ZUT I':'#d06fd8',ZRBD:'#6f8cff',ZUM:'#5cd0e0',CV:'#5fc28a',ZNAU:'#ffa35c'};
const mzCor=p=>p.k==='zona'?ZPREA[p.n]||'#fff':p.k==='sub'?ZCOR[zc(p.n)]:p.k!=='amb'?'#b06fd8':/preserva|dunas|praia|mangu|Art 4/i.test(p.n)?ZCOR.p:/restrito|ativa|apicun|fluviais/i.test(p.n)?ZCOR.r:/lagoa|rio|oceano|h[ií]drico|alagado/i.test(p.n)?ZCOR.a:ZCOR.s;
const postos={zeec:new Set(),mz:new Set()};
async function blocos(k){const v=map.getBounds(),b=[v.getWest(),0,v.getEast(),0];lay[k]??=L.layerGroup();if($(`#painelCamadas input[value=${k}]`).checked)lay[k].addTo(map);$('#leg').hidden=false;
  for(const id of k==='zeec'?blocoIds(b):Object.values(MZ)){if(postos[k].has(id))continue;postos[k].add(id);
    try{const d=await dado(id);L.geoJSON(d,{renderer:canvas,interactive:false,style:f=>{const c=k==='zeec'?ZCOR[zc(f.properties.k)]:mzCor(f.properties);return{color:c,weight:k==='mz'&&!/amb|sub/.test(f.properties.k)?2:.8,fillColor:c,fillOpacity:k==='mz'&&!/amb|sub/.test(f.properties.k)?(f.properties.k==='zona'?.1:.04):.26}}}).addTo(lay[k])}catch(e){postos[k].delete(id);throw e}}}
map.on('moveend',()=>{const i=$('#painelCamadas input[value=zeec]');if(i?.checked&&map.getZoom()>=11)blocos('zeec').catch(()=>{})});
$('#painelCamadas').innerHTML=CAM.map(c=>`<label><input type="checkbox" value="${c[0]}"><i style="background:${c[2]};box-shadow:0 0 0 1px #0003"></i><span>${c[1]}<small>${CAMQ[c[0]]||''}</small></span></label>`).join('');
$('#btCamadas').onclick=()=>{const p=$('#painelCamadas');p.hidden=!p.hidden;$('#btCamadas').setAttribute('aria-expanded',!p.hidden)};
const canvas=L.canvas({padding:.3});
async function liga(k,on){const c=CAM.find(x=>x[0]===k);$(`#painelCamadas input[value=${k}]`).checked=on;
  if(!on){lay[k]&&map.removeLayer(lay[k]);if(/zeec|mz/.test(k))$('#leg').hidden=!['zeec','mz'].some(z=>$(`#painelCamadas input[value=${z}]`).checked);return}
  if(k==='zeec'||k==='mz'){if(map.getZoom()<12)map.setZoom(12);await blocos(k);return}
  if(!lay[k]){const d=await dado(k);lay[k]=L.geoJSON(d,{renderer:canvas,interactive:false,pointToLayer:(f,ll)=>L.circleMarker(ll,{renderer:canvas,radius:f.properties.k==='aero'?7:4}),style:{color:c[2],weight:k==='car'?.7:1.5,fillColor:c[2],fillOpacity:k==='car'?.02:k==='sigef'?.07:.16}})}
  if($(`#painelCamadas input[value=${k}]`).checked)lay[k].addTo(map)}
$('#painelCamadas').onchange=e=>liga(e.target.value,e.target.checked).catch(()=>{e.target.checked=false;erro('Não consegui carregar essa camada. Verifique a conexão.')});

/* ---------- geometria em metros, no plano local ---------- */
function plano(lon0,lat0){const f=lat0*Math.PI/180,s=Math.sin(f),e2=.00669438,a=6378137,w=1-e2*s*s,N=a/Math.sqrt(w),M=a*(1-e2)/Math.pow(w,1.5),kx=N*Math.cos(f)*Math.PI/180,ky=M*Math.PI/180;return c=>[(c[0]-lon0)*kx,(c[1]-lat0)*ky]}
const areaAnel=r=>{let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=r[j][0]*r[i][1]-r[i][0]*r[j][1];return Math.abs(s)/2};
const perim=r=>r.reduce((s,p,i)=>s+Math.hypot(p[0]-r[(i+1)%r.length][0],p[1]-r[(i+1)%r.length][1]),0);
const areaMP=m=>m.reduce((s,p)=>s+areaAnel(p[0])-p.slice(1).reduce((t,h)=>t+areaAnel(h),0),0);
function dps(p,a,b){const x=b[0]-a[0],y=b[1]-a[1],l=x*x+y*y,t=l?Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/l)):0;return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y)}
function dist(A,linhas){let m=1e9;const fa=[...A,A[0]];for(const l of linhas)for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i];for(let k=1;k<fa.length;k++){m=Math.min(m,dps(fa[k],a,b),dps(a,fa[k-1],fa[k]),dps(b,fa[k-1],fa[k]))}}return m}
const multi=g=>g.type==='Polygon'?[g.coordinates]:g.type==='MultiPolygon'?g.coordinates:[];
const linhas=g=>g.type==='LineString'?[g.coordinates]:multi(g).flat();

/* linhas e pontos da camada infra (rodovias, aeroportos, parques eólicos): distância até o terreno; 0 se a linha corta o terreno */
const corta=(a,b,c,d)=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0};
async function pertoDe(k,T,raio){const d=await dado('infra'),gr=(raio+60)/111000,b=T.bb,out=[],A=[...T.m,T.m[0]];
  for(const f of d.features){if(f.properties.k!==k)continue;const q=f.bb;if(q[0]>b[2]+gr||q[2]<b[0]-gr||q[1]>b[3]+gr||q[3]<b[1]-gr)continue;
    const g=f.geometry,l=(g.type==='Point'?[g.coordinates,g.coordinates]:g.coordinates).map(T.pj);let x=dist(T.m,[l]);
    for(let i=1;i<l.length&&x;i++)for(let j=1;j<A.length;j++)if(corta(l[i-1],l[i],A[j-1],A[j])){x=0;break}
    if(x<=raio)out.push({p:f.properties,d:x})}
  return out.sort((x,y)=>x.d-y.d)}
async function cruza(n,T,raio=0){const d=typeof n==='string'?await dado(n):n,gr=(raio+60)/111000,b=T.bb,out=[];
  for(const f of d.features){const q=f.bb;if(q[0]>b[2]+gr||q[2]<b[0]-gr||q[1]>b[3]+gr||q[3]<b[1]-gr)continue;
    const mp=multi(f.geometry).map(p=>p.map(r=>r.map(T.pj)));let ar=0;
    if(mp.length)try{ar=areaMP(polygonClipping.intersection([T.m],mp))}catch(e){throw Error('geometria')}
    if(ar>Math.max(.5,T.lim*.002))out.push({p:f.properties,pct:Math.min(100,100*ar/T.lim),d:0});
    else if(raio){const x=dist(T.m,linhas(f.geometry).map(r=>r.map(T.pj)));if(x<=raio)out.push({p:f.properties,pct:0,d:x})}}
  return out.sort((x,y)=>y.pct-x.pct||x.d-y.d)}

/* ---------- regras ---------- */
const pc=x=>x>=99.5?'todo o terreno':nf(Math.max(1,x))+'% do terreno';
const GEO={dunas:'dunas',planicie_eolica:'planície eólica',fluviomarinha:'planície fluviomarinha (mangue, apicum ou salgado)',terraco_fm:'terraço fluviomarinho',fluviolacustre:'área alagável de lagoa',fluvial:'planície de rio'};
async function vivo(T){const b=T.bb,m=.0052,q=[b[0]-m,b[1]-m,b[2]+m,b[3]+m].map(x=>x.toFixed(5)).join(',');
  try{const r=await fetch('/api/raiox?a=vivo&bbox='+q,{signal:AbortSignal.timeout(18000)});if(!r.ok)return {};const d=await r.json(),f=x=>{if(!x)return null;x.forEach(y=>y.bb=bbox(y.geometry));return {features:x}};return {car:f(d.car),emb:f(d.emb)}}catch(e){return {}}}
async function zona(T){const fs=[];for(const id of blocoIds([T.bb[0]-.0004,0,T.bb[2]+.0004,0]))fs.push(...(await dado(id)).features);
  const x=await cruza({features:fs},T,40),m={};let fp=1e9;for(const y of x){if(y.pct>0)m[y.p.k]=(m[y.p.k]||0)+y.pct;if(y.p.k==='SZPAfp')fp=Math.min(fp,y.pct>0?0:y.d)}
  return {l:Object.entries(m).map(([k,p])=>({k,p,c:zc(k),n:k[1]===':'?k.slice(2).toLowerCase():(ZE[k]||[0,'uso sustentável'])[1]})).sort((a,b)=>b.p-a.p),fp,tot:Object.values(m).reduce((a,b)=>a+b,0)}}
function prepT(t){const c=t.anel.reduce((a,p)=>[a[0]+p[0]/t.anel.length,a[1]+p[1]/t.anel.length],[0,0]),pj=plano(c[0],c[1]),m=t.anel.map(pj);
  return {...t,c,pj,m,lim:areaMP(polygonClipping.union([m])),area:areaAnel(m),per:perim(m),bb:bbox({coordinates:t.anel})}}
/* Medidas aproximadas: os dois lados do menor retângulo que contém o terreno (casco convexo e um retângulo por aresta do casco).
   Não dá para saber qual lado é a frente, por isso sai "menor × maior". Terreno marcado por um ponto (quadrado de 30 m de enfeite) não tem medida. */
function medidas(T){if(T.ponto||!T.m||T.m.length<3)return null;const S=[...T.m].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),H=[];
  for(const p of S){while(H.length>=2&&cr(H[H.length-2],H[H.length-1],p)<=0)H.pop();H.push(p)}
  const k=H.length+1;for(let i=S.length-2;i>=0;i--){const p=S[i];while(H.length>=k&&cr(H[H.length-2],H[H.length-1],p)<=0)H.pop();H.push(p)}H.pop();
  let m=null;for(let i=0;i<H.length;i++){const a=H[i],b=H[(i+1)%H.length],d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<.01)continue;const ux=(b[0]-a[0])/d,uy=(b[1]-a[1])/d;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    for(const q of H){const x=q[0]*ux+q[1]*uy,y=q[1]*ux-q[0]*uy;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
    if(!m||(x1-x0)*(y1-y0)<m[0]*m[1])m=[x1-x0,y1-y0]}
  if(!m||m[0]<1||m[1]<1)return null;m.sort((a,b)=>a-b);return {a:m[0],b:m[1],cheio:T.area/(m[0]*m[1])}}
/* Vila mais próxima do centro do terreno. São as praias do mapa, com Tatajuba separada em duas: os pontos de Nova e de Velha Tatajuba
   são a média dos anúncios do próprio site em cada vila (dez/2026). É referência, não limite oficial: até 1,2 km diz o nome; até 3,5 km, "perto de". */
const VILAS=[['Nova Tatajuba',-2.85465,-40.69618],['Velha Tatajuba (Vila São Francisco)',-2.84892,-40.68073],['Jericoacoara',-2.7955,-40.5125],...PRAIAS.filter(p=>p[0]!=='Tatajuba')];
function vila(T){let b=null;for(const v of VILAS){const q=T.pj([v[2],v[1]]),d=Math.hypot(q[0],q[1]);if(!b||d<b[1])b=[v[0],d]}return b&&b[1]<=3500?(b[1]<=1200?b[0]:'perto de '+b[0]):''}
/* para o toque no mapa: zona do estado e zonas do município num ponto, sem rodar a análise inteira */
async function zonasEm(anel){const T=prepT({anel}),z=await zona(T).catch(()=>null),mun=(await cruza('mun',T).catch(()=>[]))[0]?.p?.n||'',o={mun,est:z&&z.l[0]?z.l[0]:null,loc:[]};
  const arq={'Cruz':'mz_cruz','Acaraú':'mz_acarau','Camocim':'mz_camocim','Barroquinha':'mz_barroquinha'}[mun];
  if(arq)o.loc=(await cruza(arq,T).catch(()=>[])).filter(y=>y.pct>.5&&/amb|sub|zona/.test(y.p.k)).map(y=>({k:y.p.k,n:y.p.n,t:y.p.t||''})).slice(0,3);
  return o}
async function analisa(t){
  const T=prepT(t),{c,pj,m}=T;
  if(T.area<1)throw Error('O contorno do terreno não tem área. Confira o arquivo.');
  const cob=await cruza('strip',T);
  if(!cob.length||cob[0].pct<99)return {T,fora:true};
  const V=await vivo(T);
  if(V.emb){const o=await dado('emb');V.emb.features.push(...o.features.filter(f=>f.properties.o!=='IBAMA'))}
  const [zeec,mata,marin,lpm,rip,auto,anm,prf]=await Promise.all([zona(T),cruza('mata',T),cruza('marinha',T),dado('lpm'),cruza('rip',T,150),cruza('auto',T,500),cruza('anm',T),cruza('praia',T,60)]);
  const ltm=dist(T.m,lpm.features.filter(f=>f.properties.k==='ltm').map(f=>f.geometry.coordinates.map(T.pj)));
  const [at,uc,ti,quil,ass,sig,car,emb,arq,geo,ag,mun,costa]=await Promise.all([cruza('atencao',T).catch(()=>[]),cruza('uc',T),cruza('ti',T,500),cruza('quil',T,500),cruza('assent',T),cruza('sigef',T),cruza(V.car||'car',T),cruza(V.emb||'emb',T,500),cruza('arq',T,500),cruza('geo',T),cruza('agua',T,100),cruza('mun',T),dado('costa')]);
  const mar=dist(m,costa.features.map(f=>f.geometry.coordinates.map(pj)));
  const I=[],add=(s,t,r,d,f,g)=>I.push({s,t,r,d,f,g});
  /* fundiário */
  if(sig.length)add('amb','Dentro de imóvel certificado no Incra',sig.length===1?`${pc(sig[0].pct)} está em uma parcela do SIGEF.`:`O terreno cruza ${sig.length} parcelas do SIGEF.`,
    `<ul>${sig.slice(0,6).map(x=>`<li>${x.p.m?`Matrícula ${esc(x.p.m)}`:'Sem matrícula informada'}, ${x.p.s==='REGISTRADA'?'registrada':'certificada, sem registro'}, aprovada em ${x.p.d} (${pc(x.pct)}). <a target="_blank" rel="noopener" href="https://sigef.incra.gov.br/geo/parcela/detalhe/${encodeURIComponent(x.p.c)}/">Ver no SIGEF</a></li>`).join('')}</ul><p>O vendedor precisa mostrar como o lote dele sai dessa área: desmembramento, título ou cadeia de cessões. Peça a certidão atualizada dessa matrícula.</p>`,'Incra/SIGEF, parcelas aprovadas até abril de 2022','posse');
  else add('ok','Nenhuma parcela do SIGEF no local','Nada encontrado nesta base.','<p>Não quer dizer que a área não tenha dono. Muitos imóveis da região têm matrícula sem georreferenciamento, ou só posse.</p>','Incra/SIGEF, parcelas aprovadas até abril de 2022','posse');
  if(car.length){const gr=car.filter(x=>x.p.a*1e4>T.area*20).length;add('amb',car.length>1?`${car.length} cadastros ambientais sobrepostos`:'Há um cadastro ambiental sobre a área',car.length>1?'Mais de uma pessoa pode estar declarando a mesma terra.':gr?`O cadastro cobre ${nf(car[0].p.a,car[0].p.a<100?1:0)} ha, bem mais que o terreno.`:'Confira se foi feito pelo vendedor.',
    `<ul>${car.slice(0,6).map(x=>`<li>${esc(x.p.c)}: ${nf(x.p.a,2)} ha, ${x.p.s==='PE'?'pendente':'ativo'} (${pc(x.pct)})${x.p.k?`. ${esc(x.p.k)}`:''}</li>`).join('')}</ul><p>O CAR é declarado pelo próprio interessado e não prova posse nem propriedade. Serve para descobrir quem mais diz ocupar a área. <a target="_blank" rel="noopener" href="https://consultapublica.car.gov.br/publico/imoveis/index">Consultar no CAR</a></p>`,V.car?'SICAR, consultado agora':'SICAR via Ibama, junho de 2026','posse')}
  else add('ok','Nenhum cadastro ambiental sobreposto','Nada encontrado nesta base.','<p>Se o imóvel for rural, o CAR é obrigatório e ainda precisa ser feito.</p>',V.car?'SICAR, consultado agora':'SICAR via Ibama, junho de 2026','posse');
  const tr=[...ti.map(x=>({...x,k:'Terra indígena '+x.p.n,e:x.p.f})),...quil.map(x=>({...x,k:'Território quilombola '+x.p.n,e:x.p.f}))],dn=tr.filter(x=>x.pct>0);
  if(dn.length)add('red','Dentro de território tradicional',dn.map(x=>esc(x.k)).join(', ')+'.',`<p>Fase: ${esc(dn[0].e)}. Não avance sem parecer jurídico: a compra pode ser nula.</p>`,'Funai e Incra via Ibama','posse');
  else if(tr.length)add('amb','Território tradicional muito perto',`${esc(tr[0].k)} a ${nf(tr[0].d)} m.`,'<p>Confirme o limite com a Funai ou o Incra antes de fechar.</p>','Funai e Incra via Ibama','posse');
  else add('ok','Fora de terra indígena e quilombola','Nada em um raio de 500 m.','<p>Territórios ainda em estudo podem não aparecer no mapa.</p>','Funai e Incra via Ibama','posse');
  for(const z of at)add('amb','Área com histórico de disputa de terra',esc(z.p.n)+'.',`<p>${esc(z.p.r)}</p>${z.p.d.map(x=>`<p>${esc(x)}</p>`).join('')}<p>${z.p.f.map(f=>lk(f[1],esc(f[0]))).join(' · ')}</p><p class="fonte">${esc(z.p.lim)}</p>`,'Idace, Justiça Federal e imprensa','posse');
  if(ass.length)add('red','Dentro de assentamento rural',esc(ass[0].p.n)+'.','<p>Lotes de reforma agrária têm restrição de venda. Consulte o Incra e um advogado.</p>','Incra via Ibama','posse');
  /* rodovias, aeroporto e parques eólicos: se a camada não carregar, o resto do relatório segue */
  try{const [vias,aer,eol]=await Promise.all([pertoDe('via',T,60),pertoDe('aero',T,5000),pertoDe('eol',T,3000)]),v=vias[0];
    if(v){const est=v.p.j==='e',fx=/DUP|EOD/.test(v.p.s)?30:20;
      add('amb',v.d<=fx?`Terreno na beira da ${v.p.n}`:`${v.p.n} a ${nf(v.d)} m do terreno`,est?`A faixa de domínio vai até ${fx} m de cada lado do eixo da pista. Nela não se constrói.`:'Rodovia federal: o DNIT define a largura da faixa de domínio em cada trecho.',
        `<p>${est?'Rodovia estadual de pista simples tem faixa de domínio de 40 m, 20 m para cada lado do eixo; a de pista dupla, 60 m (Lei estadual 16.847/2019, art. 3º). Alguns trechos têm faixa maior por decreto.':'Peça ao DNIT a largura da faixa de domínio neste trecho.'} Depois da faixa ainda há 15 m em que não se pode construir, que a lei municipal pode reduzir até 5 m (Lei federal 6.766/1979, art. 4º).</p><p>${v.p.st?`O trecho está cadastrado como ${v.p.st}. `:''}O traçado usado aqui vem do cadastro rodoviário e pode estar deslocado alguns metros. Antes de murar ou construir na frente do lote, confirme a faixa com ${est?'a SOP/CE (faixadedominio@sop.ce.gov.br)':'o DNIT'}. Abrir acesso para a rodovia também depende de autorização.</p>`,
        lk('https://www.ce.gov.br/sop/rodovias/faixa-de-dominio/','SOP/CE, faixa de domínio')+' e base rodoviária do DNIT de 2024 e 2025','viz')}
    if(aer[0])add('inf',`${aer[0].p.n} a ${nf(aer[0].d/1000,1)} km`,'Casa baixa raramente é afetada. Prédio, torre ou antena pode precisar de aval da Aeronáutica.',
      `<p>O entorno de aeroporto tem um plano de zona de proteção que limita a altura das construções, mais ainda no prolongamento da pista. A distância acima vai até o ponto de referência do aeroporto.</p><p>Para obra alta, torre, antena ou guindaste, faça a pré-análise gratuita no ${lk('https://aga.decea.mil.br/opea','portal do DECEA')}, com as coordenadas, a altitude do terreno e a altura da obra. Os planos aprovados ficam em ${lk('https://aga.decea.mil.br/planos','aga.decea.mil.br/planos')}.</p>`,'Cadastro de aeródromos públicos e DECEA','viz');
    if(eol.length){const op=eol.filter(x=>x.p.f==='Operação'),e=op[0]||eol[0];
      add('inf',op.length?`Parque eólico ${e.p.n} a cerca de ${nf(Math.max(.1,e.d/1000),1)} km`:`Parque eólico previsto por perto: ${e.p.n}`,eol.length>1?`${eol.length} parques cadastrados a até 3 km.`:'Confira no local a torre mais próxima.',
        `<ul>${eol.slice(0,6).map(x=>`<li>${esc(x.p.n)}: ${x.p.f==='Operação'?'em operação':'outorgado, obra não iniciada'}, ${nf(x.p.mw,1)} MW, a ${nf(x.d/1000,1)} km</li>`).join('')}</ul><p>O cadastro da ANEEL dá um ponto por parque; as torres se espalham por quilômetros em volta dele. Veja no local a distância até a torre mais próxima, o ruído e a sombra das pás. Pergunte também se há cabo, estrada de serviço ou contrato de arrendamento do parque sobre o terreno: isso aparece na matrícula ou no contrato do vendedor.</p>`,
        lk('https://dadosabertos.aneel.gov.br/dataset/siga-sistema-de-informacoes-de-geracao-da-aneel','ANEEL, cadastro de usinas (SIGA)')+' de 01/12/2026','viz')}
  }catch(e){}
  /* ambiental */
  /* a SPU deixou um vazio em frente à vila do Preá: só vale se a praia mais próxima do terreno estiver demarcada */
  let pp=null,pd=1e9;for(const f of costa.features){const l=f.geometry.coordinates.map(pj);for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],x=b[0]-a[0],y=b[1]-a[1],q=x*x+y*y,k=q?Math.max(0,Math.min(1,-(a[0]*x+a[1]*y)/q)):0,z=[a[0]+k*x,a[1]+k*y],h=Math.hypot(...z);if(h<pd){pd=h;pp=z}}}
  let dl=1e9;for(const f of lpm.features)if(f.properties.k==='lpm'){const l=f.geometry.coordinates.map(pj);for(let i=1;i<l.length;i++)dl=Math.min(dl,dps(pp,l[i-1],l[i]))}
  const mc=dl<150||marin.length>0;
  const SF='SPU, trecho Guriú a Preá, aprovado em 17/01/2019',REG='<p>Dá para construir em terreno de marinha se o imóvel estiver regular na SPU. O <strong>aforamento</strong> é o regime mais firme. A <strong>ocupação</strong> é precária: a União pode cancelar, e a lei não aceita inscrição de quem ocupou depois de 10/06/2014 nem em área de preservação ou praia (Lei 9.636/1998, arts. 7º e 9º).</p>';
  if(marin.length)add('amb','Dentro de terreno de marinha',`${pc(marin[0].pct)} está na faixa da União já demarcada pela SPU.`,REG+'<p>Antes de pagar, peça o número do RIP, a certidão de situação e a autorização de transferência (CAT). Sem RIP, trate como risco grave.</p>',SF,'spu');
  else if(mc)add(ltm<60?'amb':'ok',ltm<60?'Colado no terreno de marinha':'Fora do terreno de marinha demarcado',`A linha da SPU está traçada aqui e passa a ${nf(ltm)} m.`,'<p>O traçado oficial tem margem de erro. Se o terreno encosta nele, peça a declaração de domínio.</p>',SF,'spu');
  else add('na','Linha da SPU não encontrada neste trecho','A base pública só traz demarcação do Guriú ao Preá, menos a frente da vila do Preá.',(mun[0]?.p.n==='Camocim'?'<p>Em Camocim pode haver demarcação mais nova que a base pública, inclusive em Tatajuba e na beira-mar da sede. Confirme na SPU antes de concluir que não há.</p>':'')+'<p>Sem linha demarcada, a faixa de 33 m continua possível e pode ser traçada depois. A resposta oficial é a declaração de domínio.</p>'+REG,'SPU, camadas de 12/11/2026','spu');
  if(prf.length)add(prf[0].pct>0?'red':'amb',prf[0].pct>0?'Em praia federal demarcada':'Ao lado de praia federal demarcada',prf[0].pct>0?`${pc(prf[0].pct)} está na faixa de praia da União.`:`A faixa de praia da União passa a ${nf(prf[0].d)} m.`,'<p>Praia é bem de uso comum. Não pode ser vendida nem cercada, e obra ali depende de autorização específica da SPU.</p>','SPU, praia da comunidade Xavier, Camocim, camada de 04/11/2026','spu');
  if(rip.length)add('amb','Imóvel da União cadastrado ao lado',`${rip.length===1?'Um registro':rip.length+' registros'} da SPU a menos de 150 m.`,`<ul>${rip.slice(0,5).map(x=>`<li>RIP ${esc(x.p.r)}, ${esc(x.p.c.toLowerCase())}, ${esc(x.p.u.toLowerCase())}, a ${nf(x.d)} m</li>`).join('')}</ul><p>A posição desses registros costuma ser aproximada. Pergunte ao vendedor se o terreno tem RIP.</p>`,'SPU, novembro de 2026','spu');
  if(anm.length)add('amb','Processo de mineração sobre a área',`${anm.length===1?'Há um pedido':'Há '+anm.length+' pedidos'} na ANM.`,`<ul>${anm.slice(0,5).map(x=>`<li>${esc(x.p.p)}: ${esc(x.p.s||'substância não informada')}, ${esc(x.p.f.toLowerCase())}</li>`).join('')}</ul><p>É comum no litoral e raramente impede a compra, mas o titular pode ter direito de pesquisar ou explorar o subsolo.</p>`,'ANM via Ibama','posse');
  if(auto.length)add('amb','Multas ambientais por perto',`${auto.length===1?'Uma autuação':auto.length+' autuações'} em um raio de 500 m.`,`<ul>${auto.slice(0,6).map(x=>`<li>${esc(x.p.o)}, ${esc(x.p.d||'sem data')}: ${esc((x.p.t||'').toLowerCase())}${x.d>1?`, a ${nf(x.d)} m`:''}</li>`).join('')}</ul><p>Mostra o tipo de problema que os fiscais encontram na vizinhança. A posição é a informada no auto e pode ser imprecisa.</p>`,'Semace, 2012 a 2023, e ICMBio, 2026','amb');
  if(mar<33)add('red','Na faixa da praia',`Cerca de ${nf(mar)} m da linha de costa.`,'<p>É provável que haja terreno de marinha, da União, e a faixa livre de 33 m do zoneamento costeiro. Só a SPU confirma o limite.</p>','Linha de costa do IBGE, aproximada','spu');
  else if(mar<=300)add('amb','Perto do mar',`Cerca de ${nf(Math.round(mar/5)*5)} m da linha de costa.`,'<p>A menos de 300 m da preamar pode haver área de preservação em restinga (Conama 303/2002). Peça também a consulta de terreno de marinha na SPU. A distância é aproximada, porque a praia muda.</p>','Linha de costa do IBGE, aproximada','spu');
  else add('ok','A mais de 300 m do mar',`Cerca de ${nf(Math.round(mar/10)*10)} m da linha de costa.`,'<p>Terreno de marinha também existe em margens de rios e gamboas com maré. Se houver uma por perto, consulte a SPU.</p>','Linha de costa do IBGE, aproximada','spu');
  const PI=uc.filter(x=>x.p.g==='Proteção Integral'),US=uc.filter(x=>x.p.g!=='Proteção Integral');
  if(PI.length)add('red','Dentro de unidade de proteção integral',PI.map(x=>esc(x.p.n)).join(', ')+'.','<p>Nessas áreas não se pode construir para uso privado. Consulte o órgão gestor e um advogado.</p>','MMA/CNUC, agosto de 2026','amb');
  if(US.length)add('amb','Dentro de área de proteção ambiental',US.map(x=>esc(x.p.n)).join(', ')+'.',US.map(x=>`<p>${esc(x.p.ato)}. Esfera ${esc(x.p.e.toLowerCase())}, plano de manejo: ${esc(x.p.pm.toLowerCase())}. Gestor: ${esc(x.p.org)}.</p>`).join('')+'<p>Em geral admite construção, com regras próprias. Peça ao gestor o que é permitido neste ponto.</p>','MMA/CNUC, agosto de 2026','amb');
  if(!uc.length)add('ok','Fora de unidade de conservação','Nada encontrado nesta base.','<p>A zona de amortecimento, em volta do Parque de Jericoacoara, não está neste mapa e pode ter exigências.</p>','MMA/CNUC, agosto de 2026','amb');
  const M=await munic(T,mun[0]?.p.n||'',mar),mb=M.mb;I.push(...M);
  const ZF='ZEEC, Sema/CE, arquivos de julho de 2024 e novembro de 2022',zl=zeec.l.filter(x=>x.p>=.5),zp=zl.filter(x=>x.c==='p'),zr=zl.filter(x=>x.c==='r'||x.c==='a'),soma=a=>Math.min(100,a.reduce((q,x)=>q+x.p,0)),lis=a=>`<ul>${a.map(x=>`<li>${pc(x.p)}: ${esc(x.n)}${x.k[1]===':'?'':` (${x.k})`}</li>`).join('')}</ul>`;
  const ZN=mb==='pdf'?'<p>Aqui existe zoneamento municipal mais detalhado, que é o que deve ser consultado primeiro. O mapa do estado fica como alerta até a prefeitura informar a subzona.</p>':'<p>Não encontrei zoneamento ambiental municipal neste ponto, então vale o mapa do estado.</p><p>O mapa não é a última palavra. A lei usa o plano diretor para dizer o que é área urbana, e o licenciamento pode adotar um estudo mais detalhado (Lei 19.294/2025, art. 24, §§ 5º e 9º). Nenhum dos dois libera a obra sozinho: peça a resposta por escrito do órgão ambiental.</p>';
  const DV='<p>O mapa do município vem primeiro na análise. O do estado serve de contraprova. Duna, mangue e margem de rio protegidos pelo Código Florestal continuam protegidos em qualquer mapa, então peça que a declaração do município trate dessa divergência.</p>';
  if(mb==='ok'&&soma(zp)>=1)add('amb','Mapa do estado diverge do municipal',`O municipal é favorável, mas o ZEEC marca ${zp.map(x=>x.n).join(', ')}.`,lis(zl)+DV+(mun[0]?.p.n==='Barroquinha'?'<p><strong>Em Barroquinha, o novo zoneamento municipal ainda aguardava sanção.</strong> Até a publicação, não conte com ele para fechar negócio.</p>':''),ZF,'amb');
  else if(mb&&mb!=='pdf')add(zp.length||zr.length?'inf':'ok','ZEEC do estado, como contraprova',zl.length?cap(zl.map(x=>x.n).join(', '))+'.':'Sem dado neste ponto.',lis(zl)+DV,ZF,'amb');
  else if(zp.length)add(soma(zp)>=5?'red':'amb',soma(zp)>=5?'Em zona de preservação do ZEEC':'Encosta em zona de preservação do ZEEC',`${pc(soma(zp))} está em ${zp.map(x=>x.n).join(', ')}.`,lis(zl)+'<p>É área de preservação. Em regra, não se pode construir casa, pousada nem lotear: o uso segue o Código Florestal, que só admite exceções.</p>'+ZN,ZF,'amb');
  else if(zr.length)add('amb',zr.every(x=>x.c==='a')?'Água no mapa do ZEEC':'Em zona de uso restrito do ZEEC',`${pc(soma(zr))} está em ${zr.map(x=>x.c==='a'?'área de '+x.n:x.n).join(', ')}.`,lis(zl)+'<p>Construir pode ser possível, mas com limites e estudo ambiental. Não conte com o aproveitamento normal do lote antes da consulta.</p>'+ZN,ZF,'amb');
  else if(zeec.tot>=90)add('ok','Em zona de uso sustentável do ZEEC',`${cap(zl.map(x=>x.n).join(', '))}.`,lis(zl)+'<p>É a zona mais favorável do estado. Ainda valem o plano diretor e o licenciamento.</p>',ZF,'amb');
  else add('na','ZEEC sem dado neste ponto','O mapa do estado não cobre todo o terreno.','<p>Peça a consulta à Sema ou à Semace.</p>',ZF,'amb');
  if(zeec.fp>0&&zeec.fp<33)add('amb','Dentro da faixa livre de 33 m da praia',`O limite da praia no ZEEC passa a ${nf(zeec.fp)} m.`,'<p>A lei estadual reserva 33 m sem construção, contados do limite superior da faixa de praia (Lei 19.294/2025, art. 26).</p>',ZF,'amb');
  const gv=geo.filter(x=>x.pct>=1);
  if(zeec.tot>=90);else if(gv.length)add('amb',gv.some(x=>x.p.k==='dunas')?'Mapeado como região de dunas':'Terreno de ambiente sensível',gv.map(x=>`${pc(x.pct)} em ${GEO[x.p.k]}`).join(', ')+'.','<p>O mapa do IBGE é regional, na escala 1:250.000: vilas inteiras aparecem como dunas. Serve de alerta, não de prova. Um laudo no local mostra se há duna, restinga, mangue ou apicum protegidos por lei.</p>','IBGE, geomorfologia 1:250.000','amb');
  else add('ok','Fora das dunas mapeadas','Nada no mapa regional do IBGE.','<p>A escala é 1:250.000 e não enxerga dunas pequenas. Confirme no local.</p>','IBGE, geomorfologia 1:250.000','amb');
  const ed=emb.filter(x=>x.pct>0);
  const le=a=>`<ul>${a.slice(0,5).map(x=>`<li>${esc(x.p.o)}, termo ${esc(x.p.n.trim())}, ${x.p.d||'sem data'}${x.p.p?`, processo ${esc(x.p.p)}`:''}${x.d?`, a ${nf(x.d)} m`:''}</li>`).join('')}</ul>`;
  if(ed.length)add('red','Área embargada',`${ed.length===1?'Um embargo ambiental atinge':ed.length+' embargos ambientais atingem'} o terreno.`,le(ed)+'<p>Peça o processo e a situação atual antes de qualquer pagamento.</p>',(V.emb?'Ibama, consultado agora':'Ibama, novembro de 2026')+', ICMBio e Semace (2012 a 2023)','amb');
  else if(emb.length)add('amb','Embargo ambiental na vizinhança',`O mais próximo fica a ${nf(emb[0].d)} m.`,le(emb)+'<p>Não atinge o terreno, mas mostra fiscalização ativa por perto.</p>',(V.emb?'Ibama, consultado agora':'Ibama, novembro de 2026')+', ICMBio e Semace (2012 a 2023)','amb');
  else add('ok','Sem embargo no terreno ou perto','Nada em um raio de 500 m.','<p>Embargos da prefeitura e da Semace depois de 2023 não estão nesta base.</p>',(V.emb?'Ibama, consultado agora':'Ibama, novembro de 2026')+', ICMBio e Semace (2012 a 2023)','amb');
  if(ag.length)add('amb','Lagoa ou açude ao lado',ag[0].d?`${esc(ag[0].p.n||'Corpo d’água')} a ${nf(ag[0].d)} m.`:'O terreno toca um corpo d’água.','<p>Margens de lagoas e rios têm faixa de preservação. A largura depende do tamanho e de a área ser urbana ou rural.</p>','DNIT via Ibama','amb');
  const mt=mata.reduce((a,x)=>a+x.pct,0);
  if(mt>=1)add('amb','Na área da Lei da Mata Atlântica',`${pc(Math.min(100,mt))} está no mapa oficial da lei.`,'<p>Isso não impede a compra. Se houver vegetação nativa, como restinga, cortar exige autorização e pode ser proibido, conforme o estado da mata. O mapa é regional, na escala 1:250.000, e cobre a maior parte deste litoral.</p>','IBGE, Lei 11.428/2006, versão de 2026','amb');
  else add('ok','Fora da área da Lei da Mata Atlântica','Nada no mapa oficial da lei.','<p>O corte de vegetação nativa pode precisar de autorização mesmo fora dessa área.</p>','IBGE, Lei 11.428/2006, versão de 2026','amb');
  if(arq.length)add('amb',arq.some(x=>x.pct>0)?'Sítio arqueológico no terreno':'Sítio arqueológico por perto',`${esc(arq[0].p.n)}${arq[0].d?`, a ${nf(arq[0].d)} m`:''}.`,'<p>Obras podem exigir consulta ao Iphan.</p>','Iphan via Ibama','amb');
  return {T,I,mun:mun[0]?.p.n||'',mar,mc,mb,marin:marin.length>0,ltm,car:car.map(x=>x.p.c)}}

const NA=[
 ['Títulos e posses no Idace','A malha fundiária do estado é consultada na plataforma Terra.CE.','https://www.idace.ce.gov.br/','Site do Idace'],
 ['Matrícula, ônus e penhoras','Só a certidão do cartório mostra o dono e as dívidas do imóvel.','https://ridigital.org.br/','Pedir certidão']];

/* ---------- regras municipais, lidas das leis publicadas pelas prefeituras ---------- */
const lk=(u,t)=>`<a target="_blank" rel="noopener" href="${u}">${t}</a>`;
const tab=(h,l)=>`<div class="rg"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${l.map(q=>`<tr>${q.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`;
const TB=['Zona','Lote mínimo','Ocupação','Altura máxima'];
const BQ={'ZUU Especial':['125 m²','90%','4 pavimentos, 16 m'],'ZUU Alto':['125 m² (250 m² em Curimãs)','90% (50% em Curimãs)','4 pavimentos, 15 m (2 e 11 m em Curimãs)'],'ZUU Baixo':['125 m² (800 m² em Curimãs)','90% (40% em Curimãs)','3 pavimentos, 12 m (1 e 7 m em Curimãs)'],'ZIT Restrito':['3.000 m²','25%','2 pavimentos, 9 m'],'ZIT Baixo':['360 m²','60%','2 pavimentos, 9 m'],'ZIT Médio':['1.000 m²','40%','2 pavimentos, 9 m'],'ZUM':['800 m²','40%','2 pavimentos, 9 m']};
const BQN={ZUU:'urbana',ZIT:'de interesse turístico',ZUM:'de usos múltiplos',ZUAA:'agrícola e ambiental'};
async function munic(T,m,mar){const I=[],add=(s,t,r,d,f)=>I.push({s,t,r,d,f,g:'mun'});I.mb=null;if(!m)return I;
  const Z=MZ[m]?await cruza(MZ[m],T):[],por=k=>{const o={};Z.filter(x=>x.p.k===k).forEach(x=>o[x.p.n]=(o[x.p.n]||0)+x.pct);return Object.entries(o).filter(x=>x[1]>=.5).sort((a,b)=>b[1]-a[1])};
  const amb=por('amb'),L=a=>`<ul>${a.map(x=>`<li>${pc(x[1])}: ${esc(x[0].charAt(0).toLowerCase()+x[0].slice(1))}</li>`).join('')}</ul>`,cl=n=>mzCor({k:'amb',n}),pr=amb.filter(x=>cl(x[0])===ZCOR.p),rs=amb.filter(x=>[ZCOR.r,ZCOR.a].includes(cl(x[0]))),sm=a=>Math.min(100,a.reduce((q,x)=>q+x[1],0));
  const ambiente=(f,extra)=>{if(sm(amb)<90)return;I.mb=pr.length&&sm(pr)>=5?'red':pr.length||rs.length?'amb':'ok';if(pr.length)add(sm(pr)>=5?'red':'amb','Preservação no zoneamento municipal',`${pc(sm(pr))} está em área de preservação.`,L(amb)+extra,f);else if(rs.length)add('amb','Uso restrito no zoneamento municipal',`${pc(sm(rs))} pede estudo ambiental.`,L(amb)+extra,f);else add('ok','Zoneamento ambiental municipal favorável',cap(amb[0][0].toLowerCase())+'.',L(amb)+extra,f);I[I.length-1].g='amb'};
  if(m==='Cruz'){
    ambiente('Prefeitura de Cruz, Lei 782/2022',`<p>É o zoneamento ambiental do município, na escala 1:120.000. ${lk('https://prefeitura.cruz.ce.gov.br/leis/lei-782-2022-anexos/','Arquivos oficiais')}</p>`);
    const u=por('urb'),e=por('exp'),fp=lk('/app/leis/cruz-lei-651-2019-perimetro-urbano.pdf','Lei 651/2019')+', Prefeitura de Cruz';
    if(sm(u)>=50)add('ok','Em área urbana de Cruz',`Perímetro de ${esc(u[0][0])}.`,'<p>Ser urbano permite lotear, mas não afasta regra ambiental nem resolve a posse.</p>',fp);
    else if(sm(u)+sm(e)>=50)add('ok','Em área de expansão urbana de Cruz',`Perímetro de ${esc((e[0]||u[0])[0])}.`,'<p>A área pode ser urbanizada. Confirme as condições na prefeitura.</p>',fp);
    else if(u.length||e.length)add('amb','Só parte em área urbana',`${pc(sm([...u,...e]))} está no perímetro urbano ou de expansão.`,'<p>O resto segue regra rural. Peça a certidão de perímetro urbano.</p>',fp);
    else add('amb','Fora do perímetro urbano de Preá e Caiçara','Pode ser área rural.','<p>Lote rural precisa ter ao menos o módulo mínimo do Incra. O perímetro da sede de Cruz não está neste mapa: confirme com a certidão.</p>',fp);
    const zn=por('zona'),ZN={ZETPR:'beira-mar: lote de 125 m², 2 pavimentos e 7,5 m',"ZUT II":'turística II: lote de 125 m², ocupação de 60% a 80%, 2 pavimentos e 7,5 m',"ZUT I":'turística I: 2 pavimentos; até 4 e 13,5 m para hospedagem em lote de 1.000 m² ou prédio em 5.000 m²',ZRBD:'residencial de baixa densidade: lote de 125 m², ocupação de 60% a 70%, 2 pavimentos e 7,5 m',ZNAU:'natural de uso admissível: lote de 375 m², ocupação de 50%, 2 pavimentos e 7,5 m; alvará só com licença ambiental',ZUM:'uso múltiplo: moradia, comércio, serviços e indústria de médio porte não poluente',CV:'centro de vizinhança: moradia, comércio e serviços'};
    if(zn.length)add('inf','Zona provável na lei do Preá: '+zn.slice(0,3).map(z=>z[0]).join(', '),zn.length>1?'O terreno pega mais de uma zona.':cap(ZN[zn[0][0]])+'.',`<ul>${zn.map(z=>`<li>${pc(z[1])}: ${esc(z[0])}, ${ZN[z[0]]}.</li>`).join('')}</ul><p>O mapa oficial das zonas é uma imagem sem coordenadas. Ele foi encaixado no perímetro urbano da Lei 651/2019, com erro de 20 a 40 m. A menos de 60 m do limite entre duas zonas, só a prefeitura responde.</p>`,lk('/app/leis/cruz-lei-761-2022-alta-resolucao.pdf','Lei 761/2022, anexo V')+', Prefeitura de Cruz');
    add('inf','O que Cruz permite no Preá e em Caiçara','Em geral, 2 pavimentos e 7,5 m de altura.',tab(TB,[['Beira-mar (ZETPR)','125 m²','80% em lote pequeno, 30% acima de 500 m²','2 pavimentos, 7,5 m'],['Turística II (ZUT II), centro e praia','125 m²','60% a 80%','2 pavimentos, 7,5 m'],['Turística I (ZUT I), sudoeste do Preá','125 m²','50% a 80%','2 pavimentos; até 4 e 13,5 m em hospedagem (lote de 1.000 m²) ou prédio (5.000 m²)'],['Residencial (ZRBD)','125 m²','60% a 70%','2 pavimentos, 7,5 m'],['Natural (ZNAU), junto ao riacho','375 m²','50%','2 pavimentos, 7,5 m; 10,5 m com palha']])+`<p>Recuo de frente de 3 m na maioria dos casos, e 5 m em lotes grandes. ${lk('/app/dados/mapa-prea-2022.jpg','Ver o mapa oficial das zonas')}. Na ZUT II, o quadro não traz índice para hospedagem em lote acima de 500 m²: pergunte antes de projetar pousada.</p>`,`${lk('https://drive.google.com/file/d/10rdBCh2sBxmSskCgL0FiEcjieZyoDrDS/view','Lei 761/2022')} e ${lk('https://drive.google.com/file/d/1cbrlXI272ohACWyA5DJKm60T3GqYH0Ex/view','Lei 776/2022')}, Prefeitura de Cruz`)}
  else if(m==='Acaraú'){const u=por('urb'),e=por('exp'),z=por('zeea'),fl='https://www.acarau.ce.gov.br/leis.php?id=';
    if(sm(u)>=50)add('ok','Em zona urbana de Acaraú',`Unidade de vizinhança ${esc(u[0][0])}.`,`<p>A lei de junho de 2026 refez os limites urbanos com coordenadas. Ser urbano permite lotear, mas não afasta regra ambiental.</p>`,lk(fl+'2790','Lei 2.172/2026')+', Prefeitura de Acaraú');
    else if(sm(u)+sm(e)>=50)add('ok','Em zona de expansão urbana de Acaraú',`Localidade ${esc((e[0]||u[0])[0])}.`,'<p>A área pode ser urbanizada, em geral depois de receber rua, água e energia. Confirme as condições na prefeitura.</p>',lk(fl+'2790','Lei 2.172/2026')+', Prefeitura de Acaraú');
    else if(u.length||e.length)add('amb','Só parte em zona urbana',`${pc(sm([...u,...e]))} está em zona urbana ou de expansão.`,'<p>O resto segue regra rural. Peça a certidão de perímetro urbano.</p>',lk(fl+'2790','Lei 2.172/2026')+', Prefeitura de Acaraú');
    else add('amb','Fora da zona urbana que encontrei na lei','Pode ser área rural.','<p>Lote rural precisa ter ao menos o módulo mínimo do Incra. Alguns bairros da sede não puderam ser lidos na lei: confirme com a certidão de perímetro urbano.</p>',lk(fl+'2790','Lei 2.172/2026')+', Prefeitura de Acaraú');
    const sb=por('sub'),nz=k=>k[1]===':'?k.slice(2):(ZE[k]||[0,k])[1],ps=sb.filter(x=>zc(x[0])==='p'),qs=sb.filter(x=>/[ra]/.test(zc(x[0])));
    if(sm(sb)>=90){I.mb=sm(ps)>=5?'red':ps.length||qs.length?'amb':'ok';const ls=`<ul>${sb.map(x=>`<li>${pc(x[1])}: ${esc(nz(x[0]))}${x[0][1]===':'?'':` (${x[0]})`}</li>`).join('')}</ul><p>Lido do mapa oficial da lei, na escala 1:25.000. Perto do limite entre duas zonas, só a SEMMA de Acaraú confirma. ${lk('/app/leis/acarau-lei-2018-2023-zoneamento-ambiental.pdf#page=27','Ver o mapa')}</p>`,fz=lk('/app/leis/acarau-lei-2018-2023-zoneamento-ambiental.pdf','Lei 2.018/2023')+' (ZEEA), Prefeitura de Acaraú';
      if(ps.length)add(sm(ps)>=5?'red':'amb','Preservação no zoneamento municipal',`${pc(sm(ps))} está em ${ps.map(x=>nz(x[0])).join(', ')}.`,ls,fz);
      else if(qs.length)add('amb','Uso restrito no zoneamento municipal',`${pc(sm(qs))} está em ${qs.map(x=>nz(x[0])).join(', ')}.`,ls,fz);
      else add('ok','Zoneamento ambiental municipal favorável',cap(sb.map(x=>nz(x[0])).join(', '))+'.',ls,fz);I[I.length-1].g='amb'}
    else if(z.length){I.mb='pdf';add('amb','Só parte no mapa ambiental municipal','O terreno passa do limite do zoneamento da Barrinha.','<p>Peça à SEMMA de Acaraú a resposta para a área toda.</p>',lk('/app/leis/acarau-lei-2018-2023-zoneamento-ambiental.pdf','Lei 2.018/2023')+' (ZEEA), Prefeitura de Acaraú');I[I.length-1].g='amb'}
    add('inf','O que Acaraú permite na faixa de praia','A altura aumenta com a distância do mar.',tab(['Distância do limite do terreno de marinha','Altura máxima'],[['Até 100 m','2 pavimentos, 6 m'],['100 a 250 m','3 pavimentos, 9 m'],['250 a 500 m','4 pavimentos, 12 m'],['Mais de 500 m','6 pavimentos, 18 m']])+'<p>Casa: ocupação de 30% e 60% de área permeável. Hospedagem e outros usos: 40% e 40%. Recuos: 5 m na frente, 3 m nas laterais e no fundo. Vale da Barrinha ao Castelhano e em toda a costa.</p><p>Há uma proposta de 2023 só para a Barrinha, com 2 pavimentos e 7,5 m. É versão preliminar e não achei lei que a aprove.</p>',lk(fl+'1450','Lei 1.412/2011, art. 24 e anexo VI')+', Prefeitura de Acaraú')}
  else if(m==='Barroquinha'){const u=por('urb'),dr='https://drive.google.com/drive/folders/1Vx5eLYpxifvbroDxW_PvZ4HoVj-5xcjn';
    const av='<p>O novo Plano Diretor foi aprovado pela Câmara em 04/12/2026 e, na última consulta, aguardava sanção. Até a publicação, o plano em vigor é o de 2010 ('+lk('/app/leis/barroquinha-lei-343.pdf','Lei 343/2010')+' e '+lk('/app/leis/barroquinha-lei-303.pdf','Lei 303/2009')+').</p>',fo=lk(dr,'Pasta pública do Plano Diretor')+', Prefeitura de Barroquinha, dezembro de 2026';
    ambiente(fo,av);
    if(u.length){const g=u[0][0].split(' ')[0],lin=u.filter(x=>BQ[x[0]]).map(x=>[x[0],...BQ[x[0]]]);add(g==='ZUAA'?'amb':'inf',`Zona ${BQN[g]} no novo Plano Diretor`,g==='ZUAA'?'Lote mínimo de 40.000 m².':`${pc(u[0][1])} em ${esc(u[0][0])}.`,(lin.length?tab(TB,lin):'')+'<p>Índices para casa. Condomínio, pousada e outros usos têm quadros próprios na pasta.</p>'+av,fo)}}
  else if(m==='Camocim'){const u=por('urb');
    if(sm(u)>=50)add('ok','Na área urbana de Tatajuba','Dentro do perímetro do distrito criado em 2025.','<p>Ser urbano não resolve a posse nem a regra ambiental. Em Tatajuba, confira também a titulação do Idace.</p>',lk('https://camocim.ce.gov.br/wp-content/uploads/2025/11/LEI-MUNICIPAL-No-1716-2025-TATAJUBA-completo.pdf','Lei 1.716/2025')+', Prefeitura de Camocim');
    else add('na','Perímetro urbano a confirmar','Está fora da área urbana de Tatajuba. Guriú, Maceió e Moréias têm perímetro próprio.',`<p>Os mapas dessas vilas foram publicados sem coordenadas. Peça a certidão à prefeitura. ${lk('/app/dados/mapa-guriu-2011.jpg','Ver o mapa de Guriú')}</p>`,lk('/app/leis/camocim-lei-1163-2011-perimetro-urbano.pdf','Lei 1.163/2011')+', Prefeitura de Camocim');
    const tt=sm(u)>=50,gu=!tt&&T.c[0]>-40.64,bx='2 pavimentos, 7,5\u00a0m',h=tt?bx:'4 pavimentos',hz=tt||gu?bx:'3 pavimentos (2 em Maceió)';
    add('inf',`O que Camocim permite${tt?' em Tatajuba':gu?' em Guriú':''}`,tt?'Até 2 pavimentos e 7,5\u00a0m de altura.':'Altura e lote mudam conforme a zona.',tab(TB,[['Baixa densidade (ZBD)','250\u00a0m²; pousada 300\u00a0m²','50%',h],['Média densidade (ZMD)','125\u00a0m²; pousada 250\u00a0m²','50% casa, 60% outros',h],...(gu?[]:[['Interesse turístico (ZEIT)','casa 400\u00a0m² (1.000\u00a0m² a mais de 3 km da vila); pousada 800\u00a0m²','30% casa, 40% pousada',hz]])])+`<p>Área permeável: 30% na ZBD, 20% na ZMD e 50% na ZEIT (40% para pousada). Recuos na ZEIT: 5\u00a0m na frente, 5\u00a0m no fundo (3\u00a0m para pousada) e 3\u00a0m nas laterais. Casas em conjunto na ZEIT: 200\u00a0m² por unidade.</p>${tt||gu?`<p>${lk(tt?'/app/dados/mapa-tatajuba-2011.jpg':'/app/dados/mapa-guriu-2011.jpg','Ver o mapa oficial das zonas')}. Ele não tem coordenadas, então só a prefeitura confirma a zona do lote.</p>`:''}<p>O Plano Diretor de 2011 segue em vigor, com revisão aberta desde 2024.</p>`,`${lk('/app/leis/camocim-lei-1164-2011-uso-e-ocupacao-parte-2.pdf','Lei 1.164/2011, anexo IX')} e ${lk('/app/leis/camocim-lei-1541-2021.pdf','Lei 1.541/2021')}, Prefeitura de Camocim`)}
  else if(m==='Itarema')add('inf','O que Itarema permite pelo plano de 2023','Na zona turística da praia do Guajiru, 1 pavimento; mais que isso só com outorga paga ao município.',tab(TB,[['Turística 1 (ZEIT 1), mais perto do mar','360 m², testada de 12 m','50%','1 pavimento; até 2 com outorga'],['Turística 2 (ZEIT 2), mais longe do mar','360 m², testada de 12 m','50%','1 pavimento; até 3 com outorga'],['Interesse ecológico (ZEIE)','360 m², testada de 12 m','30%','2 pavimentos'],['Eixo turístico e ambiental (EDETA)','360 m², testada de 12 m','50%','2 pavimentos']])+`<p>Nas zonas turísticas: recuo de 4 m na frente, 2,5 m em cada lateral e 3 m no fundo; 30% do lote permeável. A lei marca os pavimentos extras como “sob análise”: dependem de aprovação e de contrapartida.</p><p>O plano de 2023 pôs a praia do Guajiru no perímetro urbano e mantém parte da ilha como macrozona de proteção ambiental, onde vale o ZEEC do estado. O mapa das zonas está nos ${lk('/app/leis/itarema-lc-891-2023-anexos.pdf','anexos da lei')}; o app ainda não lê esse mapa, então confira nele em que zona o terreno cai.</p>`,`${lk('/app/leis/itarema-lc-891-2023-plano-diretor.pdf','Lei Complementar 891/2023')}, art. 34 e anexo XX, Prefeitura de Itarema`);
  else if(m==='Amontada')add('inf','O que Amontada permite em Icaraizinho','Até 4 pavimentos.',tab(TB,[['Baixa densidade (ZBD): praia leste e entorno','250 m²; pousada 300 m²','50%','4 pavimentos'],['Média densidade (ZMD): centro da vila','125 m²; pousada 250 m²','50% casa, 60% outros','4 pavimentos']])+`<p>Recuos na baixa densidade: 1,5 m nas laterais e no fundo. Fora do perímetro urbano, a regra é rural. ${lk('/app/dados/mapa-icarai-2009.jpg','Ver o mapa oficial de Icaraí')}, de 2009, revisto em 2010.</p>`,`${lk('https://camaraamontada.ce.gov.br/leis/958','Lei 830/2009')} e ${lk('https://camaraamontada.ce.gov.br/leis/1000','Lei 872/2010')}, Câmara de Amontada`);
  else add('na',`Zoneamento de ${esc(m)} ainda não incluído`,'Consulte a prefeitura.','<p>Este município está fora das praias em que a Terra Ventos atua.</p>','');
  return I}

const IC={red:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 2h8l6 6v8l-6 6H8l-6-6V8z"/><path d="M12 7v6M12 16.6v.4" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>',amb:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5 23 21.5H1z"/><path d="M12 9.5v5M12 18v.3" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>',ok:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="m7.5 12.3 3 3 6-6.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',inf:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7.2v.3" stroke-linecap="round"/></svg>',na:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10" stroke-dasharray="3.4 3"/><path d="M8 12h8" stroke-linecap="round"/></svg>'};
const ST={red:'Alerta',amb:'Atenção',ok:'Sem registro',inf:'Regra',na:'Falta verificar'};
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const item=x=>`<details class="it"${x.k!=null?` id="it${x.k}"`:''}><summary><i class="s-${x.s}" role="img" aria-label="${ST[x.s]}">${IC[x.s]}</i><div><b>${x.t}</b><span>${cap(x.r)}</span></div></summary><div class="d">${x.d}${x.f?`<p class="fonte">Fonte: ${x.f}</p>`:''}</div></details>`;

function docs(tipo,R){const h=k=>R.I.some(i=>i.s!=='ok'&&k.test(i.t)),l=[];
  l.push(['Planta e memorial com ART ou TRT','Assinados por profissional, com coordenadas SIRGAS 2000.']);
  if(tipo!=='posse')l.push(['Certidão de inteiro teor da matrícula, com ônus e ações','Emitida há menos de 30 dias.']);
  if(tipo!=='matricula'){l.push(['Cadeia da posse completa','Todas as cessões, da primeira até o vendedor, com firma reconhecida.'],['Declaração dos vizinhos confrontantes','Confirma os limites e que não há disputa.'],['Provas de ocupação','IPTU ou ITR, conta de luz, fotos antigas, cercas.'],['Certidão do Idace','Diz se a área é do Estado, titulada ou devoluta.'],['Busca no cartório de imóveis','Para saber se alguém tem matrícula sobre a área.'])}
  if(h(/SIGEF|Incra/))l.push(['Certidão da matrícula-mãe apontada no SIGEF','E o documento que liga o lote a ela.']);
  if(h(/proteção|dunas|sensível|mar|praia|Lagoa/))l.push(['Consulta ambiental na Semace','Pergunte por escrito se o ponto é edificável.']);
  l.push(['Certidão de protesto do vendedor','No cartório de protesto ou no site do CENPROT.']);
  return l}

/* certidões de quem vende: a mesma lista usada nas due diligences feitas por advogado */
const CERT=[
 ['Justiça',[
  ['TJCE: ações cíveis e criminais','1º e 2º graus.','https://sirece.tjce.jus.br/sirece-web/nova/solicitacao.jsf'],
  ['TJCE: ações possessórias e petitórias','É outra certidão, no mesmo site. Mostra briga por posse ou propriedade.','https://sirece.tjce.jus.br/sirece-web/nova/solicitacao.jsf'],
  ['Justiça Federal: cível e criminal','Certidão unificada. Marque a 5ª Região.','https://certidao-unificada.cjf.jus.br/'],
  ['TRT7: ações trabalhistas','Processos no Ceará.','https://pje.trt7.jus.br/certidoes/trabalhista/emissao'],
  ['TST: débitos trabalhistas','Dívidas já reconhecidas, em todo o país.','https://www.tst.jus.br/certidao1']]],
 ['Ministério Público',[
  ['MPCE: procedimentos estaduais','Investigações que ainda não viraram processo.','https://www.mpce.mp.br/servicos/consulta_processos/servicos-saj-mp/certidao-extrajudicial/'],
  ['MPF: procedimentos federais','Inclui questões ambientais e de terras da União.','https://aplicativos.mpf.mp.br/ouvidoria/app/cidadao/certidao']]],
 ['Impostos',[
  ['Receita Federal e PGFN','Tributos federais e dívida ativa.','https://servicos.receitafederal.gov.br/servico/certidoes/'],
  ['Sefaz do Ceará','Débitos estaduais.','https://consultapublica.sefaz.ce.gov.br/certidaonegativa/preparar-consultar'],
  ['Prefeitura','Débitos da pessoa e do imóvel. Peça também em nome do dono anterior.','']]],
 ['Meio ambiente',[
  ['Semace: débitos','Dívida ativa ambiental do estado.','https://www.semace.ce.gov.br/'],
  ['Semace: autuações','Autos de infração em nome da pessoa.','https://www.semace.ce.gov.br/'],
  ['Ibama: débitos','Certidão negativa de débito.','https://www.gov.br/pt-br/servicos/emitir-certidao-negativa-ou-positiva-de-debitos-perante-o-ibama'],
  ['Ibama: embargos','Certidão pelo CPF ou CNPJ.','https://www.gov.br/pt-br/servicos/obter-certidao-de-embargo-ambiental'],
  ['Ibama: autuações','Multas em nome da pessoa.','https://servicos.ibama.gov.br/ctf/publico/areasembargadas/ConsultaPublicaAreasEmbargadas.php'],
  ['ICMBio: embargos','Importa perto do Parque de Jericoacoara.','https://www.gov.br/pt-br/servicos/certidao-negativa-de-embargo']]]];
const PREF=[
 ['Declaração de uso e ocupação do solo','Diz a zona do lote, se é urbano, o que se pode construir e a altura. É o documento mais importante desta lista.',''],
 ['Manifestação ambiental do município','Diz se o ponto é edificável no zoneamento municipal e trata de duna, mangue e margem de lagoa.',''],
 ['Diretriz viária','Confirma que nenhuma rua ou acesso projetado corta o terreno nem fecha a passagem de pedestres para a praia.',''],
 ['Situação de Reurb','Mostra se há regularização fundiária em andamento e em nome de quem.',''],
 ['IPTU ou ITR e débitos do imóvel','Veja em nome de quem está. Se for de um dono antigo, a dívida acompanha o imóvel.','']];
const SPUC=[
 ['Declaração de domínio','A consulta de dominialidade: diz se o terreno é da União. Prazo de até 90 dias para o cidadão, e a certidão vale 90 dias.','https://www.gov.br/pt-br/servicos/obter-declaracao-de-dominio-de-imovel-da-uniao'],
 ['Certidões pelo RIP','Situação de ocupação ou aforamento, inteiro teor e débitos. Precisa do RIP, CPF ou CNPJ do responsável.','https://www.gov.br/pt-br/servicos/emitir-certidoes-de-imoveis-administrados-pela-spu'],
 ['Autorização de transferência (CAT)','Sem ela, o cartório não transfere imóvel da União.','https://www.gov.br/pt-br/servicos/emitir-a-certidao-de-autorizacao-para-transferencia-cat'],
 ['Débitos e histórico financeiro','Foro, taxa de ocupação, laudêmio e multas em aberto.','https://www.gov.br/pt-br/servicos/consultar-historico-financeiro-de-imovel-da-uniao'],
 ['Regularização do uso','Pedido de inscrição ou aforamento para quem já ocupa.','https://www.gov.br/pt-br/servicos/regularizar-utilizacao-de-imovel-da-uniao-para-fins-privados']];
const lista=(L,m)=>`<ul class="chk">${L.map(d=>`<li><label><input type="checkbox" data-d="${d[0]}" ${m.includes(d[0])?'checked':''}><span>${d[0]}<small>${d[1]}</small></span></label>${d[2]?`<a class="emit" target="_blank" rel="noopener" href="${d[2]}" aria-label="Abrir o site: ${d[0]}">Abrir</a>`:''}</li>`).join('')}</ul>`;
/* as quatro respostas, na ordem em que valem */
function quadro(R){const I=R.I,a=g=>I.filter(x=>x.g===g),u=a('mun'),pior=l=>['red','amb','na','inf','ok'].find(k=>l.some(x=>x.s===k))||'na',e=a('amb').filter(x=>/zoneamento municipal|municipal favorável|mapa ambiental municipal|ZEEC|Mapa do estado/i.test(x.t)),sp=a('spu').filter(x=>/marinha|Linha da SPU|praia federal/i.test(x.t));
  const l=[['Plano diretor',pior(u),u.length?(z=>z.s==='inf'?cap(z.r).replace(/\.$/,''):z.t)(u.find(x=>x.s==='amb'||x.s==='na')||u.find(x=>x.s==='ok')||u[0]):'Município não identificado'],
   ['Zoneamento ambiental',pior(e),{ok:'Municipal favorável',amb:'Municipal pede estudo',red:'Municipal marca preservação',pdf:'Existe o municipal: peça a subzona',x:'Sem municipal aqui: vale o do estado'}[R.mb||'x']+(R.mb&&R.mun==='Barroquinha'?', mas aguarda sanção':'')||''],
   ['SPU',pior(sp),sp.some(x=>x.t==='Em praia federal demarcada')?'Dentro de praia federal demarcada':R.marin?'Demarcado, e o terreno está dentro':R.mc?'Demarcado, e o terreno está fora':'Demarcação não encontrada'],
   ['Declaração do município','na','É a resposta mais segura. Peça antes de pagar']];
  return `<ol class="quad">${l.map(x=>`<li><i class="s-${x[1]}" role="img" aria-label="${ST[x[1]]}">${IC[x[1]]}</i><div><b>${x[0]}</b><span>${x[2]}</span></div></li>`).join('')}</ol>`}
function pedido(R,q){const T=R.T,v=T.anel.slice(0,30).map((p,i)=>`P${i+1}: ${p[1].toFixed(6)}, ${p[0].toFixed(6)}`).join('\n'),b=`Área aproximada: ${nf(T.area)} m²\nMunicípio: ${R.mun||'(preencher)'}\nCentro: ${T.c[1].toFixed(6)}, ${T.c[0].toFixed(6)}\nVértices (latitude, longitude, SIRGAS 2000):\n${v}`;
  return q==='pref'?`À Prefeitura Municipal de ${R.mun||'(preencher)'}\nSecretaria responsável por urbanismo e meio ambiente\n\nSolicito declaração por escrito sobre o imóvel abaixo:\n\n${b}\n\n1. O imóvel está em zona urbana, de expansão urbana ou rural? Qual a lei?\n2. Qual a zona no Plano Diretor e na lei de uso e ocupação do solo? Quais o lote mínimo, a taxa de ocupação, os recuos e a altura máxima?\n3. Qual a zona no zoneamento ambiental municipal, se houver? O imóvel é edificável? Se houver divergência com o ZEEC do Estado, qual prevalece neste ponto?\n4. Há área de preservação permanente, duna, mangue ou margem de rio ou lagoa no imóvel?\n5. Há rua, acesso à praia ou obra pública projetada sobre o imóvel?\n6. Há processo de Reurb, embargo ou débito ligado ao imóvel?\n\nAnexos: planta, memorial descritivo com ART ou TRT e arquivo KML.\n\nNome, CPF, telefone e assinatura:`
   :`À Secretaria do Patrimônio da União no Ceará (SPU/CE)\n\nSolicito Declaração de Domínio do imóvel abaixo:\n\n${b}\n\n1. O imóvel sobrepõe terreno de marinha, acrescido, praia ou outra área da União?\n2. A linha de preamar média (LPM) e a linha limite (LTM) estão demarcadas neste trecho? Em que fase está o processo? Peço o traçado em arquivo vetorial.\n3. Existe RIP ou processo ligado ao imóvel? Em que regime?\n4. Se houver sobreposição, a regularização cabe por aforamento ou por ocupação?\n\nAnexos: planta e memorial descritivo em SIRGAS 2000, com ART ou TRT.\n\nNome, CPF, telefone e assinatura:`}
function certidoes(R){const m=marcados(R);return CERT.map(g=>`<h4>${g[0]}</h4><ul class="chk">${g[1].map(d=>`<li><label><input type="checkbox" data-d="${d[0]}" ${m.includes(d[0])?'checked':''}><span>${d[0]}<small>${d[1]}</small></span></label>${d[2]?`<a class="emit" target="_blank" rel="noopener" href="${d[2]}" aria-label="Abrir o site: ${d[0]}">Abrir</a>`:''}</li>`).join('')}</ul>`).join('')}

/* ---------- tela ---------- */
let atual=null,contorno=null,tipo='posse',vez=0;
function erro(m){$('#erro').textContent=m||''}
function chave(R){return 'tv-raiox-'+R.T.c.map(x=>x.toFixed(5)).join('_')}
function marcados(R){try{return JSON.parse(localStorage.getItem(chave(R))||'[]')}catch(e){return R.mem||[]}}
function checklist(R){const m=marcados(R);return `<ul class="chk">${docs(tipo,R).map(d=>`<li><label><input type="checkbox" data-d="${d[0]}" ${m.includes(d[0])?'checked':''}><span>${d[0]}<small>${d[1]}</small></span></label></li>`).join('')}</ul>`}
/* Balanço: cada linha abre um resumo do ponto. Com mouse, o resumo aparece ao passar por cima e o clique leva ao item completo;
   no toque, o resumo abre embaixo da linha, com o botão "Ver tudo e a fonte". O item completo é o <details id="itN"> mais abaixo. */
const curto=(h,n=230)=>{const x=String(h||'').replace(/<a\b[^>]*>[\s\S]*?<\/a>/g,' ').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();return x.length>n?x.slice(0,x.lastIndexOf(' ',n))+'…':x};
/* "O que dá para construir": o resumo da regra do município (o item informativo "O que X permite"), em destaque logo abaixo do veredito.
   Não inventa número: repete o que o item já diz e leva até a tabela e a lei. */
function constroi(I){const x=I.find(i=>i.g==='mun'&&i.s==='inf'&&/^O que .+ permite/.test(i.t));if(!x)return '';
  return `<section class="cons" aria-labelledby="consT"><h3 id="consT">O que dá para construir</h3><p class="cons-r">${cap(x.r)}</p><p class="sub">${x.t}. Recuos e outras regras mudam conforme a zona: confirme com a prefeitura.</p><button type="button" class="lig" id="consV" data-k="${x.k}">Ver a tabela por zona e a lei</button></section>`}
function balanco(I){const ok=I.filter(i=>i.s==='ok'),at=I.filter(i=>i.s==='amb'),cr=I.filter(i=>i.s==='red'),
  li=a=>a.length?a.map(i=>`<li class="s-${i.s}"><button type="button" class="bal-b" data-k="${i.k}" aria-expanded="false" aria-controls="bd${i.k}">${i.t}</button><div class="bal-d" id="bd${i.k}"><button type="button" class="bal-x" aria-label="Fechar o resumo">×</button><b>${cap(i.r)}</b>${curto(i.d)?`<p>${curto(i.d)}</p>`:''}<button type="button" class="bal-v" data-k="${i.k}">Ver tudo e a fonte</button></div></li>`).join(''):'';
  /* três listas. Em cima, lado a lado: pontos positivos (verde) e crítico (vermelho só quando há algo crítico: o terreno dentro de área embargada,
     de praia, de proteção integral, de território tradicional ou de assentamento). Embaixo, com menos destaque: pontos de atenção (amarelo),
     que incluem o que fica "por perto" e o que vale para a região toda. */
  return `<div class="bal"><div class="b-ok" id="balOk"><h3>Pontos positivos <span>${ok.length}</span></h3><ul>${li(ok)||'<li class="s-na">Nada nesta lista.</li>'}</ul></div>
    <div class="b-red${cr.length?'':' vz'}" id="balCr"><h3>Crítico <span>${cr.length}</span></h3><ul>${li(cr)||'<li class="s-na">Nenhum ponto crítico nas bases consultadas.</li>'}</ul></div>
    <div class="b-amb" id="balAt"><h3>Para conferir <span>${at.length}</span></h3><ul>${li(at)||'<li class="s-na">Nada nesta lista.</li>'}</ul></div></div>`}
/* "Por onde começar": passos de conferência tirados do resultado. São sugestões práticas (o que pedir e a quem), nunca conclusão sobre a compra:
   dizer se o negócio pode ou não ser feito é parecer jurídico, e parecer é do advogado. */
/* próximo passo: o convidado diz se quer comprar, vender ou só pesquisar este terreno. O pedido chega à equipe com o terreno junto (conta.js: ContaSinal). A equipe não vê este cartão */
function prox(){const eu=window.ContaEu&&window.ContaEu();if(!eu||eu.admin)return '';
  const co=eu.perfil==='corretor',b=[['comprar',co?'Tenho cliente para este terreno':'Quero comprar este terreno'],['vender',co?'Represento o dono deste terreno':'O terreno é meu e quero vender']];
  if(eu.perfil==='vendedor')b.reverse();
  return `<section class="prox" id="prox" aria-labelledby="proxT"><h3 id="proxT">E agora?</h3><p>${co?'Parceria com corretor: comissão dividida em 50/50, no seu imóvel ou no seu cliente.':'Diga o que você quer fazer com este terreno. A Terra Ventos atua nesta região e responde pelo WhatsApp.'}</p>
  <div class="prox-b">${b.map((x,i)=>`<button type="button" data-s="${x[0]}"${i?'':' class="pri"'}>${x[1]}</button>`).join('')}<button type="button" data-s="pesquisa">Só estou pesquisando</button></div>
  <form class="prox-f" novalidate hidden></form><p class="prox-ok" role="status" tabindex="-1"></p></section>`}
function ligaProx(R,T,tit,vl){const px=$('#prox');if(!px)return;
  const ter={mun:R.mun,vila:vl,area:T.area,lat:T.c[1],lon:T.c[0],tit},eu=window.ContaEu(),f=px.querySelector('.prox-f'),okp=px.querySelector('.prox-ok'),bs=px.querySelector('.prox-b');
  window.ContaSinal('analise',{terreno:ter});   // a equipe fica sabendo onde cada convidado está olhando
  bs.onclick=e=>{const b=e.target.closest('[data-s]');if(!b)return;const s=b.dataset.s,v=s==='vender';okp.textContent='';
    bs.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));
    if(s==='pesquisa'){f.hidden=true;window.ContaSinal('pesquisa',{terreno:ter});okp.innerHTML='Tudo bem. Quando quiser avançar, é só voltar aqui. <a href="/mapa/">Ver imóveis à venda na região</a>';return}
    f.innerHTML=`<p>${v?'A Terra Ventos anuncia imóveis com a documentação conferida. Com o Raio-X pronto, o comprador decide mais rápido.':'A Terra Ventos procura o vendedor, confere os documentos e acompanha a negociação com você.'}</p>
    <label for="pxF">Seu WhatsApp</label><input id="pxF" type="tel" inputmode="tel" autocomplete="tel" maxlength="30" value="${esc(eu.fone||'')}">${v?`
    <label for="pxV">Valor pedido</label><select id="pxV"><option value="">Escolha</option><option value="ate500">Até R$ 500 mil</option><option value="de500a1">De R$ 500 mil a R$ 1 milhão</option><option value="de1a3">De R$ 1 a 3 milhões</option><option value="mais3">Acima de R$ 3 milhões</option><option value="nao_sei">Ainda não sei</option></select>
    <label for="pxD">Documento do imóvel</label><select id="pxD"><option value="">Escolha</option><option value="matricula">Matrícula no cartório</option><option value="idace">Título do Idace</option><option value="posse">Posse, sem registro</option><option value="nao_sei">Não sei</option></select>`:''}
    <label for="pxO">Quer contar mais? (opcional)</label><textarea id="pxO" rows="2" maxlength="600"></textarea>
    <button class="pri">${v?'Quero vender com a Terra Ventos':'Pedir contato da Terra Ventos'}</button><p class="prox-e" role="alert"></p>`;
    f.hidden=false;f.dataset.s=s;$('#pxF').focus({preventScroll:true})};
  f.onsubmit=async e=>{e.preventDefault();const er=f.querySelector('.prox-e'),fone=$('#pxF').value.trim();er.textContent='';
    if(fone.replace(/\D/g,'').length<8){er.textContent='Informe seu WhatsApp com DDD.';$('#pxF').focus();return}
    const bt=f.querySelector('button');bt.disabled=true;
    const r=await window.ContaSinal(f.dataset.s,{terreno:ter,fone,obs:$('#pxO').value,valor:($('#pxV')||{}).value,doc:($('#pxD')||{}).value});bt.disabled=false;
    if(!r.ok){er.textContent=r.erro==='muitos'?'Muitos pedidos hoje. Fale com a gente pelo WhatsApp, no fim desta página.':'Não conseguimos enviar agora. Tente de novo ou fale pelo WhatsApp, no fim desta página.';return}
    f.hidden=true;bs.hidden=true;
    okp.innerHTML=`Pedido recebido. A Terra Ventos fala com você pelo WhatsApp. <a target="_blank" rel="noopener" href="${esc($('#wa').href)}">Chamar agora</a>`;okp.focus({preventScroll:true})}}
function passos(R){const I=R.I,tem=(g,ss)=>I.some(i=>i.g===g&&ss.includes(i.s)),gr=I.filter(i=>i.s==='red'),P=[];
  if(R.T.doc?.cruzado)P.push(['Corrija as coordenadas do documento','Enquanto os pontos estiverem cruzados, o desenho do terreno não é confiável.']);
  if(gr.length)P.push(['Esclareça os alertas graves antes de pagar qualquer valor',gr.slice(0,3).map(i=>i.t).join('; ')+'.']);
  P.push(['Peça à prefeitura a declaração de uso e ocupação do solo','Por escrito e com as coordenadas do terreno. É o documento que diz a zona e o que se pode construir.']);
  if(tem('amb',['red','amb']))P.push(['Peça a manifestação ambiental do município','Ela diz se o ponto é edificável e trata de duna, mangue e margem de lagoa.']);
  P.push(R.marin||tem('spu',['red','amb'])?['Consulte a SPU sobre a área da União','Peça a declaração de domínio e, se houver RIP, as certidões e os débitos.']:['Peça à SPU a declaração de domínio',R.mc?'O mapa indica o terreno fora da faixa demarcada. A declaração confirma isso por escrito.':'Não encontramos a demarcação neste trecho. A declaração diz se há área da União.']);
  P.push(['Confirme o que o vendedor tem: matrícula ou posse','Com matrícula, peça a certidão atualizada no cartório. Em posse, peça a cadeia de cessões e as certidões de quem vendeu antes.']);
  P.push(['Leve este resultado a um advogado antes de assinar','O Raio-X mostra onde olhar. A conclusão sobre a compra é do advogado.']);
  return `<section class="passos" aria-labelledby="passosT"><h3 id="passosT">Por onde começar</h3><ol>${P.map(p=>`<li><b>${p[0]}</b><span>${p[1]}</span></li>`).join('')}</ol><p class="sub">Sugestões gerais de conferência, feitas a partir de dados públicos. Não são parecer jurídico e não substituem o advogado.</p></section>`}
function mostra(R){
  atual=R;const {T,I}=R;
  if(R.fora){$('#res').innerHTML=`<div class="verd"><p class="nome">${esc(T.nome)}</p><h2>Fora da área coberta</h2><p>Por enquanto o Raio-X cobre a faixa de até 9 km da costa, de Bitupitá a Icaraizinho. Este terreno está fora dela, ou só em parte dentro, então não há resultado confiável.</p></div>`;return}
  const n=k=>I.filter(i=>i.s===k).length,r=n('red'),a=n('amb'),o={red:0,amb:1,ok:2,inf:3,na:4};
  const tit=r?(r===1?'Um alerta grave para resolver antes':`${r} alertas graves para resolver antes`):a?`Nada crítico. ${a===1?'Um ponto':a+' pontos'} para conferir antes de fechar.`:'Nenhum alerta nas bases consultadas';
  const txt=T.doc?.cruzado?'Primeiro corrija as coordenadas lidas do documento.':r?'Não pague sinal antes de esclarecer os itens em vermelho com um advogado.':a?'Cada item em amarelo precisa de resposta antes de fechar negócio.':'É um bom começo, mas ainda faltam as verificações que nenhum mapa público responde.';
  I.forEach((x,k)=>x.k=k);   // número de cada ponto: liga a linha do balanço ao item completo
  const md=medidas(T),vl=vila(T),r5=v=>v<100?Math.round(v):Math.round(v/5)*5;
  const bl=g=>I.filter(i=>i.g===g).sort((x,y)=>o[x.s]-o[y.s]).map(item).join('');
  $('#res').innerHTML=`<div class="verd"><p class="imp">Raio-X do litoral${R.mun?' · '+esc(R.mun):''} · centro ${T.c[1].toFixed(5)}, ${T.c[0].toFixed(5)} · gerado em ${new Date().toLocaleDateString('pt-BR')}</p><p class="nome">${esc(T.nome)}</p><h2 tabindex="-1">${tit}</h2>
    <div class="verd-bar" aria-hidden="true">${r?`<i class="vb-red" style="flex:${r}"></i>`:''}${a?`<i class="vb-amb" style="flex:${a}"></i>`:''}${n('ok')?`<i class="vb-ok" style="flex:${n('ok')}"></i>`:''}</div>
    <p class="verd-n"><a href="#balCr" class="${r?'vn-red':'vn-na'}">${r} ${r===1?'crítico':'críticos'}</a><a href="#balAt" class="${a?'vn-amb':'vn-na'}">${a} para conferir</a><a href="#balOk" class="vn-ok">${n('ok')} ${n('ok')===1?'positivo':'positivos'}</a></p>
    <p>${txt}${T.aprox?' <strong>A posição foi marcada à mão, então tudo aqui é aproximado.</strong>':''}</p>
    <div class="verd-a"><button type="button" class="pri" id="envia">Enviar no WhatsApp</button><button type="button" id="pdfTopo">Salvar em PDF</button></div></div>
  <dl class="fatos">${T.ponto?`<div class="fat-p"><dt>Área</dt><dd>Só um ponto marcado<small>A consulta usou um quadrado de 30 m em volta dele. Para medir a área e conferir os limites, <button type="button" class="lig" id="fazContorno">desenhe o contorno</button> ou envie o KMZ.</small></dd></div>`:`<div><dt>Área</dt><dd>${T.area>=1e5?nf(T.area/1e4,2)+' ha':nf(T.area)+' m²'}${md?`<small>${md.cheio>=.85?'cerca de':'irregular, cabe em'} ${nf(r5(md.a))} × ${nf(r5(md.b))} m</small>`:''}</dd></div><div><dt>Perímetro</dt><dd>${nf(T.per)} m</dd></div>`}<div><dt>Município</dt><dd>${esc(R.mun)||'Na divisa'}${vl?`<small>${esc(vl)}</small>`:''}</dd></div><div><dt>Até o mar</dt><dd>cerca de ${nf(R.mar<=300?Math.round(R.mar/5)*5:R.mar<1000?Math.round(R.mar/10)*10:Math.round(R.mar/100)*100)} m</dd></div>${T.anun?`<div class="fat-v"><dt>Valor anunciado</dt><dd>${esc(T.anun.v)}${T.anun.u?` <a target="_blank" rel="noopener" href="${esc(T.anun.u)}">Ver o anúncio</a>`:''}</dd></div>`:''}</dl>
  ${T.doc?leitura(T.doc):''}
  ${constroi(I)}
  ${balanco(I)}
  ${prox()}
  ${quadro(R)}
  ${passos(R)}
  <h3>Urbanístico</h3><p class="sub">Plano diretor e uso do solo${R.mun?' de '+esc(R.mun):''}, lidos das leis publicadas.</p>${bl('mun')}
  <h3>Ambiental</h3><p class="sub">O zoneamento do município vem primeiro. O do estado vale onde não há municipal.</p>${bl('amb')}
  ${I.some(i=>i.g==='viz')?`<h3>Rodovia, aeroporto e parques eólicos</h3><p class="sub">O que há por perto e pode limitar a obra ou o uso.</p>${bl('viz')}`:''}
  <h3>União e praia (SPU)</h3>${bl('spu')}
  <h3>Posse e propriedade</h3>${bl('posse')}
  <h3>O que falta verificar</h3><p class="sub">Nenhum mapa público responde a estes pontos. É onde entram cartório, órgão e advogado.</p>
  ${NA.map(x=>item({s:'na',t:x[0],r:x[1],d:x[2]?`<p><a target="_blank" rel="noopener" href="${x[2]}">${x[3]}</a></p>`:`<p>Procure a secretaria de urbanismo ou meio ambiente${R.mun?' de '+esc(R.mun):''}.</p>`})).join('')}
  <h3 id="pedirT">O que pedir, e a quem</h3><p class="sub">Abra cada grupo e marque o que já chegou. A lista fica guardada neste aparelho.</p>
  <div class="grp-b"><button type="button" id="grpAbre">Abrir tudo</button><button type="button" id="grpFecha">Fechar tudo</button></div>
  <details class="grp"><summary><b>Ao vendedor: documentos do terreno</b><span class="grp-n" data-n="chk"></span></summary>
    <p class="sub">O que o vendedor diz ter?</p>
    <div class="seg" id="seg">${[['posse','Só posse'],['matricula','Matrícula'],['nsei','Não sei']].map(x=>`<button data-t="${x[0]}" aria-pressed="${x[0]===tipo}">${x[1]}</button>`).join('')}</div>
    <div id="chk">${checklist(R)}</div></details>
  <details class="grp"><summary><b>Ao vendedor: certidões de quem vende</b><span class="grp-n" data-n="crt"></span></summary>
    <p class="sub">Peça de cada vendedor e do cônjuge. Em posse, peça também de quem vendeu antes.</p>
    <div id="crt">${certidoes(R)}</div></details>
  <details class="grp"><summary><b>À prefeitura${R.mun?' de '+esc(R.mun):''}</b><span class="grp-n" data-n="prf"></span></summary>
    <p class="sub">O mais seguro é uma declaração do município, por escrito e com as coordenadas do terreno.</p>
    <div id="prf">${lista(PREF,marcados(R))}</div><button class="copia" data-q="pref">Copiar pedido para a prefeitura</button></details>
  <details class="grp"><summary><b>À SPU, o patrimônio da União</b><span class="grp-n" data-n="spuc"></span></summary>
    <p class="sub">Vale para terreno perto do mar, de rio ou de lagoa com maré.</p>
    <div id="spuc">${lista(SPUC,marcados(R))}</div><button class="copia" data-q="spu">Copiar pedido para a SPU</button></details>
  ${painelPago(R)}
  ${window.Advogados?Advogados.cartao():''}
  <div class="acoes"><a class="pri" id="wa" target="_blank" rel="noopener">Falar com a Terra Ventos</a><button id="pdf">Salvar em PDF</button><button id="kml">Baixar KML</button><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${T.c[1].toFixed(6)},${T.c[0].toFixed(6)}">Abrir no Google Maps</a></div>`;
  if($('#corrir'))$('#corrir').onclick=()=>{const R2=Leitor.le($('#corr').value);if(!R2.anel){$('#corrmsg').textContent='Preciso de pelo menos 3 linhas com E e N.';return}usaDoc({...T.doc,...R2,areaDoc:T.doc.areaDoc,areas:T.doc.areas,tipo:T.doc.tipo,matricula:T.doc.matricula,ladosErr:null,lados:null,avisos:T.doc.avisos,confere:T.doc.areaDoc?Math.abs(T.doc.areaDoc-R2.areaCalc)/T.doc.areaDoc<.02:undefined},T.nome)};
  $('#kml').onclick=()=>podeExportar()?baixaKML(T):pedeExporta();
  $('#pdfTopo').onclick=()=>$('#pdf').click();
  /* enviar o resumo: a folha de compartilhar do aparelho quando existe; senão, o WhatsApp para a pessoa escolher o contato */
  $('#envia').onclick=()=>{const tx=`Raio-X do litoral${vl||R.mun?': '+[vl,R.mun].filter(Boolean).join(', '):''}. ${tit}${/\.$/.test(tit)?'':'.'} Local: https://www.google.com/maps/search/?api=1&query=${T.c[1].toFixed(6)},${T.c[0].toFixed(6)} . Triagem com dados públicos, não substitui advogado. Feito em https://www.terraventos.com/app`;
    if(navigator.share&&matchMedia('(hover:none)').matches)navigator.share({text:tx}).catch(()=>{});else open('https://wa.me/?text='+encodeURIComponent(tx),'_blank','noopener')};
  if($('#fazContorno'))$('#fazContorno').onclick=()=>{$('#btVolta')&&$('#btVolta').click();const d=document.querySelector('#btDesenhar');if(d){const o=d.closest('details');if(o)o.open=true;d.click()}};
  if($('#consV'))$('#consV').onclick=e=>{const d=document.getElementById('it'+e.currentTarget.dataset.k);if(d){d.open=true;d.scrollIntoView({block:'start',behavior:'smooth'})}};
  if(window.Advogados)Advogados.liga({mun:R.mun,area:T.area,lat:T.c[1],lon:T.c[0]});   // lista neutra de advogados da região, com contato direto (advogados.js)
  $('#wa').href=`https://wa.me/${WA}?text=${encodeURIComponent(`Olá! Fiz o Raio-X de um terreno${R.mun?' em '+R.mun:''} (${nf(T.area)} m²). Resultado: ${tit.toLowerCase()}. Localização: https://www.google.com/maps/search/?api=1&query=${T.c[1].toFixed(6)},${T.c[0].toFixed(6)}. Quero ajuda para verificar a documentação.`)}`;
  ligaPago(R);
  ligaProx(R,T,tit,vl);
  const vai=k=>{const d=$('#it'+k);if(!d)return;d.open=true;d.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});d.querySelector('summary').focus({preventScroll:true})};
  /* o X fecha o resumo. Com mouse, ele fica fechado até o ponteiro sair da linha e voltar; sair de cima também fecha, como antes. Esc faz o mesmo. */
  const fecha=(li,e)=>{if(!li)return;li.querySelector('.bal-b').setAttribute('aria-expanded','false');li.querySelector('.bal-d').classList.remove('ab');li.classList.add('fx');if(li.contains(document.activeElement))document.activeElement.blur();
    /* o resumo cobria a linha de baixo: sem isto, ao fechar, o resumo dela abriria no lugar */
    if(e&&e.clientX!=null)requestAnimationFrame(()=>document.elementFromPoint(e.clientX,e.clientY)?.closest('.bal li')?.classList.add('fx'))};
  $('#res').querySelectorAll('.bal li').forEach(l=>l.onmouseleave=()=>l.classList.remove('fx'));
  $('#res').querySelector('.bal').onkeydown=e=>{if(e.key==='Escape')fecha(e.target.closest('li'))};
  $('#res').querySelector('.bal').onclick=e=>{const v=e.target.closest('.bal-v'),b=e.target.closest('.bal-b');if(e.target.closest('.bal-x'))return fecha(e.target.closest('li'),e);if(v)return vai(v.dataset.k);if(!b)return;b.closest('li').classList.remove('fx');
    if(matchMedia('(hover:hover)').matches)return vai(b.dataset.k);   // com mouse o resumo já apareceu ao passar por cima
    const a=b.getAttribute('aria-expanded')==='true';$('#res').querySelectorAll('.bal-b[aria-expanded=true]').forEach(x=>{x.setAttribute('aria-expanded','false');x.nextElementSibling.classList.remove('ab')});
    b.setAttribute('aria-expanded',String(!a));b.nextElementSibling.classList.toggle('ab',!a)};
  const conta=()=>$('#res').querySelectorAll('.grp-n').forEach(n=>{const c=$('#'+n.dataset.n).querySelectorAll('input[type=checkbox]'),f=[...c].filter(x=>x.checked).length;n.textContent=`${f} de ${c.length}`;n.classList.toggle('ok',c.length>0&&f===c.length)});conta();
  $('#grpAbre').onclick=()=>$('#res').querySelectorAll('.grp').forEach(d=>d.open=true);$('#grpFecha').onclick=()=>$('#res').querySelectorAll('.grp').forEach(d=>d.open=false);
  $('#pdf').onclick=()=>{if(!podeExportar())return pedeExporta();document.querySelectorAll('.it,.grp').forEach(d=>d.open=true);map.invalidateSize();if(contorno)map.fitBounds(contorno.getBounds(),{padding:[30,30],maxZoom:18,animate:false});setTimeout(()=>print(),900)};
  $('#seg').onclick=e=>{const b=e.target.closest('button');if(!b)return;tipo=b.dataset.t;[...$('#seg').children].forEach(x=>x.setAttribute('aria-pressed',x===b));$('#chk').innerHTML=checklist(R);conta()};
  $('#res').querySelectorAll('.copia').forEach(b=>b.onclick=async()=>{const t=pedido(R,b.dataset.q),o=b.textContent;try{await navigator.clipboard.writeText(t);b.textContent='Pedido copiado';setTimeout(()=>b.textContent=o,2500)}catch(e){let x=b.nextElementSibling;if(x?.tagName!=='TEXTAREA'){x=document.createElement('textarea');x.rows=12;x.readOnly=true;x.className='ped';x.setAttribute('aria-label','Texto do pedido');b.after(x)}x.value=t;x.focus();x.select()}});
  $('#chk').onchange=$('#crt').onchange=$('#spuc').onchange=$('#prf').onchange=e=>{const s=new Set(marcados(R));e.target.checked?s.add(e.target.dataset.d):s.delete(e.target.dataset.d);R.mem=[...s];try{localStorage.setItem(chave(R),JSON.stringify(R.mem))}catch(x){}conta()};
}
async function roda(t,rola){const id=++vez;erro('');if(!t.anun&&!t.ponto&&window.AnunDe)try{t.anun=window.AnunDe(t.anel)}catch(e){}$('#res').innerHTML='<p class="load">Cruzando com as bases oficiais…</p>';
  contorno&&map.removeLayer(contorno);const ll=t.anel.map(p=>[p[1],p[0]]);
  contorno=L.featureGroup([L.polygon(ll,{color:'#15242f',weight:7,opacity:.55,fill:false}),L.polygon(ll,{color:'#ffd58a',weight:3,fillColor:'#ffd58a',fillOpacity:.22})]).addTo(map);
  map.fitBounds(contorno.getBounds(),{padding:[60,60],maxZoom:18});
  try{const R=await analisa(t);if(id!==vez)return;mostra(R);if(rola)$('#res').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'})}
  catch(e){if(id!==vez)return;$('#res').innerHTML='';erro(/contorno/.test(e.message)?e.message:'Não consegui concluir a análise. Verifique a conexão e tente de novo.')}}

/* ---------- KML / KMZ ---------- */
function leKML(txt){const x=new DOMParser().parseFromString(txt,'text/xml');if(x.getElementsByTagName('parsererror').length)throw Error('ler');
  const tag=(e,n)=>[...e.getElementsByTagNameNS('*',n)],out=[];
  const co=e=>{const r=(e?.textContent||'').trim().split(/\s+/).map(s=>s.split(',').map(Number)).filter(p=>p.length>=2&&isFinite(p[0])&&isFinite(p[1])&&Math.abs(p[0])<=180&&Math.abs(p[1])<=90).map(p=>[p[0],p[1]]);return r};
  const fecha=r=>{const a=r[0],b=r[r.length-1];if(r.length>1&&Math.abs(a[0]-b[0])<1e-9&&Math.abs(a[1]-b[1])<1e-9)r.pop();return r};
  for(const pm of tag(x,'Placemark')){const nome=[...pm.children].find(c=>c.localName==='name')?.textContent.trim()||'Terreno';
    for(const p of tag(pm,'Polygon')){const o=tag(p,'outerBoundaryIs')[0],r=fecha(co(tag(o||p,'coordinates')[0]));if(r.length>=3)out.push({nome,anel:r})}
    for(const l of tag(pm,'LineString')){const r=co(tag(l,'coordinates')[0]);if(r.length<4)continue;const a=r[0],b=r[r.length-1],pj=plano(a[0],a[1]),q=pj(b);if(Math.hypot(q[0],q[1])<5)out.push({nome,anel:fecha(r)})}}
  if(!out.length&&tag(x,'Point').length)throw Error('ponto');
  return out}
async function abre(f){if(!f)return;limpa();
  const cab=new Uint8Array(await f.slice(0,4).arrayBuffer());if(!/\.km[lz]$/i.test(f.name)&&!(cab[0]===0x3c&&!/\.txt$/i.test(f.name)))return abreDoc(f);
  try{if(f.size>8e6)throw Error('grande');const b=new Uint8Array(await f.arrayBuffer());let txts;
    if(b[0]===0x50&&b[1]===0x4b){const z=fflate.unzipSync(b,{filter:e=>/\.kml$/i.test(e.name)&&e.originalSize<2e7});txts=Object.values(z).map(u=>new TextDecoder().decode(u))}else txts=[new TextDecoder().decode(b)];
    const ts=txts.flatMap(leKML);if(!ts.length)throw Error('vazio');
    const base=f.name.replace(/\.km[lz]$/i,'');for(const t of ts)if(/^(terreno|polígono sem título|untitled polygon|plinha.*)$/i.test(t.nome))t.nome=base;
    ts.forEach(t=>t.ar=areaAnel(t.anel.map(plano(...t.anel[0]))));ts.sort((a,b)=>b.ar-a.ar);
    if(ts.length>1){$('#escolha').hidden=false;$('#escolha').innerHTML=`<label>O arquivo tem ${ts.length} áreas. Qual analisar?<select>${ts.map((t,i)=>`<option value="${i}">${esc(t.nome)} (${nf(t.ar)} m²)</option>`).join('')}</select></label>`;$('#escolha select').onchange=e=>roda(ts[e.target.value],true)}
    roda(ts[0],true)}
  catch(e){erro({ponto:'Este arquivo só marca um ponto. Envie o contorno do terreno ou use “Desenhar no mapa”.',vazio:'Não encontrei o contorno de um terreno neste arquivo.',grande:'O arquivo passa de 8 MB. Envie só o KML do terreno.'}[e.message]||'Não consegui ler o arquivo. Confira se é um KML ou KMZ.')}}
$('#arq').onchange=e=>{abre(e.target.files[0]);e.target.value=''};
const dz=$('#drop');['dragover','dragenter'].forEach(v=>dz.addEventListener(v,e=>{e.preventDefault();dz.classList.add('on')}));['dragleave','drop'].forEach(v=>dz.addEventListener(v,e=>{e.preventDefault();dz.classList.remove('on')}));dz.addEventListener('drop',e=>abre(e.dataTransfer.files[0]));


/* ---------- documentos ---------- */
function limpa(){erro('');for(const i of ['escolha','medidas','lendo','colar'])$('#'+i).hidden=true;saiPos();if(pts)sai()}
let lendo=0;
async function abreDoc(f){const id=++lendo,L=$('#lendo');
  if(f.size>4e7)return erro('O arquivo passa de 40 MB. Envie só as páginas com a descrição do terreno.');
  if(/\.doc$/i.test(f.name))return erro('O formato .doc antigo não abre aqui. Salve como PDF ou .docx e envie de novo.');
  L.hidden=false;$('#lendo p').textContent='Abrindo o documento…';
  try{const R=await Leitor.arquivo(f,m=>{if(id===lendo)$('#lendo p').textContent=m},()=>id!==lendo);if(id!==lendo)return;L.hidden=true;usaDoc(R,f.name.replace(/\.[^.]+$/,''))}
  catch(e){if(id!==lendo||e.message==='parou')return;L.hidden=true;erro({senha:'O PDF tem senha. Tire a senha e envie de novo.',pdf:'Não consegui abrir este PDF.',imagem:'Não consegui abrir esta imagem. Tente em JPG ou PNG.',formato:'Este formato não abre aqui. Use KML, PDF, Word (.docx) ou foto.',rede:'Não consegui carregar o leitor. Verifique a conexão.'}[e.message]||'Não consegui ler o documento. Tente uma foto mais nítida ou cole o texto.')}}
$('#btParar').onclick=()=>{lendo++;$('#lendo').hidden=true};
$('#btColar').onclick=()=>{const a=$('#colar').hidden;limpa();$('#colar').hidden=!a;if(a)$('#txt').focus()};
$('#btLer').onclick=()=>{const t=$('#txt').value.trim();if(!t)return;erro('');const R=Leitor.le(t);R.colado=true;usaDoc(R,'Texto colado')};
function usaDoc(R,nome){
  if(R.matricula)tipo='matricula';else if(R.posse)tipo='posse';else tipo='nsei';
  if(R.anel){const O=R.opcoes||[];if(O.length>1){$('#escolha').hidden=false;$('#escolha').innerHTML=`<label>O documento descreve ${O.length} áreas. Qual analisar?<select>${O.map((o,i)=>`<option value="${i}">${o.anel.length} vértices, ${nf(o.areaCalc)} m²</option>`).join('')}</select></label>`;$('#escolha select').onchange=e=>{const o=O[e.target.value];roda({nome,anel:o.anel,doc:o},true)}}
    roda({nome,anel:R.anel,doc:R},true);return}
  const m=R.med,M=$('#medidas');M.hidden=false;const pr=Math.max(0,PRAIAS.findIndex(p=>p[0]===(R.praia||'Preá')));
  M.innerHTML=`<h2>${m?'O documento só tem medidas':'Não achei as coordenadas'}</h2><p>${m?'Ele diz o tamanho, mas não onde fica. Confira as medidas e marque o lugar no mapa.':(R.vazio?'Quase não consegui ler texto neste arquivo. Se souber as medidas, marque o lugar no mapa.':'Se souber as medidas, marque o lugar no mapa. Outra saída é pedir ao vendedor o memorial descritivo com coordenadas.')}</p>
  <div class="g"><label>Frente (m)<input id="mF" inputmode="decimal" value="${m?nf(m.f,2):''}"></label><label>Lateral (m)<input id="mL" inputmode="decimal" value="${m?nf(m.l,2):''}"></label></div>
  <label style="display:block;margin-top:10px">Praia<select id="mP">${PRAIAS.map((p,i)=>`<option value="${i}" ${i===pr?'selected':''}>${p[0]}</option>`).join('')}</select></label>
  <button class="ir">Marcar no mapa</button>`;
  M.querySelector('.ir').onclick=()=>{const v=s=>parseFloat($(s).value.replace(/\.(?=\d{3}\b)/g,'').replace(',','.')),f=v('#mF'),l=v('#mL');if(!(f>0&&l>0&&f<5000&&l<5000))return erro('Preencha a frente e a lateral em metros.');erro('');posiciona(f,l,PRAIAS[$('#mP').value],R,nome)};
  M.scrollIntoView({block:'center'})}
/* retângulo colocado à mão, quando só há medidas */
let pos=null;
function anelPos(){const {f,l}=pos,c=pos.mk.getLatLng(),a=-$('#giro').value*Math.PI/180,ky=110574,kx=111320*Math.cos(c.lat*Math.PI/180);return [[-f/2,-l/2],[f/2,-l/2],[f/2,l/2],[-f/2,l/2]].map(([x,y])=>[c.lng+(x*Math.cos(a)-y*Math.sin(a))/kx,c.lat+(x*Math.sin(a)+y*Math.cos(a))/ky])}
function posiciona(f,l,p,R,nome){saiPos();const c=R.ponto?[R.ponto[1],R.ponto[0]]:[p[1],p[2]];
  if(contorno){map.removeLayer(contorno);contorno=null}vez++;$('#res').innerHTML='';map.setView(c,f*l<4000?19:f*l<6e4?17:15);
  pos={f,l,R,nome,mk:L.marker(c,{draggable:true,icon:L.divIcon({className:'alvo',iconSize:[30,30]})}).addTo(map)};pos.pg=L.polygon([],{color:'#ffd58a',weight:3}).addTo(map);
  const d=()=>pos&&pos.pg.setLatLngs(anelPos().map(q=>[q[1],q[0]]));d();pos.mk.on('drag',d);$('#giro').value=0;$('#giro').oninput=d;pos.clk=e=>{pos.mk.setLatLng(e.latlng);d()};map.on('click',pos.clk);
  $('#posBar').hidden=false;document.querySelector('.mapa').scrollIntoView({block:'start'})}
function saiPos(){if(!pos)return;map.removeLayer(pos.mk);map.removeLayer(pos.pg);map.off('click',pos.clk);pos=null;$('#posBar').hidden=true}
$('#pX').onclick=()=>saiPos();
$('#pFim').onclick=()=>{const a=anelPos(),R=pos.R,n=pos.nome;saiPos();$('#medidas').hidden=true;roda({nome:n,anel:a,aprox:true,doc:R.tipo?R:null},true)};
/* ---------- consultas pagas, só para a equipe ---------- */
const PG_T=[['cartorio_mapa','Mapa dos cartórios (matrículas ligadas ao CAR)'],['car_demonstrativo','Demonstrativo do CAR']];
const PG_V=[['justica_federal','Processos na Justiça Federal'],['divida_uniao','Dívida ativa da União'],['divida_estado','Dívida ativa do Ceará'],['debitos_estado','Débitos com o Estado (Sefaz)'],['trabalhista','Débitos trabalhistas (TST)'],['trabalhista_acoes','Ações trabalhistas no Ceará (TRT7)'],['mpf','Procedimentos no MPF'],['ibama_embargos','Embargos no Ibama em nome do vendedor'],['ibama_debitos','Débitos no Ibama'],['spu','Imóveis da União em nome do vendedor']];
/* Registro Rural: cada consulta é cara, então vai uma por vez, com confirmação. O resultado fica só na memória da página. */
const RR={car_dados:['Titulares e matrículas do CAR','R$ 19,80','car'],rr_incra_dados:['Cadastro do imóvel no Incra','R$ 19,80','incra'],rr_car_doc:['Terrenos no CAR em nome desta pessoa','R$ 12,00','doc'],rr_incra_doc:['Terrenos no Incra em nome desta pessoa','R$ 12,00','doc']};
const rrFeito=new Map();let senhaMem='';
const rrBt=k=>`<li id="r_${k}"><b>${RR[k][0]}</b><button type="button" data-rr="${k}">Consultar (cerca de ${RR[k][1]})</button><span></span></li>`;
function painelPago(R){return `<details class="pago"><summary><h3>Consultas pagas</h3><span>Uso interno da equipe</span></summary>
  <p>Cada consulta é cobrada na conta da Terra Ventos. Consulte o CPF ou CNPJ de alguém só quando houver uma negociação em andamento.</p>
  <label>Senha da equipe<input type="password" id="pgS" autocomplete="off"></label>
  ${R.car.length?`<label>Cadastro ambiental<select id="pgC">${R.car.slice(0,12).map(c=>`<option>${esc(c)}</option>`).join('')}</select></label><button data-g="t">Consultar o terreno (${PG_T.length} consultas)</button><ul class="pgr" id="pgt"></ul>`:''}
  <label>CPF ou CNPJ do vendedor<input id="pgD" inputmode="numeric" autocomplete="off"></label><button data-g="v">Consultar o vendedor (${PG_V.length} consultas)</button><ul class="pgr" id="pgv"></ul>
  <h4>Registro Rural</h4><p>Estas são mais caras e saem uma por vez. As do CAR usam o cadastro escolhido acima e as de pessoa usam o CPF ou CNPJ acima. <button type="button" class="lk" id="rrS">Ver saldo</button> <span id="rrSv"></span></p>
  <ul class="pgr">${R.car.length?rrBt('car_dados'):''}${rrBt('rr_car_doc')}${rrBt('rr_incra_doc')}</ul>
  <label>Código do imóvel no Incra (está no CCIR)<input id="pgI" inputmode="numeric" autocomplete="off"></label><ul class="pgr">${rrBt('rr_incra_dados')}</ul></details>`}
async function pede(servico,x){try{const r=await fetch('/api/raiox',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({senha:senhaMem,servico,...x})});return await r.json()}catch(e){return{erro:'rede'}}}
function ligaRR(P){
  $('#rrS').onclick=async()=>{const o=$('#rrSv');if(!senhaMem){o.textContent='Digite a senha da equipe.';return}o.textContent='Consultando…';const d=await pede('rr_saldo',{});const v=d.dados&&(typeof d.dados==='object'?plano2(d.dados).map(q=>q.join(': ')).join(', '):String(d.dados));o.innerHTML=d.ok?esc(v||'Sem informação de saldo.'):respPago(d)};
  P.querySelectorAll('[data-rr]').forEach(b=>{const k=b.dataset.rr,[,preco,usa]=RR[k],o=b.nextElementSibling,txt=b.textContent;let ok=null;
    b.onclick=async()=>{const v=usa==='car'?$('#pgC').value:(usa==='doc'?$('#pgD'):$('#pgI')).value.replace(/\D/g,'');
      const volta=()=>{ok=null;b.textContent=txt;b.classList.remove('conf')};
      if(!senhaMem){volta();o.textContent='Digite a senha da equipe.';return}
      if(usa==='doc'&&![11,14].includes(v.length)){volta();o.textContent='Preencha o CPF ou CNPJ acima.';return}
      if(usa==='incra'&&![12,13].includes(v.length)){volta();o.textContent='Preencha o código do Incra, com 13 números.';return}
      const id=k+v,mostra=d=>{o.innerHTML=respRR(d);const c=k==='car_dados'&&(d.dados?.matriculas||[]).map(m=>String(m.cod_imovel_incra||'').replace(/\D/g,'')).find(c=>c.length>11);if(c&&!$('#pgI').value)$('#pgI').value=c};
      if(rrFeito.has(id)){volta();mostra(rrFeito.get(id));return}
      if(ok!==v){ok=v;b.textContent=`Confirmar, cerca de ${preco}`;b.classList.add('conf');o.textContent='';return}
      volta();b.disabled=true;o.textContent='Consultando…';const d=await pede(k,{[usa]:v});if(d.ok)rrFeito.set(id,d);b.disabled=false;mostra(d)}})}
function respRR(d){const x=d.dados;if(d.erro||d.vazio||!x)return respPago(d);
  const pes=a=>(Array.isArray(a)?a:[]).map(t=>`<li>${esc(t.nome||'Sem nome')}${t.cpfCnpj||t.cpf_cnpj||t.cpf?`, ${esc(t.cpfCnpj||t.cpf_cnpj||t.cpf)}`:''}</li>`).join('');
  if(!x.titulares||!x.dados_basicos)return respPago(d);
  const b=x.dados_basicos||{},t=pes(x.titulares),m=(x.matriculas||[]).map(q=>`<li>${q.numero?`Matrícula ${esc(q.numero)}`:esc(q.tipo||'Documento sem número')}${q.livro?`, livro ${esc(q.livro)}`:''}${q.folha?`, folha ${esc(q.folha)}`:''}${q.municipioCartorio?.nome?`, cartório de ${esc(q.municipioCartorio.nome)}`:''}${q.area?`, ${esc(q.area)} ha`:''}${pes(q.proprietarios)?`<ul>${pes(q.proprietarios)}</ul>`:''}</li>`).join('');
  return `<strong>${esc(b.nome_imovel||'Imóvel sem nome')}</strong><p>Titulares declarados:</p><ul>${t||'<li>Nenhum na base.</li>'}</ul><p>Documentos declarados:</p><ul>${m||'<li>Nenhum na base. Peça os papéis ao vendedor.</li>'}</ul><p>O CAR é declarado pelo próprio dono e não prova posse. Compare com o nome do vendedor.</p><details><summary>Ver dados</summary><dl>${plano2(x).slice(0,60).map(q=>`<dt>${esc(q[0])}</dt><dd>${esc(q[1])}</dd>`).join('')}</dl></details>`}
function ligaPago(R){const P=$('.pago');$('#pgS').value=senhaMem;$('#pgS').oninput=e=>senhaMem=e.target.value;
  ligaRR(P);
  P.querySelectorAll('button[data-g]').forEach(b=>b.onclick=async()=>{const g=b.dataset.g,U=$('#pg'+g),L=g==='t'?PG_T:PG_V,x=g==='t'?{car:$('#pgC').value}:{doc:$('#pgD').value.replace(/\D/g,'')};
    if(!senhaMem){U.innerHTML='<li>Digite a senha da equipe.</li>';return}if(g==='v'&&![11,14].includes(x.doc.length)){U.innerHTML='<li>Confira o CPF ou CNPJ.</li>';return}
    b.disabled=true;U.innerHTML=L.map(l=>`<li id="r_${l[0]}"><b>${l[1]}</b><span>Consultando…</span></li>`).join('');
    const um=async l=>{let d;try{const r=await fetch('/api/raiox',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({senha:senhaMem,servico:l[0],...x})});d=await r.json()}catch(e){d={erro:'rede'}}const li=document.getElementById('r_'+l[0]);if(li)li.lastElementChild.innerHTML=respPago(d);return d};
    const p=await um(L[0]);if(p.erro==='senha'||p.erro==='sem_senha')U.innerHTML=`<li>${respPago(p)}</li>`;else await Promise.all(L.slice(1).map(um));b.disabled=false})}
function plano2(o,pre=''){const r=[];for(const [k,v] of Object.entries(o||{})){if(v==null||v===''||/receipt|normalizado|signature/i.test(k))continue;const n=(pre?pre+' ':'')+k.replace(/_/g,' ');if(Array.isArray(v))v.slice(0,8).forEach((y,i)=>typeof y==='object'?r.push(...plano2(y,n+' '+(i+1))):r.push([n,y]));else if(typeof v==='object')r.push(...plano2(v,n));else r.push([n,v===true?'sim':v===false?'não':v])}return r}
function respPago(d){const m={senha:'Senha incorreta.',sem_senha:'As consultas pagas ainda não foram ligadas no servidor.',sem_chave:'Falta ligar a chave desta fonte no servidor.',doc:'Documento inválido.',incra:'Código do Incra inválido.',chave_recusada:'A Registro Rural recusou a chave. Confira a chave e o saldo da conta.',car:'Código do CAR inválido.',rede:'Sem conexão. Tente de novo.'};
  if(d.erro)return esc(m[d.erro]||'A fonte não respondeu: '+(d.msg||'erro'));if(d.vazio)return 'Nada encontrado.';
  const x=d.dados||{},n=x.conseguiu_emitir_certidao_negativa??x.conseguiu_emitir,l=plano2(x).slice(0,60),pdf=/^https:\/\//.test(d.pdf||'')?` <a target="_blank" rel="noopener" href="${esc(d.pdf)}">Abrir comprovante</a>`:'';
  return `${n===true?'Certidão emitida. Confira o resultado.':n===false?'<strong class="s-red">Não saiu certidão negativa. Veja os detalhes.</strong>':'Resposta recebida.'}${pdf}${l.length?`<details><summary>Ver dados</summary><dl>${l.map(q=>`<dt>${esc(q[0])}</dt><dd>${esc(q[1])}</dd>`).join('')}</dl></details>`:''}`}
function leitura(D){const I=[],T=atual.T,a=(s,t,r,d)=>I.push({s,t,r,d:d||''});
  if(D.anel){
    a('ok',`${D.anel.length} vértices lidos`,`${D.tipo}${D.ocr?', lido da imagem':''}. Confira o desenho no mapa.`,`<div class="corr"><p>Se algum número saiu errado, corrija aqui, uma linha por vértice.</p><textarea id="corr" rows="${Math.min(12,D.anel.length+1)}" aria-label="Coordenadas dos vértices">${D.utm?D.utm.map((p,i)=>`P${String(i+1).padStart(2,'0')} E ${nf(p[0],3)} N ${nf(p[1],3)}`).join('\n'):D.anel.map(p=>`${p[1].toFixed(7)} ${p[0].toFixed(7)}`).join('\n')}</textarea><button id="corrir">Refazer com estas coordenadas</button><p id="corrmsg" class="s-red"></p></div>`);
    if(D.cruzado)a('red','O contorno se cruza','Alguma coordenada está trocada ou foi lida errada.','<p>Compare com o documento e corrija a lista de vértices acima. O resultado abaixo não é confiável até lá.</p>');
    if(D.areaDoc){const e=Math.abs(D.areaDoc-D.areaCalc)/D.areaDoc;a(e<.005?'ok':e<.02?'amb':'red',e<.005?'A área confere':'A área não bate',`O documento diz ${nf(D.areaDoc,2)} m² e as coordenadas dão ${nf(D.areaCalc,2)} m².`,e<.005?'<p>Bom sinal: as coordenadas foram lidas certo e o documento é coerente.</p>':'<p>Pode ser erro do documento ou da leitura. Confira os vértices com o original e peça ao topógrafo para corrigir, se for o caso.</p>')}
    else a('na','O documento não informa a área',`Pelas coordenadas, são ${nf(D.areaCalc)} m².`);
    if(D.ladosErr?.length)a('amb',D.ladosErr.length===1?'Um lado não bate':`${D.ladosErr.length} lados não batem`,'As distâncias escritas não combinam com as coordenadas.',`<ul>${D.ladosErr.map(x=>`<li>Do vértice ${x.i+1} ao ${(x.i+1)%D.anel.length+1}: o texto diz ${nf(x.d,2)} m, as coordenadas dão ${nf(x.c,2)} m.</li>`).join('')}</ul><p>Peça a correção antes da escritura ou do registro.</p>`)}
  else a('amb','Documento sem coordenadas','Só traz medidas, sem dizer o ponto exato.','<p>Peça um levantamento topográfico com memorial georreferenciado. Sem isso, não dá para ter certeza de qual terreno está sendo vendido.</p>');
  (D.avisos||[]).forEach(x=>a('amb',x[0],x[1]));
  if(D.matricula)a('na',`Matrícula ${esc(D.matricula)} citada`,'Peça a certidão atualizada dela no cartório.');
  else if(D.posse)a('amb','O documento é de posse','Ele transfere a posse, não a propriedade.','<p>Peça a cadeia completa de cessões e a consulta ao Idace.</p>');
  return `<h3>Leitura do documento</h3>${I.map(item).join('')}`}
/* Exportar (PDF, impressão, KML) é liberado por conta, no painel de acessos. A equipe sempre pode. */
const podeExportar=()=>!document.documentElement.classList.contains('sem-exporta');
function pedeExporta(){let d=$('#semExp');
  if(!d){d=document.createElement('dialog');d.id='semExp';d.className='parc';d.setAttribute('aria-labelledby','semExpT');
    d.innerHTML=`<h2 id="semExpT">Exportar o relatório</h2><p>Salvar em PDF, imprimir e baixar o KML são liberados conta a conta pela Terra Ventos.</p><p>Você pode seguir consultando na tela e enviar o resumo pelo WhatsApp. Para levar o relatório completo, peça a liberação.</p><div class="parc-a"><a class="pri" target="_blank" rel="noopener" href="https://wa.me/5585985572807?text=${encodeURIComponent('Olá! Quero liberar a exportação do relatório do Raio-X na minha conta.')}">Pedir liberação no WhatsApp</a><button type="button" data-x>Fechar</button></div>`;
    document.body.appendChild(d);d.querySelector('[data-x]').onclick=()=>d.close()}
  d.showModal()}
function baixaKML(T){const x=`<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${esc(T.nome)}</name><Placemark><name>${esc(T.nome)}</name><Style><LineStyle><color>ff8ad5ff</color><width>3</width></LineStyle><PolyStyle><color>388ad5ff</color></PolyStyle></Style><Polygon><outerBoundaryIs><LinearRing><coordinates>${[...T.anel,T.anel[0]].map(p=>p[0].toFixed(8)+','+p[1].toFixed(8)+',0').join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>`;
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([x],{type:'application/vnd.google-earth.kml+xml'}));a.download=T.nome.normalize('NFD').replace(/[^\w -]/g,'').trim().slice(0,60)+'.kml';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5e3)}

/* ---------- desenho ---------- */
let pts=null,rasc=null;
const pinta=()=>{rasc&&map.removeLayer(rasc);if(!pts?.length)return;rasc=L.featureGroup([L.polygon(pts,{color:'#ffd58a',weight:3,dashArray:'6 6'}),...pts.map(p=>L.circleMarker(p,{radius:6,color:'#15242f',weight:2,fillColor:'#ffd58a',fillOpacity:1}))]).addTo(map)};
const sai=()=>{pts=null;rasc&&map.removeLayer(rasc);rasc=null;$('#desenhoBar').hidden=true;map.getContainer().style.cursor='';map.doubleClickZoom.enable()};
$('#btDesenhar').onclick=()=>{limpa();pts=[];$('#desenhoBar').hidden=false;map.getContainer().style.cursor='crosshair';map.doubleClickZoom.disable();document.querySelector('.mapa').scrollIntoView({block:'start'});if(map.getZoom()<15)map.setZoom(15)};
map.on('click',e=>{if(pts){pts.push([e.latlng.lat,e.latlng.lng]);pinta()}});
$('#dUndo').onclick=()=>{pts.pop();rasc&&map.removeLayer(rasc);pinta()};$('#dX').onclick=sai;
$('#dFim').onclick=()=>{if(pts.length<3){$('#desenhoBar span').textContent='Marque pelo menos 3 cantos';return}const a=pts.map(p=>[p[1],p[0]]);sai();$('#escolha').hidden=true;roda({nome:'Área desenhada no mapa',anel:a},true)};

liga('uc',true).catch(()=>{});liga('marinha',true).catch(()=>{});
window.__raiox={analisa,roda,abre,zonasEm,map,dado,liga,limpa,PRAIAS,nf,esc,fecha(){vez++;contorno&&map.removeLayer(contorno);contorno=null;atual=null;limpa();$('#res').innerHTML=''}};
document.dispatchEvent(new Event('raiox-pronto'));
/* link que abre o mapa num ponto, com camadas: /app?ver=lat,lon,zoom&camadas=zeec,mz */
{const u=new URLSearchParams(location.search),v=(u.get('ver')||'').split(',').map(Number);if(v.length===3&&v.every(Number.isFinite)){map.setView([v[0],v[1]],v[2],{animate:false});(u.get('camadas')||'').split(',').filter(k=>CAM.some(c=>c[0]===k)).forEach(k=>liga(k,true).catch(()=>{}))}}
/* nome do arquivo do PDF: o navegador sugere o título da página. Enquanto imprime, o título vira "Raio-X - terreno - município - área - data";
   depois volta ao normal. Sem isso, todo PDF sai com o mesmo nome. */
const TIT0=document.title;
function tituloPDF(R){const T=R.T,n=(T.nome||'').replace(/\.(kmz|kml|pdf|docx?|jpe?g|png|heic|webp)$/i,'').replace(/[\\/:*?"<>|]+/g,' ').replace(/\s+/g,' ').trim(),d=new Date(),p=x=>String(x).padStart(2,'0');
  return ['Raio-X',n.length>2?n.slice(0,60):'',R.mun||'',T.area>=1e5?nf(T.area/1e4,2)+' ha':nf(T.area)+' m²',`${p(d.getDate())}-${p(d.getMonth()+1)}-${d.getFullYear()}`].filter(Boolean).join(' - ')}
addEventListener('beforeprint',()=>{if(atual&&!atual.fora&&$('#res .verd'))document.title=tituloPDF(atual)});
addEventListener('afterprint',()=>{document.title=TIT0});
})();
/* ao imprimir pelo menu do navegador (sem o botão Salvar em PDF), abre os grupos e os itens para nada ficar de fora do papel */
addEventListener('beforeprint',()=>document.querySelectorAll('#res .it,#res .grp').forEach(d=>d.open=true));
