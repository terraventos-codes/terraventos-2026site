(()=>{'use strict';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=(n,d=0)=>n.toLocaleString('pt-BR',{maximumFractionDigits:d,minimumFractionDigits:d});
const WA='5585985572807';
const PRAIAS=[['Bitupitá',-2.8915,-41.2733,14],['Curimãs',-2.893,-41.222,14],['Tatajuba',-2.8545,-40.690,14],['Guriú',-2.846,-40.590,14],['Preá',-2.818,-40.413,15],['Barrinha',-2.813,-40.353,15],['Ilha do Guajiru',-2.886,-39.915,14],['Icaraizinho',-3.022,-39.646,14]];
/* Exemplo: terreno da própria Terra Ventos no Preá, do KML enviado pelo Bernardo */
const EXEMPLO={nome:'Exemplo: terreno no Preá',anel:[[-40.4062837,-2.8193302],[-40.4060114,-2.8192722],[-40.4059866,-2.8195076],[-40.4059752,-2.8196162],[-40.4059647,-2.8197163],[-40.4059459,-2.8198952],[-40.4060815,-2.8199248],[-40.4060771,-2.8199613],[-40.4061968,-2.8199924],[-40.4062152,-2.8198853],[-40.4062588,-2.819521]]};

/* ---------- mapa ---------- */
const map=L.map('map',{zoomControl:false,maxZoom:20,attributionControl:true}).setView([-2.85,-40.42],10);
L.control.zoom({position:'topleft'}).addTo(map);
map.attributionControl.setPrefix(false);
L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:17,maxZoom:20,attribution:'Imagem: Esri, Maxar, Earthstar Geographics'}).addTo(map);
$('#praias').innerHTML=PRAIAS.map((p,i)=>`<button data-i="${i}">${p[0]}</button>`).join('');
$('#praias').onclick=e=>{const b=e.target.closest('button');if(!b)return;const p=PRAIAS[b.dataset.i];map.setView([p[1],p[2]],p[3])};

/* ---------- dados ---------- */
const cache={};
function dado(n){return cache[n]??=fetch(`/app/dados/${n}.json`).then(r=>{if(!r.ok)throw Error(n);return r.json()}).then(d=>{
  const fs=d.features||[d];for(const f of fs)f.bb=bbox(f.geometry);return {type:'FeatureCollection',features:fs}}).catch(e=>{delete cache[n];throw e});}
function bbox(g){let a=1e9,b=1e9,c=-1e9,d=-1e9;(function r(x){if(typeof x[0]==='number'){a=Math.min(a,x[0]);b=Math.min(b,x[1]);c=Math.max(c,x[0]);d=Math.max(d,x[1])}else x.forEach(r)})(g.coordinates);return[a,b,c,d]}

