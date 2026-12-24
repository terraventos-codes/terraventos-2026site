/* Porta de entrada da equipe. A senha não está em nenhum arquivo: ela vira a chave que abre dados/privado.bin.
   Sem a senha certa o arquivo não abre. As camadas e leis públicas continuam acessíveis por link direto. */
(function(){
const G='tv-raiox-chave',$=s=>document.querySelector(s),de=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
let bin,porta;
const carrega=()=>Promise.all([fetch('/app/dados/porta.json').then(r=>r.json()),fetch('/app/dados/privado.bin').then(r=>{if(!r.ok)throw Error('rede');return r.arrayBuffer()})]).then(x=>{porta=x[0];bin=new Uint8Array(x[1])});
async function abre(raw){const k=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
  const claro=await crypto.subtle.decrypt({name:'AES-GCM',iv:bin.slice(3,15),additionalData:new TextEncoder().encode('raio-x')},k,bin.slice(15));
  return JSON.parse(new TextDecoder().decode(claro))}
async function deriva(senha){const m=await crypto.subtle.importKey('raw',new TextEncoder().encode(senha),'PBKDF2',false,['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:de(porta.sal),iterations:porta.voltas,hash:'SHA-256'},m,256))}
const guarda=raw=>{try{localStorage.setItem(G,btoa(String.fromCharCode(...raw)))}catch(e){}};
window.Porta=new Promise(async entra=>{
  const libera=d=>{document.documentElement.classList.remove('trancado');entra(d)};
  try{await carrega()}catch(e){$('#portaErro').textContent='Não consegui carregar. Verifique a conexão e recarregue a página.';return}
  let salva=null;try{salva=localStorage.getItem(G)}catch(e){}
  if(salva)try{return libera(await abre(de(salva)))}catch(e){try{localStorage.removeItem(G)}catch(x){}}
  $('#senha').focus();
  $('#portaF').onsubmit=async e=>{e.preventDefault();const b=$('#portaF button'),er=$('#portaErro');er.textContent='';b.disabled=true;b.textContent='Abrindo…';
    try{const raw=await deriva($('#senha').value),d=await abre(raw);guarda(raw);$('#senha').value='';libera(d)}
    catch(x){er.textContent='Senha incorreta. Confira maiúsculas e minúsculas.';$('#senha').select()}
    b.disabled=false;b.textContent='Entrar'};
});
document.addEventListener('click',e=>{const m=$('#menu'),bm=$('#btMenu');
  if(e.target.id==='btSair'){try{localStorage.removeItem(G)}catch(x){}location.reload();return}
  if(e.target.closest('[data-faz=ajuda]')){e.preventDefault();m&&(m.hidden=true);bm&&bm.setAttribute('aria-expanded',false);const d=$('#ajuda');d&&(d.showModal?d.showModal():d.setAttribute('open',''));return}
  if(e.target.closest('#ajuda')===e.target&&e.target.open){e.target.close();return}   // toque fora da caixa fecha
  if(!m||!bm)return;const abre=e.target.closest('#btMenu')?m.hidden:false;m.hidden=!abre;bm.setAttribute('aria-expanded',abre)});
})();
