/* Base comum das páginas Preços e Simulador: carrega os dados de mercado e traz as contas e os formatos.
   Dados: dados/precos.json, dados/temporada.json e dados/indices.json, gerados por tools/raio-x/12_mercado.py.
   No precos.json os anúncios de terceiros vêm só com números (sem link, título, anunciante ou fonte). */
window.Mercado=(()=>{'use strict';
const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=(n,d=0)=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:d,minimumFractionDigits:d});
const rs=n=>n==null||!isFinite(n)?'—':'R$ '+nf(Math.round(n));
const curto=(n,m='R$ ')=>n==null||!isFinite(n)?'—':Math.abs(n)>=1e6?m+nf(n/1e6,Math.abs(n)>=1e7?0:1)+' mi':Math.abs(n)>=1e4?m+nf(Math.round(n/1e3))+' mil':m+nf(Math.round(n));
const tam=a=>a==null?'—':a>=1e4?nf(a/1e4,1)+' ha':nf(Math.round(a))+' m²';
const pct=(x,d=1)=>x==null||!isFinite(x)?'—':nf(x*100,d)+'%';
const data=d=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(d||'');return m?`${m[3]}/${m[2]}/${m[1]}`:''};
const quantil=(v,q)=>{if(!v.length)return null;const s=[...v].sort((a,b)=>a-b),i=(s.length-1)*q,a=Math.floor(i);return s[a]+(s[Math.min(a+1,s.length-1)]-s[a])*(i-a)};
const estat=v=>{const s=v.filter(x=>x!=null&&isFinite(x));return {n:s.length,mediana:s.length?Math.round(quantil(s,.5)):null,q1:s.length>=4?Math.round(quantil(s,.25)):null,q3:s.length>=4?Math.round(quantil(s,.75)):null}};
const num=v=>{const s=String(v??'').trim().replace(/[^\d,.-]/g,'');if(!s)return null;const n=Number(s.includes(',')?s.replace(/\./g,'').replace(',','.'):s.replace(/\.(?=\d{3}(\D|$))/g,''));return isFinite(n)?n:null};

let pronto;
function carrega(){return pronto??=Promise.all(['precos','temporada','indices'].map(n=>fetch(`/app/dados/${n}.json`).then(r=>{if(!r.ok)throw Error(n);return r.json()}))).then(([p,t,i])=>{
  /* uma linha por anúncio, no mesmo formato para mercado e Terra Ventos */
  const L=p.mercado.map(m=>({t:m[0]?'casa':'terreno',v:p.vilas[m[1]],p:m[2],a:m[3],m:m[4],f:p.faixas[m[5]],e:m[6],tv:false})).concat(p.tv.map(x=>({...x,tv:true})));
  const ind=Object.fromEntries(i.itens.map(x=>[x.id,x]));
  return {p,t,i,ind,L}})}
/* com menos de MIN anúncios, a vila não tem mediana própria: nem nas páginas, nem nas comparações */
const MIN=20;
/* porte do terreno: o preço por m² cai muito com o tamanho, então terreno só se compara com terreno do mesmo porte */
const PORTES=[[0,1000,'até 1.000 m²'],[1000,5000,'de 1.000 a 5.000 m²'],[5000,Infinity,'acima de 5.000 m²']],porte=a=>a>0?PORTES.findIndex(p=>a>=p[0]&&a<p[1]):-1;
/* mediana do R$/m² de um tipo numa vila; com menos de 20 anúncios (MIN) cai para a região inteira.
   Com a área de um terreno, compara só com o mesmo porte: primeiro na vila, depois na região. */
function referencia(D,tipo,vila,area){const b=tipo==='terreno'?porte(area):-1,de=(v,bb)=>estat(D.L.filter(x=>x.t===tipo&&x.m!=null&&(!v||x.v===v)&&(bb<0||porte(x.a)===bb)).map(x=>x.m));
  for(const [v,bb] of [[vila,b],['',b],[vila,-1]]){if((bb<0&&b>=0&&v!==vila)||(!v&&bb<0))continue;const a=de(v,bb);if(a.n>=MIN&&(v||bb>=0))return {...a,onde:v||'toda a região',porte:bb>=0?PORTES[bb][2]:''}}
  return {...de('',-1),onde:'toda a região',porte:''}}
/* diária de referência: vila e classe (1 a 4 quartos, 'q' = quarto de pousada); com menos de 20 anúncios na vila, a região */
function diaria(D,vila,classe){const v=D.t.vilas.find(x=>x.v===vila),a=v&&v.por[classe];return a&&a.n>=MIN?{...a,onde:vila}:{...(D.t.todos[classe]||{n:0,diaria:null}),onde:'toda a região'}}
const ocupacao=(D,vila)=>{const v=D.t.vilas.find(x=>x.v===vila);return v&&v.oc30?{...v.oc30,onde:vila}:{n:D.t.ocupacao.d30.n,mediana:D.t.ocupacao.d30.mediana,onde:'toda a região'}};

function barras(el,linhas,{nome,valor='mediana',atual='',aoClicar,texto}){
  if(!linhas.length){el.innerHTML='<p class="peq">Nenhum anúncio com estes filtros.</p>';return}
  const maior=Math.max(...linhas.map(r=>r[valor]||0))||1,topo=Math.min(Math.max(...linhas.map(r=>Math.max(r[valor]||0,r.q3||0))),maior*1.6);
  el.innerHTML=linhas.map((r,i)=>{const faixa=r.q1!=null&&r.q3!=null?`<u style="left:${Math.min(99,r.q1/topo*100)}%;width:${Math.max(.5,(Math.min(r.q3,topo)-Math.min(r.q1,topo))/topo*100)}%"></u>`:'';
    const dentro=`<span>${esc(r[nome])}</span><span class="tr"><i class="${r.n<5?'fraco':''}" style="width:${Math.max(1,(r[valor]||0)/topo*100)}%"></i>${faixa}</span><span class="vl">${texto(r)}</span>`;
    return aoClicar?`<button type="button" class="barra" data-i="${i}" aria-pressed="${atual===r[nome]}">${dentro}</button>`:`<div class="barra">${dentro}</div>`}).join('');
  if(aoClicar)el.onclick=e=>{const b=e.target.closest('button[data-i]');b&&aoClicar(linhas[b.dataset.i])}}

/* taxa interna de retorno de uma série anual de caixa (o primeiro é a saída), por bisseção */
function tir(fl){const vpl=t=>fl.reduce((s,c,i)=>s+c/Math.pow(1+t,i),0);let a=-.95,b=3;if(vpl(a)*vpl(b)>0)return null;
  for(let i=0;i<80;i++){const m=(a+b)/2;vpl(a)*vpl(m)<=0?b=m:a=m}return (a+b)/2}
return {$,esc,nf,rs,curto,tam,pct,data,quantil,estat,num,carrega,MIN,PORTES,porte,referencia,diaria,ocupacao,barras,tir}})();