const CAM=[['uc','Unidades de conservação','#5fc28a'],['ti','Terras indígenas','#e2793f'],['geo','Dunas e áreas alagáveis','#f3d489'],['sigef','Imóveis certificados (SIGEF)','#6fc7ea'],['car','Cadastro ambiental (CAR)','#ffffff'],['marinha','Terreno de marinha (SPU)','#3f8cff'],['emb','Embargos ambientais','#ff5a45'],['anm','Processos de mineração','#c9b6a0'],['mata','Área da Lei da Mata Atlântica','#2f9e6b'],['arq','Sítios arqueológicos','#d3a4ff']];
const lay={};
$('#painelCamadas').innerHTML=CAM.map(c=>`<label><input type="checkbox" value="${c[0]}"><i style="background:${c[2]};box-shadow:0 0 0 1px #0003"></i>${c[1]}</label>`).join('');
$('#btCamadas').onclick=()=>{const p=$('#painelCamadas');p.hidden=!p.hidden;$('#btCamadas').setAttribute('aria-expanded',!p.hidden)};
const canvas=L.canvas({padding:.3});
async function liga(k,on){const c=CAM.find(x=>x[0]===k);$(`#painelCamadas input[value=${k}]`).checked=on;
  if(!on){lay[k]&&map.removeLayer(lay[k]);return}
  if(!lay[k]){const d=await dado(k);lay[k]=L.geoJSON(d,{renderer:canvas,interactive:false,style:{color:c[2],weight:k==='car'?.7:1.5,fillColor:c[2],fillOpacity:k==='car'?.02:k==='sigef'?.07:.16}})}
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
async function analisa(t){
  const c=t.anel.reduce((a,p)=>[a[0]+p[0]/t.anel.length,a[1]+p[1]/t.anel.length],[0,0]),pj=plano(c[0],c[1]),m=t.anel.map(pj);
  const T={...t,c,pj,m,lim:areaMP(polygonClipping.union([m])),area:areaAnel(m),per:perim(m),bb:bbox({coordinates:t.anel})};
  if(T.area<1)throw Error('O contorno do terreno não tem área. Confira o arquivo.');
  const cob=await cruza('strip',T);
  if(!cob.length||cob[0].pct<99)return {T,fora:true};
  const V=await vivo(T);
  if(V.emb){const o=await dado('emb');V.emb.features.push(...o.features.filter(f=>f.properties.o!=='IBAMA'))}
  const [mata,marin,lpm,rip,auto,anm]=await Promise.all([cruza('mata',T),cruza('marinha',T),dado('lpm'),cruza('rip',T,150),cruza('auto',T,500),cruza('anm',T)]);
  const ltm=dist(T.m,lpm.features.filter(f=>f.properties.k==='ltm').map(f=>f.geometry.coordinates.map(T.pj)));
  const [uc,ti,quil,ass,sig,car,emb,arq,geo,ag,mun,costa]=await Promise.all([cruza('uc',T),cruza('ti',T,500),cruza('quil',T,500),cruza('assent',T),cruza('sigef',T),cruza(V.car||'car',T),cruza(V.emb||'emb',T,500),cruza('arq',T,500),cruza('geo',T),cruza('agua',T,100),cruza('mun',T),dado('costa')]);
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
  if(ass.length)add('red','Dentro de assentamento rural',esc(ass[0].p.n)+'.','<p>Lotes de reforma agrária têm restrição de venda. Consulte o Incra e um advogado.</p>','Incra via Ibama','posse');
  /* ambiental */
  /* a SPU deixou um vazio em frente à vila do Preá: só vale se a praia mais próxima do terreno estiver demarcada */
  let pp=null,pd=1e9;for(const f of costa.features){const l=f.geometry.coordinates.map(pj);for(let i=1;i<l.length;i++){const a=l[i-1],b=l[i],x=b[0]-a[0],y=b[1]-a[1],q=x*x+y*y,k=q?Math.max(0,Math.min(1,-(a[0]*x+a[1]*y)/q)):0,z=[a[0]+k*x,a[1]+k*y],h=Math.hypot(...z);if(h<pd){pd=h;pp=z}}}
  let dl=1e9;for(const f of lpm.features)if(f.properties.k==='lpm'){const l=f.geometry.coordinates.map(pj);for(let i=1;i<l.length;i++)dl=Math.min(dl,dps(pp,l[i-1],l[i]))}
  const mc=dl<150||marin.length>0;
  if(marin.length)add('red','Dentro de terreno de marinha',`${pc(marin[0].pct)} está na faixa da União já demarcada pela SPU.`,'<p>Nessa faixa a área é da União. O particular tem só ocupação ou aforamento, com inscrição (RIP) e taxas na SPU. Peça o número do RIP e a certidão de autorização de transferência antes de pagar.</p>','SPU, trecho Guriú a Preá, aprovado em 17/01/2019','amb');
  else if(mc)add(ltm<60?'amb':'ok',ltm<60?'Colado no terreno de marinha':'Fora do terreno de marinha demarcado',`O limite da União passa a ${nf(ltm)} m.`,'<p>O traçado oficial tem margem de erro. Se o terreno encosta nele, peça a consulta da SPU.</p>','SPU, trecho Guriú a Preá, aprovado em 17/01/2019','amb');
  if(rip.length)add('amb','Imóvel da União cadastrado ao lado',`${rip.length===1?'Um registro':rip.length+' registros'} da SPU a menos de 150 m.`,`<ul>${rip.slice(0,5).map(x=>`<li>RIP ${esc(x.p.r)}, ${esc(x.p.c.toLowerCase())}, ${esc(x.p.u.toLowerCase())}, a ${nf(x.d)} m</li>`).join('')}</ul><p>A posição desses registros costuma ser aproximada. Pergunte ao vendedor se o terreno tem RIP.</p>`,'SPU, novembro de 2026','posse');
  if(anm.length)add('amb','Processo de mineração sobre a área',`${anm.length===1?'Há um pedido':'Há '+anm.length+' pedidos'} na ANM.`,`<ul>${anm.slice(0,5).map(x=>`<li>${esc(x.p.p)}: ${esc(x.p.s||'substância não informada')}, ${esc(x.p.f.toLowerCase())}</li>`).join('')}</ul><p>É comum no litoral e raramente impede a compra, mas o titular pode ter direito de pesquisar ou explorar o subsolo.</p>`,'ANM via Ibama','posse');
  if(auto.length)add('amb','Multas ambientais por perto',`${auto.length===1?'Uma autuação':auto.length+' autuações'} em um raio de 500 m.`,`<ul>${auto.slice(0,6).map(x=>`<li>${esc(x.p.o)}, ${esc(x.p.d||'sem data')}: ${esc((x.p.t||'').toLowerCase())}${x.d>1?`, a ${nf(x.d)} m`:''}</li>`).join('')}</ul><p>Mostra o tipo de problema que os fiscais encontram na vizinhança. A posição é a informada no auto e pode ser imprecisa.</p>`,'Semace, 2012 a 2023, e ICMBio, 2026','amb');
  if(mar<33)add('red','Na faixa da praia',`Cerca de ${nf(mar)} m da linha de costa.`,'<p>É provável que haja terreno de marinha, da União, e a faixa livre de 33 m do zoneamento costeiro. Só a SPU confirma o limite.</p>','Linha de costa do IBGE, aproximada','amb');
  else if(mar<=300)add('amb','Perto do mar',`Cerca de ${nf(Math.round(mar/5)*5)} m da linha de costa.`,'<p>A menos de 300 m da preamar pode haver área de preservação em restinga (Conama 303/2002). Peça também a consulta de terreno de marinha na SPU. A distância é aproximada, porque a praia muda.</p>','Linha de costa do IBGE, aproximada','amb');
  else add('ok','A mais de 300 m do mar',`Cerca de ${nf(Math.round(mar/10)*10)} m da linha de costa.`,'<p>Terreno de marinha também existe em margens de rios e gamboas com maré. Se houver uma por perto, consulte a SPU.</p>','Linha de costa do IBGE, aproximada','amb');
  const PI=uc.filter(x=>x.p.g==='Proteção Integral'),US=uc.filter(x=>x.p.g!=='Proteção Integral');
  if(PI.length)add('red','Dentro de unidade de proteção integral',PI.map(x=>esc(x.p.n)).join(', ')+'.','<p>Nessas áreas não se pode construir para uso privado. Consulte o órgão gestor e um advogado.</p>','MMA/CNUC, agosto de 2026','amb');
  if(US.length)add('amb','Dentro de área de proteção ambiental',US.map(x=>esc(x.p.n)).join(', ')+'.',US.map(x=>`<p>${esc(x.p.ato)}. Esfera ${esc(x.p.e.toLowerCase())}, plano de manejo: ${esc(x.p.pm.toLowerCase())}. Gestor: ${esc(x.p.org)}.</p>`).join('')+'<p>Em geral admite construção, com regras próprias. Peça ao gestor o que é permitido neste ponto.</p>','MMA/CNUC, agosto de 2026','amb');
  if(!uc.length)add('ok','Fora de unidade de conservação','Nada encontrado nesta base.','<p>A zona de amortecimento, em volta do Parque de Jericoacoara, não está neste mapa e pode ter exigências.</p>','MMA/CNUC, agosto de 2026','amb');
  const gv=geo.filter(x=>x.pct>=1);
  if(gv.length)add('amb',gv.some(x=>x.p.k==='dunas')?'Mapeado como região de dunas':'Terreno de ambiente sensível',gv.map(x=>`${pc(x.pct)} em ${GEO[x.p.k]}`).join(', ')+'.','<p>O mapa do IBGE é regional, na escala 1:250.000: vilas inteiras aparecem como dunas. Serve de alerta, não de prova. Um laudo no local mostra se há duna, restinga, mangue ou apicum protegidos por lei.</p>','IBGE, geomorfologia 1:250.000','amb');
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
  return {T,I,mun:mun[0]?.p.n||'',mar,mc,car:car.map(x=>x.p.c)}}

const NA=[
 ['Terreno de marinha (SPU)','A SPU demarcou a costa do Guriú ao Preá, menos a frente da vila do Preá. Aqui é preciso pedir.','https://www.gov.br/gestao/pt-br/assuntos/patrimonio-da-uniao','Site da SPU'],
 ['Zoneamento costeiro do Ceará (ZEEC)','Os mapas ficam na PEDEA, do governo do estado.','https://pedea.sema.ce.gov.br/portal/','Abrir a PEDEA'],
 ['Títulos e posses no Idace','A malha fundiária do estado é consultada na plataforma Terra.CE.','https://www.idace.ce.gov.br/','Site do Idace'],
 ['Matrícula, ônus e penhoras','Só a certidão do cartório mostra o dono e as dívidas do imóvel.','https://ridigital.org.br/','Pedir certidão'],
 ['Zoneamento municipal','A prefeitura diz se é zona urbana e o que se pode construir.','','']];

const IC={red:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 2h8l6 6v8l-6 6H8l-6-6V8z"/><path d="M12 7v6M12 16.6v.4" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>',amb:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.5 23 21.5H1z"/><path d="M12 9.5v5M12 18v.3" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/></svg>',ok:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="m7.5 12.3 3 3 6-6.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',na:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10" stroke-dasharray="3.4 3"/><path d="M8 12h8" stroke-linecap="round"/></svg>'};
const ST={red:'Alerta',amb:'Atenção',ok:'Sem registro',na:'Falta verificar'};
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const item=x=>`<details class="it"><summary><i class="s-${x.s}" role="img" aria-label="${ST[x.s]}">${IC[x.s]}</i><div><b>${x.t}</b><span>${cap(x.r)}</span></div></summary><div class="d">${x.d}${x.f?`<p class="fonte">Fonte: ${x.f}</p>`:''}</div></details>`;

function docs(tipo,R){const h=k=>R.I.some(i=>i.s!=='ok'&&k.test(i.t)),l=[];
  l.push(['Planta e memorial com ART ou TRT','Assinados por profissional, com coordenadas SIRGAS 2000.']);
  if(tipo!=='posse')l.push(['Certidão de inteiro teor da matrícula, com ônus e ações','Emitida há menos de 30 dias.']);
  if(tipo!=='matricula'){l.push(['Cadeia da posse completa','Todas as cessões, da primeira até o vendedor, com firma reconhecida.'],['Declaração dos vizinhos confrontantes','Confirma os limites e que não há disputa.'],['Provas de ocupação','IPTU ou ITR, conta de luz, fotos antigas, cercas.'],['Certidão do Idace','Diz se a área é do Estado, titulada ou devoluta.'],['Busca no cartório de imóveis','Para saber se alguém tem matrícula sobre a área.'])}
  if(h(/SIGEF|Incra/))l.push(['Certidão da matrícula-mãe apontada no SIGEF','E o documento que liga o lote a ela.']);
  l.push(['Consulta de terreno de marinha na SPU',R.mar<=300?'Prioridade: o terreno está perto do mar.':'Confirma se a União tem domínio sobre a área.']);
  l.push([`Certidão de zoneamento da prefeitura${R.mun?' de '+esc(R.mun):''}`,'Urbana ou rural, lote mínimo e o que se pode construir.']);
  if(h(/proteção|dunas|sensível|mar|praia|Lagoa/))l.push(['Consulta ambiental na Semace ou no órgão municipal','Pergunte por escrito se o ponto é edificável.']);
  l.push(['IPTU ou ITR e débitos do imóvel na prefeitura','Veja em nome de quem está. Se for de um dono antigo, a dívida acompanha o imóvel.'],['Certidão de protesto do vendedor','No cartório de protesto ou no site do CENPROT.']);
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
function certidoes(R){const m=marcados(R);return CERT.map(g=>`<h4>${g[0]}</h4><ul class="chk">${g[1].map(d=>`<li><label><input type="checkbox" data-d="${d[0]}" ${m.includes(d[0])?'checked':''}><span>${d[0]}<small>${d[1]}</small></span></label>${d[2]?`<a class="emit" target="_blank" rel="noopener" href="${d[2]}" aria-label="Abrir o site: ${d[0]}">Abrir</a>`:''}</li>`).join('')}</ul>`).join('')}

/* ---------- tela ---------- */
let atual=null,contorno=null,tipo='posse',vez=0;
function erro(m){$('#erro').textContent=m||''}
function chave(R){return 'tv-raiox-'+R.T.c.map(x=>x.toFixed(5)).join('_')}
function marcados(R){try{return JSON.parse(localStorage.getItem(chave(R))||'[]')}catch(e){return R.mem||[]}}
function checklist(R){const m=marcados(R);return `<ul class="chk">${docs(tipo,R).map(d=>`<li><label><input type="checkbox" data-d="${d[0]}" ${m.includes(d[0])?'checked':''}><span>${d[0]}<small>${d[1]}</small></span></label></li>`).join('')}</ul>`}
function mostra(R){
  atual=R;const {T,I}=R;
  if(R.fora){$('#res').innerHTML=`<div class="verd"><p class="nome">${esc(T.nome)}</p><h2>Fora da área coberta</h2><p>Por enquanto o Raio-X cobre a faixa de até 9 km da costa, de Bitupitá a Icaraizinho. Este terreno está fora dela, ou só em parte dentro, então não há resultado confiável.</p></div>`;return}
  const n=k=>I.filter(i=>i.s===k).length,r=n('red'),a=n('amb'),o={red:0,amb:1,ok:2};
  const tit=r?(r===1?'Um alerta grave para resolver antes':`${r} alertas graves para resolver antes`):a?(a===1?'Um ponto pede atenção':`${a} pontos pedem atenção`):'Nenhum alerta nas bases consultadas';
  const txt=T.doc?.cruzado?'Primeiro corrija as coordenadas lidas do documento.':r?'Não pague sinal antes de esclarecer os itens em vermelho com um advogado.':a?'Cada item em amarelo precisa de resposta antes de fechar negócio.':'É um bom começo, mas ainda faltam as verificações que nenhum mapa público responde.';
  const bl=g=>I.filter(i=>i.g===g).sort((x,y)=>o[x.s]-o[y.s]).map(item).join('');
  $('#res').innerHTML=`<div class="verd"><p class="nome">${esc(T.nome)}</p><h2 tabindex="-1">${tit}</h2><p>${txt}${T.aprox?' <strong>A posição foi marcada à mão, então tudo aqui é aproximado.</strong>':''}</p></div>
  <dl class="fatos"><div><dt>Área</dt><dd>${T.area>=1e5?nf(T.area/1e4,2)+' ha':nf(T.area)+' m²'}</dd></div><div><dt>Perímetro</dt><dd>${nf(T.per)} m</dd></div><div><dt>Município</dt><dd>${esc(R.mun)||'Na divisa'}</dd></div><div><dt>Até o mar</dt><dd>cerca de ${nf(R.mar<1000?Math.round(R.mar/10)*10:Math.round(R.mar/100)*100)} m</dd></div></dl>
  ${T.doc?leitura(T.doc):''}
  <h3>Posse e propriedade</h3>${bl('posse')}
  <h3>Meio ambiente</h3>${bl('amb')}
  <h3>O que falta verificar</h3><p class="sub">Nenhum mapa público responde a estes pontos. É onde entram cartório, órgão e advogado.</p>
  ${NA.filter(x=>!(R.mc&&/marinha/.test(x[0]))).map(x=>item({s:'na',t:x[0],r:x[1],d:x[2]?`<p><a target="_blank" rel="noopener" href="${x[2]}">${x[3]}</a></p>`:`<p>Procure a secretaria de urbanismo ou meio ambiente${R.mun?' de '+esc(R.mun):''}.</p>`})).join('')}
  <h3>Documentos para pedir</h3><p class="sub">O que o vendedor diz ter?</p>
  <div class="seg" id="seg">${[['posse','Só posse'],['matricula','Matrícula'],['nsei','Não sei']].map(x=>`<button data-t="${x[0]}" aria-pressed="${x[0]===tipo}">${x[1]}</button>`).join('')}</div>
  <div id="chk">${checklist(R)}</div>
  <h3>Certidões de quem vende</h3><p class="sub">Peça de cada vendedor e do cônjuge. Em posse, peça também de quem vendeu antes.</p>
  <div id="crt">${certidoes(R)}</div>
  ${painelPago(R)}
  <div class="acoes"><a class="pri" id="wa" target="_blank" rel="noopener">Falar com a Terra Ventos</a><button id="pdf">Salvar em PDF</button><button id="kml">Baixar KML</button><a target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${T.c[1].toFixed(6)},${T.c[0].toFixed(6)}">Abrir no Google Maps</a></div>`;
  if($('#corrir'))$('#corrir').onclick=()=>{const R2=Leitor.le($('#corr').value);if(!R2.anel){$('#corrmsg').textContent='Preciso de pelo menos 3 linhas com E e N.';return}usaDoc({...T.doc,...R2,areaDoc:T.doc.areaDoc,areas:T.doc.areas,tipo:T.doc.tipo,matricula:T.doc.matricula,ladosErr:null,lados:null,avisos:T.doc.avisos,confere:T.doc.areaDoc?Math.abs(T.doc.areaDoc-R2.areaCalc)/T.doc.areaDoc<.02:undefined},T.nome)};
  $('#kml').onclick=()=>baixaKML(T);
  $('#wa').href=`https://wa.me/${WA}?text=${encodeURIComponent(`Olá! Fiz o Raio-X de um terreno${R.mun?' em '+R.mun:''} (${nf(T.area)} m²). Resultado: ${tit.toLowerCase()}. Localização: https://www.google.com/maps/search/?api=1&query=${T.c[1].toFixed(6)},${T.c[0].toFixed(6)}. Quero ajuda para verificar a documentação.`)}`;
  ligaPago(R);
  $('#pdf').onclick=()=>{document.querySelectorAll('.it').forEach(d=>d.open=true);map.invalidateSize();if(contorno)map.fitBounds(contorno.getBounds(),{padding:[30,30],maxZoom:18,animate:false});setTimeout(()=>print(),900)};
  $('#seg').onclick=e=>{const b=e.target.closest('button');if(!b)return;tipo=b.dataset.t;[...$('#seg').children].forEach(x=>x.setAttribute('aria-pressed',x===b));$('#chk').innerHTML=checklist(R)};
  $('#chk').onchange=$('#crt').onchange=e=>{const s=new Set(marcados(R));e.target.checked?s.add(e.target.dataset.d):s.delete(e.target.dataset.d);R.mem=[...s];try{localStorage.setItem(chave(R),JSON.stringify(R.mem))}catch(x){}};
}
async function roda(t,rola){const id=++vez;erro('');$('#res').innerHTML='<p class="load">Cruzando com as bases oficiais…</p>';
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
$('#btExemplo').onclick=()=>{limpa();roda(EXEMPLO,true)};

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
roda(EXEMPLO,false);
window.__raiox={analisa};
})();
