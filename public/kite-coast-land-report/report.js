/* Formulário do Kite Coast Land Report: manda nome, e-mail, país e perfil para /api/brevo, o mesmo caminho dos formulários do site. */
(()=>{const f=document.getElementById('f'),m=document.getElementById('msg');if(!f)return;
f.addEventListener('submit',async e=>{e.preventDefault();const d=Object.fromEntries(new FormData(f));
  if(!d.name.trim()||!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email.trim())){m.textContent='Please enter your name and a valid email.';return}
  const b=f.querySelector('button');b.disabled=true;m.textContent='Sending…';
  try{const r=await fetch('/api/brevo',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name:d.name.trim(),email:d.email.trim(),paisEstado:d.paisEstado.trim(),site:d.site,message:'[Kite Coast Land Report] wants the next issue. Profile: '+d.perfil})});
    if(!r.ok)throw 0;f.reset();m.textContent='Done. The next issue will reach your inbox.';if(window.Medir)window.Medir('relatorio_cadastro',{perfil:d.perfil})}
  catch(x){m.textContent='That did not go through. Try again, or write to info@terraventos.com.'}
  b.disabled=false})})();
