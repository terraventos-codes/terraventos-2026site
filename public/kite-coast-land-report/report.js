/* Kite Coast Land Report: troca de moeda (euro, dólar, real), gráfico do câmbio e formulário que libera o PDF.
   Os valores saem do HTML em reais (data-v); as cotações vêm de data-eur e data-usd no <html>, gravadas pelo gerador. */
(()=>{const R=document.documentElement,FX={eur:+R.dataset.eur,usd:+R.dataset.usd},S={eur:'€',usd:'US$'},K='tv-relatorio-moeda',OK=c=>c==='brl'||!!FX[c];
const PT=(R.lang||'').toLowerCase().startsWith('pt'),nf=n=>n.toLocaleString(PT?'pt-BR':'en-US'),arr=x=>x<1000?Math.round(x):x<100000?Math.round(x/10)*10:Math.round(x/1000)*1000;
function poe(c,guarda){
  document.querySelectorAll('.m').forEach(e=>{const v=+e.dataset.v;e.textContent=(c==='brl'?'R$ '+nf(v):S[c]+nf(arr(v/FX[c])))+(e.dataset.s||'')});
  document.querySelectorAll('.moeda button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.c===c)));
  const p=document.querySelector('.moeda-pdf');if(p)p.textContent=PT?(c==='eur'?'Preços em euros':c==='usd'?'Preços em dólares':'Preços em reais'):c==='eur'?'Prices in euros':c==='usd'?'Prices in US dollars':'Prices in Brazilian reais';
  const a=document.getElementById('pdf');   // um botão só: o PDF segue a moeda escolhida (em real, sai o de euro)
  if(a){const u=c==='usd';a.href=u?a.dataset.usd:a.dataset.eur;document.getElementById('pdf-m').textContent=u?'US dollars':'euros';
    const t=document.getElementById('pdf-t');t.textContent=u?'Show euros instead':'Show US dollars instead';t.onclick=()=>poe(u?'eur':'usd',1)}
  if(guarda)try{localStorage.setItem(K,c)}catch(e){}}
let c=new URLSearchParams(location.search).get('cur');
if(!OK(c))try{c=localStorage.getItem(K)}catch(e){c=null}
if(!OK(c)){const tz=(Intl.DateTimeFormat().resolvedOptions().timeZone||''),l=(navigator.language||'').toLowerCase();   // sem escolha: real no Brasil, dólar nas Américas, euro no resto
  c=l.startsWith('pt-br')?'brl':/^America\//.test(tz)&&!/Sao_Paulo|Fortaleza|Recife|Belem|Manaus|Bahia|Araguaina|Maceio|Cuiaba|Campo_Grande|Porto_Velho|Boa_Vista|Rio_Branco|Noronha|Santarem|Eirunepe/.test(tz)?'usd':'eur'}
poe(c);document.querySelectorAll('.moeda button').forEach(b=>b.onclick=()=>poe(b.dataset.c,1));

/* gráfico do câmbio: linha tracejada e caixinha com os dois valores do mês sob o cursor */
const MES=(PT?'jan fev mar abr mai jun jul ago set out nov dez':'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec').split(' '),d2=v=>PT?v.toFixed(2).replace('.',','):v.toFixed(2);
document.querySelectorAll('.fxw').forEach(w=>{const s=w.querySelector('.fxs'),t=w.querySelector('.fxt'),d=w.parentNode.querySelector('.fxd');if(!s||!t||!d)return;
  const M=JSON.parse(d.textContent),l=+s.dataset.l,r=+s.dataset.r,W=+s.dataset.w,cr=s.querySelector('.cr');
  const mexe=ev=>{const b=s.getBoundingClientRect(),x=(ev.clientX-b.left)/b.width*W,i=Math.max(0,Math.min(M.length-1,Math.round((x-l)/(W-l-r)*(M.length-1)))),px=l+i*(W-l-r)/(M.length-1),m=M[i];
    cr.setAttribute('x1',px);cr.setAttribute('x2',px);t.hidden=false;t.innerHTML=MES[+m[0].slice(5)-1]+' '+m[0].slice(0,4)+'<br>€1 = R$ '+d2(m[2])+'<br>US$1 = R$ '+d2(m[1]);
    const tx=px/W*b.width;t.style.left=(tx>b.width*.6?tx-t.offsetWidth-10:tx+10)+'px'};
  s.addEventListener('pointermove',mexe);s.addEventListener('pointerdown',mexe);s.addEventListener('pointerleave',()=>{t.hidden=true;cr.setAttribute('x1',-9);cr.setAttribute('x2',-9)})});

/* formulário: manda para /api/brevo, o mesmo caminho dos formulários do site, e libera os PDFs */
const f=document.getElementById('f'),m=document.getElementById('msg'),bx=document.getElementById('baixa');if(!f)return;
f.addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));
  if(!d.name.trim()||!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim())){m.textContent='Please enter your name and a valid email.';return}
  const b=f.querySelector('button');b.disabled=true;m.textContent='Sending…';
  try{const r=await fetch('/api/brevo',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name:d.name.trim(),email:d.email.trim(),paisEstado:d.paisEstado.trim(),site:d.site,message:'[Kite Coast Land Report] downloaded the PDF. Profile: '+d.perfil})});
    if(!r.ok)throw 0;m.textContent='Done. Your free report is ready:';bx.hidden=false;b.hidden=true;if(window.Medir)window.Medir('relatorio_cadastro',{perfil:d.perfil})}
  catch(x){m.textContent='That did not go through. Try again, or write to info@terraventos.com.';b.disabled=false}})})();
