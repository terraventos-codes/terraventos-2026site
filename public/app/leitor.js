/* Lê coordenadas, medidas e dados de escrituras, contratos, memoriais e plantas. Roda só no aparelho. */
(function(raiz){'use strict';
const PRAIAS=[['bitupit','Bitupitá'],['curim[ãa]s','Curimãs'],['tatajuba','Tatajuba'],['guri[úu]','Guriú'],['pre[áa]\\b','Preá'],['castelhano|casteliano','Barrinha'],['barrinha','Barrinha'],['guajir[uú]','Ilha do Guajiru'],['icara[ií]','Icaraizinho']];
const num=s=>{s=String(s).replace(/\s/g,'');const v=s.lastIndexOf(','),p=s.lastIndexOf('.');
  if(v>=0&&p>=0)s=v>p?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');
  else if(v>=0)s=s.replace(',','.');
  else if(p>=0&&(s.split('.').length>2||/^\d{1,3}\.\d{3}$/.test(s)))s=s.replace(/\./g,'');
  return parseFloat(s)};
function utm(E,N,fuso){ /* UTM sul (GRS80) para lon/lat */
  const a=6378137,f=1/298.257222101,k0=.9996,n=f/(2-f),A=a/(1+n)*(1+n*n/4+n**4/64);
  const xi=(N-1e7)/(k0*A),et=(E-5e5)/(k0*A),b=[n/2-2*n*n/3+37*n**3/96,n*n/48+n**3/15,17*n**3/480];
  let x=xi,y=et;b.forEach((c,i)=>{const j=2*(i+1);x-=c*Math.sin(j*xi)*Math.cosh(j*et);y-=c*Math.cos(j*xi)*Math.sinh(j*et)});
  const ch=Math.asin(Math.sin(x)/Math.cosh(y)),d=[2*n-2*n*n/3-2*n**3,7*n*n/3-8*n**3/5,56*n**3/15];
  let la=ch;d.forEach((c,i)=>la+=c*Math.sin(2*(i+1)*ch));
  return [fuso*6-183+Math.atan2(Math.sinh(y),Math.cos(x))*180/Math.PI,la*180/Math.PI]}
const naReg=c=>c[0]>-42.2&&c[0]<-38.5&&c[1]<-2.4&&c[1]>-4.2;
const area=r=>{let s=0;for(let i=0,j=r.length-1;i<r.length;j=i++)s+=r[j][0]*r[i][1]-r[i][0]*r[j][1];return Math.abs(s)/2};
const lado=(r,i)=>{const a=r[i],b=r[(i+1)%r.length];return Math.hypot(a[0]-b[0],a[1]-b[1])};
function cruzaSi(r){const o=(a,b,c)=>Math.sign((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])),n=r.length;
  for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){if(i===0&&j===n-1)continue;const a=r[i],b=r[i+1],c=r[j],d=r[(j+1)%n];if(o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0)return true}return false}
/* acha pares E/N no texto, na ordem em que aparecem */
function paresUTM(t){const k=[];let m;
  const rN=/(^|[^\d.,])(9[.,\s]?\d{3}[.,\s]?\d{3}(?:\s?[.,]\s?\d{1,4})?)(?!\d)/g;
  while(m=rN.exec(t)){const d=m[2].replace(/\D/g,''),v=+(d.slice(0,7)+'.'+(d.slice(7)||0));if(v>9.5e6&&v<9.76e6)k.push({t:'N',v,i:m.index+m[1].length,f:rN.lastIndex})}
  const oc=k.slice(),rE=/(^|[^\d.,])0{0,2}([1-8]\d{2}[.,\s]?\d{3}(?:\s?[.,]\s?\d{1,4})?)(?!\d)/g;
  while(m=rE.exec(t)){const i=m.index+m[1].length,f=rE.lastIndex;rE.lastIndex=m.index+m[0].length;
    if(oc.some(n=>i<n.f&&f>n.i))continue;
    const d=m[2].replace(/\D/g,''),v=+(d.slice(0,6)+'.'+(d.slice(6)||0)),an=t.slice(Math.max(0,i-9),i);
    const rot=/(?:^|[^A-Za-zÀ-ú])(?:E|X|Este|Leste)\s*[(=:)\s]*$/i.test(an);
    const junto=oc.some(n=>{const g=n.i>=f?t.slice(f,n.i):t.slice(n.f,i);return g.length<26&&/^[\s;|,m=:.()\/NSEXYe-]*$/i.test(g)});
    if(rot||junto)k.push({t:'E',v,i,f})}
  k.sort((a,b)=>a.i-b.i);const out=[];
  for(let j=0;j<k.length-1;j++){const a=k[j],b=k[j+1];if(a.t!==b.t&&b.i-a.f<90){const an=t.slice(Math.max(0,a.i-46),a.i),l=[...an.matchAll(/\b([PMV]|Pt|E)\s?-?\s?(\d{1,3})\b/gi)].pop();
    out.push({p:a.t==='E'?[a.v,b.v]:[b.v,a.v],r:l?+l[2]:null,i:a.i,f:b.f});j++}}
  return out}
