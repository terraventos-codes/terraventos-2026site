/* Interior do Raio-X em outros idiomas, sem mexer nos textos do código.
   Quando o idioma da pessoa tem dicionário em /app/dados/idi-<idioma>.json (hoje só o inglês), troca os textos da página
   depois que eles aparecem: nós de texto, placeholder, title, aria-label, alt e o título da aba. O que não estiver no
   dicionário continua em português. A escolha do idioma segue a mesma ordem do i18n.js (?lang, aparelho, navegador).
   Formato do dicionário: {"texto em português":"texto traduzido", "~":[["^expressão regular$","troca com $1"]]}.
   Números viram # na chave e na tradução ("# pontos para conferir" serve para qualquer quantidade) e saem no formato
   do idioma (1.185 vira 1,185); {1}, {2} pegam um número pela posição. Texto montado com vários trechos é traduzido trecho a trecho.
   Tradutor.faltam() lista o que apareceu na tela e não tem tradução. Carregue no <head>, logo depois do cedo.js. */
(function(){
const TEM={en:1},K='tv-raiox-lang';
let l=(new URLSearchParams(location.search).get('lang')||'').toLowerCase();
if(!['pt','en','es','fr','it'].includes(l)){try{l=localStorage.getItem(K)||''}catch(e){l=''}}
if(!['pt','en','es','fr','it'].includes(l))l=String(navigator.language||'pt').slice(0,2).toLowerCase();
const falta=new Set(),visto=new WeakMap();   // visto: o que o tradutor já escreveu em cada nó, para não traduzir a própria tradução
window.Tradutor={lang:l,ativo:!!TEM[l],faltam:()=>[...falta]};
if(!TEM[l])return;
const raiz=document.documentElement,solta=()=>{raiz.style.visibility=''};
raiz.style.visibility='hidden';setTimeout(solta,3000);   // some com o português até o dicionário chegar; nunca por mais de 3 s
let D=null,PAD=[];
const NUM=/\d[\d.,]*\d|\d/g,ATR=['placeholder','title','aria-label','alt'];
const num=n=>/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(n)?n.replace(/[.,]/g,c=>c==='.'?',':'.'):/^\d+,\d+$/.test(n)?n.replace(',','.'):n;
/* acha: texto inteiro no dicionário, depois com os números trocados por #. Número colado em barra (data, número de lei) fica como está. */
function acha(n){
  let t=D[n];if(t!=null)return t;
  const ns=[];let m;NUM.lastIndex=0;
  while((m=NUM.exec(n)))ns.push(n[m.index-1]==='/'||n[m.index+m[0].length]==='/'?m[0]:num(m[0]));
  if(!ns.length)return null;
  t=D[n.replace(NUM,'#')];if(t==null)return null;
  let i=0;return t.replace(/\{(\d)\}|#/g,(x,p)=>{const v=p?ns[p-1]:ns[i++];return v==null?x:v});
}
/* partes: resumo montado com vários trechos (e às vezes cortado com reticências): traduz trecho a trecho, do maior para o menor. */
function partes(n){
  const w=n.split(' '),o=[];let i=0;
  while(i<w.length){let j=w.length,t=null;
    for(;j>i;j--){t=acha(w.slice(i,j).join(' '));if(t!=null)break}
    if(t==null){if(!/…$/.test(n))return null;   // ponta cortada: procura a frase inteira que começa assim e corta no mesmo tamanho
      const r=w.slice(i).join(' ').slice(0,-1).trim(),rk=r.replace(NUM,'#');let c='';
      if(rk.length>20)for(const k in D)if(k.startsWith(rk)){const ns=(r.match(NUM)||[]).map(num);let q=0;
        c=D[k].replace(/#/g,x=>q<ns.length?ns[q++]:x).slice(0,r.length);c=c.slice(0,c.lastIndexOf(' ')).split(/[#{]/)[0].trim();break}
      if(!c&&!o.length)return null;
      o.push(c+'…');break}
    o.push(t);i=j}
  return o.join(' ').replace(/\s+…$/,'…');
}
function tr(s,fundo){
  const n=s.replace(/\s+/g,' ').trim();
  if(!n)return null;
  if(!/[A-Za-zÀ-ÿ]{2}/.test(n)){   // só número e símbolo ("R$ 19.366"): troca o formato e mais nada
    if(fundo||!/\d[.,]\d/.test(n))return null;
    const c=s.replace(NUM,(x,i)=>s[i-1]==='/'||s[i+x.length]==='/'?x:num(x));return c===s?null:c}
  let t=acha(n);
  if(t==null&&!fundo)for(const[re,para]of PAD){const m=re.exec(n);
    if(m){t=para.replace(/\$(\d)/g,(x,i)=>{const g=m[i]||'';return tr(g,1)||g.replace(NUM,num)});break}}
  if(t==null&&!fundo&&n.length>60)t=partes(n);
  if(t==null){if(!fundo&&falta.size<5000)falta.add(n);return null}
  return fundo?t:s.replace(/^(\s*)[\s\S]*?(\s*)$/,(x,a,b)=>a+t+b);
}
function texto(no){const p=no.parentNode;if(!p||/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)||(p.closest&&p.closest('[data-pt]')))return;
  if(visto.get(no)===no.nodeValue)return;
  const t=tr(no.nodeValue);if(t!=null&&t!==no.nodeValue){visto.set(no,t);no.nodeValue=t}}
function atributos(e){const j=visto.get(e)||{};
  for(const a of ATR){const v=e.getAttribute(a);if(v&&j[a]!==v){const t=tr(v);if(t!=null&&t!==v){j[a]=t;visto.set(e,j);e.setAttribute(a,t)}}}}
function varre(r){
  if(r.nodeType===3)return texto(r);
  if(r.nodeType!==1)return;
  atributos(r);for(const e of r.querySelectorAll('[placeholder],[title],[aria-label],[alt]'))atributos(e);
  const w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT);let no;while((no=w.nextNode()))texto(no);
}
new MutationObserver(ms=>{if(!D)return;
  for(const m of ms){if(m.type==='characterData')texto(m.target);else if(m.type==='attributes')atributos(m.target);else for(const n of m.addedNodes)varre(n)}
}).observe(raiz,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATR});
fetch('/app/dados/idi-'+l+'.json').then(r=>r.ok?r.json():Promise.reject()).then(d=>{
  PAD=(d['~']||[]).map(p=>{try{return[new RegExp(p[0]),p[1]]}catch(e){return null}}).filter(Boolean);delete d['~'];D=d;
  let tit='';const tudo=()=>{varre(raiz);if(document.title!==tit){const t=tr(document.title);if(t)document.title=tit=t}solta()};
  tudo();if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',tudo);
}).catch(solta);
})();
