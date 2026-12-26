/* Advogados que atuam na região: lista neutra no fim do resultado (o app.js chama Advogados.cartao e Advogados.liga).
   A Terra Ventos não indica, não intermedeia e não recebe por cliente: cada nome traz a inscrição na OAB e os contatos do
   próprio advogado, e o clique vai direto para ele. Nada passa pelo servidor.
   A lista fica em /app/dados/advogados.json e sai sempre em ordem alfabética, sem posição de destaque.
   Só entra quem autorizou e informou a inscrição na OAB (item sem nome ou sem oab é ignorado).
   Campos de cada item: nome, oab ("OAB/CE 00.000"), cidade, areas, whatsapp (só números, com 55), email, site (https),
   anuncio (true quando o advogado paga para constar: aparece a etiqueta "Anúncio"). */
(function(){
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const t=(k,v)=>window.Idi?window.Idi.t(k,v):k;   // textos em cinco idiomas: ver i18n.js
const CNA='https://cna.oab.org.br/';   // Cadastro Nacional dos Advogados, da OAB
const LISTA=fetch('/app/dados/advogados.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).then(j=>(Array.isArray(j.lista)?j.lista:[])
  .filter(a=>a&&String(a.nome||'').trim()&&String(a.oab||'').trim()).sort((a,b)=>String(a.nome).localeCompare(String(b.nome),'pt'))).catch(()=>[]);
function cartao(){return `<section class="adv" aria-labelledby="advT"><h3 id="advT">${t('adv.t')}</h3><p class="adv-n">${t('adv.nota')}</p>
  <div id="advL"></div>
  <p class="adv-p"><a href="${CNA}" target="_blank" rel="noopener noreferrer">${t('adv.cna')}</a></p>
  <p class="adv-p">${t('adv.entra')} <a href="mailto:info@terraventos.com?subject=${encodeURIComponent('Lista de advogados do Raio-X')}">info@terraventos.com</a></p></section>`}
/* a mensagem que já vai escrita para o advogado fica em português, que é a língua de quem recebe */
function recado(tr){const a=tr&&tr.area?Math.round(tr.area).toLocaleString('pt-BR'):'';
  return `Olá! Vi seu contato na lista de advogados do Raio-X do litoral. Quero orientação sobre um terreno${tr&&tr.mun?' em '+tr.mun:''}${a?' ('+a+' m²)':''}.`+
    (tr&&Number.isFinite(tr.lat)&&Number.isFinite(tr.lon)?` Localização: https://www.google.com/maps/search/?api=1&query=${tr.lat.toFixed(6)},${tr.lon.toFixed(6)}`:'')}
function item(a,msg){const w=String(a.whatsapp||'').replace(/\D/g,''),m=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.email||'')?a.email:'',s=/^https:\/\/[^\s"'<>]+$/.test(a.site||'')?a.site:'';
  const c=[w.length>=10?`<a href="https://wa.me/${w}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener noreferrer">WhatsApp</a>`:'',
    m?`<a href="mailto:${esc(m)}?subject=${encodeURIComponent('Orientação sobre um terreno')}&body=${encodeURIComponent(msg)}">${t('adv.email')}</a>`:'',
    s?`<a href="${esc(s)}" target="_blank" rel="noopener noreferrer">${t('adv.site')}</a>`:''].join('');
  return `<li><b>${esc(a.nome)}</b>${a.anuncio?`<span class="adv-a">${t('adv.anuncio')}</span>`:''}
    <span class="adv-d">${esc(a.oab)}${a.cidade?' · '+esc(a.cidade):''}</span>${a.areas?`<span class="adv-d">${esc(a.areas)}</span>`:''}${c?`<div class="adv-c">${c}</div>`:''}</li>`}
async function liga(tr){const el=$('#advL');if(!el)return;const l=await LISTA;if(!el.isConnected)return;const msg=recado(tr);
  el.innerHTML=l.length?`<ul>${l.map(a=>item(a,msg)).join('')}</ul>`:`<p class="adv-v">${t('adv.vazio')}</p>`}
window.Advogados={cartao,liga};
})();