function paresGeo(t){const k=[];let m;
  const g=/(-)?\s?(\d{1,2})\s?[°ºo˚]\s?(\d{1,2})\s?['’′´]\s?(\d{1,2}(?:[.,]\d+)?)\s?(?:["”″]|''|’’)?\s?([SNWOEL])?(?![A-Za-zÀ-ú])/g;
  while(m=g.exec(t)){const v=+m[2]+m[3]/60+num(m[4])/3600,h=(m[5]||'').toUpperCase();
    if(v>=2.3&&v<4.3&&(h==='S'||m[1]))k.push({t:'a',v:-v,i:m.index,f:g.lastIndex});else if(v>38.5&&v<42.3&&(h==='W'||h==='O'||m[1]))k.push({t:'o',v:-v,i:m.index,f:g.lastIndex})}
  const d=/-\s?(\d{1,2}[.,]\d{4,})/g;while(m=d.exec(t)){const v=+m[1].replace(',','.');if(v>=2.3&&v<4.3)k.push({t:'a',v:-v,i:m.index,f:d.lastIndex});else if(v>38.5&&v<42.3)k.push({t:'o',v:-v,i:m.index,f:d.lastIndex})}
  k.sort((a,b)=>a.i-b.i);const out=[];for(let j=0;j<k.length-1;j++){const a=k[j],b=k[j+1];if(a.t!==b.t&&b.i-a.f<90){out.push({p:a.t==='o'?[a.v,b.v]:[b.v,a.v],i:a.i,f:b.f});j++}}return out}
/* junta os pares em contornos: fecha quando um vértice se repete */
const FIM=/(?:ponto|v[ée]rtice|marco|estaca) inicial|in[íi]cio d[ae]|fechando|encerrando|at[ée] o (?:v[ée]rtice|marco|ponto)\s*[PMV]?\s?-?\s?0*1\b/i;
function aneis(ps,tol,t){const R=[];let r=[];const eq=(a,b)=>Math.abs(a.p[0]-b.p[0])<tol&&Math.abs(a.p[1]-b.p[1])<tol;
  for(const x of ps){if(r.length>=3&&FIM.test(t.slice(r[r.length-1].f,x.i))&&!eq(r[0],x)){R.push(r);r=[]}
    if(r.length&&eq(r[r.length-1],x))continue;if(r.some(y=>eq(y,x))){if(r.length>=3){R.push(r);r=eq(R[R.length-1][0],x)?[]:[x]}continue}r.push(x)}
  if(r.length>=3)R.push(r);else if(!R.length&&r.length)R.push(r);
  return R}
function medidas(t){const M='(\\d{1,4}(?:[.,]\\d{1,3})?)\\s*(?:m\\b|mts?\\b|metros)(?:\\s*\\([^)]{0,60}\\))?',g=(re)=>{const m=re.exec(t);return m?num(m[1]):null};
  const x=new RegExp('(\\d{1,4}(?:[.,]\\d{1,2})?)\\s*(?:m|metros)?\\s*[x×]\\s*(\\d{1,4}(?:[.,]\\d{1,2})?)\\s*(?:m\\b|metros)','i').exec(t);
  let f=g(new RegExp(M+'\\s*(?:de|na|no)?\\s*(?:largura|frente|testada)','i'))??g(new RegExp('(?:frente|testada|largura)[^\\d]{0,60}'+M,'i'));
  let l=g(new RegExp(M+'\\s*(?:de|nos?|nas?)?\\s*(?:compriment\\w*|fundos|profundidade|laterais|cada lado|ambos os lados|extens[ãa]o)','i'))??g(new RegExp('(?:compriment\\w*|laterais|profundidade|fundos|lado direito|lado esquerdo)[^\\d]{0,60}'+M,'i'));
  if(!(f&&l)&&x){f=num(x[1]);l=num(x[2])}
  return f>=2&&l>=2&&f<=3000&&l<=3000?{f,l}:null}
function le(txt){
  const t=String(txt).replace(/[\u00a0\s]+/g,' ').replace(/[‘’`]/g,'’'),R={avisos:[]};
  const ar=[...t.matchAll(/[áa]rea[^\d]{0,60}?(\d[\d.,]*\d|\d)\s*(m²|m2|m\^2|metros quadrados|ha\b|hectares?)/gi)].map(m=>num(m[1])*(/^h/i.test(m[2])?1e4:1)).filter(v=>v>20);
  for(const m of t.matchAll(/[áa]rea\s*\((m²|m2|m|ha)\)\s*[:=]?\s*(\d[\d.,]*\d)/gi)){const v=num(m[2])*(/ha/i.test(m[1])?1e4:1);if(v>20&&!ar.includes(v))ar.push(v)}
  const pe=/per[ií]metro[^\d]{0,30}?(\d[\d.,]*\d)/i.exec(t);R.areaDoc=ar[0]||null;R.areas=ar;R.perDoc=pe?num(pe[1]):null;
  const ma=/matr[ií]cula\s*(?:de\s*)?(?:n[.º°o]*|sob o n[.º°o]*)?\s*[:.]?\s*(\d[\d.]{0,8}\d)/i.exec(t);R.matricula=ma?ma[1]:null;
  R.posse=/direitos possess[óo]rios|cess[ãa]o de (?:direitos|posse)|posseir|(?:transmiss[ãa]o|transfer[êe]ncia) d[ea] posse|direitos de posse/i.test(t);
  {const ti=[[/memorial descritivo|descri[çc][ãa]o deste per[ií]metro/i,'Memorial descritivo'],[/escritura p[úu]blica/i,'Escritura pública'],[/escritura particular/i,'Escritura particular'],[/cess[ãa]o (?:onerosa |de )/i,'Contrato de cessão'],[/compra e venda/i,'Contrato de compra e venda'],[/certid[ãa]o|livro n/i,'Matrícula ou certidão'],[/planta|prancha/i,'Planta']].map(([r,n])=>[t.search(r),n]).filter(x=>x[0]>=0).sort((a,b)=>a[0]-b[0]);R.tipo=ti.length?ti[0][1]:'Documento'}
  let q=null;for(const [re,n] of PRAIAS){const c=(t.match(new RegExp(re,'gi'))||[]).length;if(c&&(!q||c>q.c))q={n,c}}R.praia=q&&q.n;
  if(/SAD[\s-]?69|c[óo]rrego alegre/i.test(t)&&!/SIRGAS/i.test(t))R.avisos.push(['O documento usa um sistema antigo de coordenadas','SAD 69 ou Córrego Alegre. A posição no mapa pode ficar deslocada em dezenas de metros. Peça ao topógrafo a conversão para SIRGAS 2000.']);
  /* contornos */
  let c=[];const nota=(anel,m)=>{let s=0;if(R.areas.length){const e=Math.min(...R.areas.map(v=>Math.abs(m-v)/v));s+=e<.02?4:e<.1?2:0}return s+Math.min(anel.length,8)/10-(cruzaSi(anel)?1.5:0)};
  const up=paresUTM(t);
  for(let r of aneis(up,.05,t)){
    if(r.length>=4&&cruzaSi(r.map(x=>x.p))&&r.every(x=>x.r!=null)&&new Set(r.map(x=>x.r)).size===r.length)r=r.slice().sort((a,b)=>a.r-b.r);
    const p=r.map(x=>x.p),fz=[24,23,25].find(z=>p.every(v=>naReg(utm(v[0],v[1],z))));if(!fz)continue;
    c.push({utm:p,fuso:fz,anel:p.map(v=>utm(v[0],v[1],fz)),i:r[0].i,f:r[r.length-1].i,s:p.length>=3?nota(p,area(p)):-9})}
  for(const r of aneis(paresGeo(t),1e-7,t)){const p=r.map(x=>x.p).filter(naReg);if(!p.length)continue;const la=p[0][1]*Math.PI/180,pl=p.map(v=>[v[0]*111320*Math.cos(la),v[1]*110574]);c.push({geo:true,anel:p,utm:pl,i:r[0].i,f:r[r.length-1].i,s:p.length>=3?nota(pl,area(pl))-.05:-9.5})}
  c.sort((a,b)=>b.s-a.s||b.anel.length-a.anel.length);
  const un=[];for(const x of c)if(x.anel.length>=3&&!un.some(y=>Math.abs(area(y.utm)-area(x.utm))<area(y.utm)*.03&&Math.abs(y.anel[0][0]-x.anel[0][0])+Math.abs(y.anel[0][1]-x.anel[0][1])<2e-3))un.push(x);
  const av=R.avisos;R.opcoes=(un.length?un:c.slice(0,1)).map(x=>monta({...R,avisos:av.slice()},x));
  R.med=medidas(t);R.opcoes.forEach(o=>o.med=R.med);const pr=R.opcoes[0]||R;pr.opcoes=R.opcoes;return pr;
  function monta(R,b){
  if(b&&b.anel.length>=3){R.anel=b.anel;R.utm=b.geo?null:b.utm;R.fuso=b.fuso;R.areaCalc=area(b.utm);R.cruzado=cruzaSi(b.utm);
    if(R.areas.length){const e=R.areas.reduce((x,v)=>Math.abs(v-R.areaCalc)<Math.abs(x-R.areaCalc)?v:x);R.areaDoc=e;R.confere=Math.abs(e-R.areaCalc)/e<.02;}
    /* lados escritos no texto, conferidos com as coordenadas */
    const tr=t.slice(Math.max(0,b.i-60),b.f+900),ds=[...tr.matchAll(/azimute[^]{0,60}?["”″][^]{0,45}?dist[âa]ncia\s*(?:de\s*)?(\d[\d.,]*)\s*m|azimute[^]{0,60}?["”″][^]{0,30}?e\s+(\d[\d.,]*)\s*m\b/gi)].map(m=>num(m[1]||m[2])).slice(0,b.utm.length);
    if(ds.length===b.utm.length){R.lados=ds.map((d,i)=>({d,c:lado(b.utm,i)}));const er=R.lados.map((x,i)=>({...x,i})).filter(x=>Math.abs(x.d-x.c)>Math.max(.5,x.c*.02));R.ladosErr=er}
    const mc=/(?:MC\s*[-:]?|meridiano central[^\d]{0,14})\s*(39|45|33)/i.exec(t);if(b.fuso&&mc&&{39:24,45:23,33:25}[mc[1]]!==b.fuso)R.avisos.push([`Meridiano central errado no documento`,`O texto diz ${mc[1]}°, mas as coordenadas só caem no litoral do Ceará com o ${b.fuso===24?39:b.fuso===23?45:33}°. Usei o certo no mapa. Peça a correção antes de levar ao cartório.`]);
  }else if(b)R.ponto=b.anel[0];
  return R}
}
/* ---------- arquivos ---------- */
const script=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(Error('rede'));document.head.append(s)});
let pdfjs,ocr;
async function motor(){if(!ocr){if(!raiz.Tesseract)await script('/app/lib/ocr/tesseract.min.js');
  const L=location.origin+'/app/lib/ocr/';ocr=raiz.Tesseract.createWorker('por',1,{workerPath:L+'worker.min.js',corePath:L+'tesseract-core-simd-lstm.wasm.js',langPath:L,gzip:true,workerBlobURL:false}).catch(e=>{ocr=null;throw e})}return ocr}
async function ocrImg(fonte){const w=await motor();let t=(await w.recognize(fonte)).data.text;
  if(!le(t).anel&&/\b9[.,]?6\d\d[.,]?\d{3}|UTM|coordenad|escala|planta/i.test(t)){await w.setParameters({tessedit_pageseg_mode:'11'});const u=(await w.recognize(fonte)).data.text;await w.setParameters({tessedit_pageseg_mode:'3'});if(le(u).anel)t=u}
  return t}
function tela(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
async function imagem(blob){let b;try{b=await createImageBitmap(blob,{imageOrientation:'from-image'})}catch(e){throw Error('imagem')}
  const k=Math.min(3,Math.max(.2,Math.sqrt(5.5e6/(b.width*b.height)))),c=tela(Math.round(b.width*k),Math.round(b.height*k)),x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.filter='grayscale(1)';x.drawImage(b,0,0,c.width,c.height);return c}
const bom=R=>R.anel&&(R.confere||(R.lados&&!R.ladosErr.length));
async function arquivo(file,diz,parou){
  const b=new Uint8Array(await file.arrayBuffer()),n=file.name.toLowerCase();let txt='',ocrUsado=false,paginas=1;
  const olha=async(lista,pega)=>{ocrUsado=true;let achou=0;for(let i=0;i<lista.length;i++){if(parou())throw Error('parou');diz(`Lendo a imagem ${i+1} de ${lista.length}. Pode levar alguns segundos por página.`);txt+='\n'+await ocrImg(await pega(lista[i]));const R=le(txt);if(bom(R))break;if(R.anel&&++achou>2)break}};
  if(b[0]===0x25&&b[1]===0x50){diz('Abrindo o PDF…');
    pdfjs??=await import('/app/lib/pdf/pdf.min.mjs');pdfjs.GlobalWorkerOptions.workerSrc='/app/lib/pdf/pdf.worker.min.mjs';
    let d;try{d=await pdfjs.getDocument({data:b,isEvalSupported:false}).promise}catch(e){throw Error(/password/i.test(e.name+e.message)?'senha':'pdf')}
    paginas=d.numPages;const semTexto=[];
    for(let i=1;i<=Math.min(paginas,60);i++){const p=await d.getPage(i),c=await p.getTextContent();let y=null,s='';for(const it of c.items){if(!('str' in it))continue;const yy=it.transform[5];if(y!==null&&Math.abs(yy-y)>2)s+=' ';s+=it.str+(it.hasEOL?' ':'');y=yy}
      if(s.replace(/\s/g,'').length<80)semTexto.push(i);txt+='\n'+s}
    const R=le(txt);
    if(!R.anel&&semTexto.length)await olha(semTexto.slice(0,25),async i=>{const p=await d.getPage(i),v0=p.getViewport({scale:1}),k=Math.min(4,Math.sqrt(4.6e6/(v0.width*v0.height))),v=p.getViewport({scale:k}),c=tela(Math.round(v.width),Math.round(v.height));await p.render({canvas:c,canvasContext:c.getContext('2d'),viewport:v}).promise;return c});
  }else if(b[0]===0x50&&b[1]===0x4b){diz('Abrindo o documento…');const z=raiz.fflate.unzipSync(b,{filter:e=>(/^word\/(document|footnotes)\.xml$/.test(e.name)&&e.originalSize<3e7)||(/^word\/media\/.+\.(png|jpe?g)$/i.test(e.name)&&e.originalSize>6e4&&e.originalSize<2e7)});
    const dec=new TextDecoder(),x=z['word/document.xml'];if(!x)throw Error('formato');
    txt=new DOMParser().parseFromString(dec.decode(x).replace(/<\/w:p>|<w:tab\/>|<w:br\/>|<\/w:tc>/g,' $&'),'text/xml').documentElement.textContent;
    if(!le(txt).anel){const im=Object.keys(z).filter(k=>/media/.test(k)).slice(0,10);if(im.length)await olha(im,k=>imagem(new Blob([z[k]])))}
  }else if(/^image\//.test(file.type)||/\.(jpe?g|png|webp|heic|heif)$/.test(n))await olha([file],imagem);
  else if(/\.txt$/.test(n))txt=new TextDecoder().decode(b);else throw Error('formato');
  const R=le(txt);R.ocr=ocrUsado;R.vazio=txt.replace(/\s/g,'').length<40;return R}
raiz.Leitor={le,arquivo,utm,medidas};
})(typeof window==='undefined'?globalThis:window);
