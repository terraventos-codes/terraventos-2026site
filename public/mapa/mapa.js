/* Mapa público dos imóveis à venda (/mapa/). Lê só /app/dados/venda.json, que o tools/raio-x/7_mapa.py gera a partir dos anúncios visíveis do site.
   Idioma: /mapa/?lang=en ou ?lang=es. Os nomes dos imóveis vêm em português. */
(() => {
'use strict';
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sa = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const L10 = {
  pt: { tit: 'Imóveis à venda no mapa', q: 'Buscar por praia ou nome', ph: 'Ex.: Preá, frente mar', todos: 'Todos', terreno: 'Terrenos', casa: 'Casas', lancamento: 'Lançamentos', praia: 'Praia', todas: 'Todas as praias', valor: 'Valor', qualquer: 'Qualquer valor',
    fx: ['Até R$ 500 mil', 'R$ 500 mil a R$ 1 milhão', 'R$ 1 a 3 milhões', 'Acima de R$ 3 milhões'], um: '1 imóvel', n: n => n + ' imóveis', limpa: 'Limpar filtros', ver: 'Ver imóvel', consulta: 'Sob consulta', de: 'a partir de ',
    aprox: 'Posição aproximada: o anúncio informa só a localidade.', vazio: 'Nenhum imóvel com esses filtros. Tente outra praia ou limpe os filtros.', cheio: 'Abrir mapa completo', lista: 'Ver em lista', erro: 'Não consegui carregar os imóveis. Recarregue a página.',
    lead: 'Terrenos e casas escolhidos pela Terra Ventos na Rota do Vento.', soT: 'Especialistas em encontrar o imóvel certo no litoral oeste do Ceará', soP: 'Ajudamos você a conferir documentação, zoneamento e área da União antes de comprar. E olhamos cada imóvel com olhar de projeto: já reformamos e decoramos duas casas.', soA: 'Falar com a Terra Ventos',
    nota: 'Valores e disponibilidade podem mudar. Onde o anúncio informa só a localidade, o ponto no mapa é aproximado. Terra Ventos, CRECI/CE 31013.', loc: 'pt-BR' },
  en: { tit: 'Properties for sale on the map', q: 'Search by beach or name', ph: 'E.g. Preá, beachfront', todos: 'All', terreno: 'Land', casa: 'Houses', lancamento: 'New developments', praia: 'Beach', todas: 'All beaches', valor: 'Price', qualquer: 'Any price',
    fx: ['Up to R$ 500k', 'R$ 500k to R$ 1M', 'R$ 1M to R$ 3M', 'Above R$ 3M'], um: '1 property', n: n => n + ' properties', limpa: 'Clear filters', ver: 'View property', consulta: 'Price on request', de: 'from ',
    aprox: 'Approximate position: the listing only gives the area.', vazio: 'No properties match these filters. Try another beach or clear the filters.', cheio: 'Open full map', lista: 'View as list', erro: 'Could not load the properties. Please reload the page.',
    lead: 'Land and houses selected by Terra Ventos along the Wind Route.', soT: 'Specialists in finding the right property on the west coast of Ceará', soP: 'We help you check title, zoning and federal coastal land before you buy. And we look at every property with a builder\'s eye: we have renovated and decorated two houses.', soA: 'Talk to Terra Ventos',
    nota: 'Prices and availability may change. Where the listing only gives the area, the point on the map is approximate. Terra Ventos, CRECI/CE 31013.', loc: 'en-US' },
  es: { tit: 'Propiedades en venta en el mapa', q: 'Buscar por playa o nombre', ph: 'Ej.: Preá, frente al mar', todos: 'Todos', terreno: 'Terrenos', casa: 'Casas', lancamento: 'Lanzamientos', praia: 'Playa', todas: 'Todas las playas', valor: 'Precio', qualquer: 'Cualquier precio',
    fx: ['Hasta R$ 500 mil', 'R$ 500 mil a R$ 1 millón', 'R$ 1 a 3 millones', 'Más de R$ 3 millones'], um: '1 propiedad', n: n => n + ' propiedades', limpa: 'Limpiar filtros', ver: 'Ver propiedad', consulta: 'Precio a consultar', de: 'desde ',
    aprox: 'Posición aproximada: el anuncio solo indica la zona.', vazio: 'Ninguna propiedad con estos filtros. Pruebe otra playa o limpie los filtros.', cheio: 'Abrir mapa completo', lista: 'Ver en lista', erro: 'No se pudieron cargar las propiedades. Recargue la página.',
    lead: 'Terrenos y casas seleccionados por Terra Ventos en la Ruta del Viento.', soT: 'Especialistas en encontrar la propiedad adecuada en la costa oeste de Ceará', soP: 'Le ayudamos a revisar documentación, zonificación y terrenos federales de costa antes de comprar. Y miramos cada propiedad con mirada de proyecto: ya reformamos y decoramos dos casas.', soA: 'Hablar con Terra Ventos',
    nota: 'Los precios y la disponibilidad pueden cambiar. Cuando el anuncio solo indica la zona, el punto en el mapa es aproximado. Terra Ventos, CRECI/CE 31013.', loc: 'es-ES' }
};
const pl = new URLSearchParams(location.search).get('lang'), lang = pl === 'en' || pl === 'es' ? pl : 'pt', T = L10[lang], base = lang === 'pt' ? '' : '/' + lang;
const embed = new URLSearchParams(location.search).get('embed') === '1';   // dentro da home do site: só mapa e filtros
if (embed) document.documentElement.classList.add('embed');
document.documentElement.lang = T.loc; document.title = T.tit + ' · Terra Ventos';
$('#tit').textContent = T.tit; $('#lq').textContent = T.q; $('#q').placeholder = T.ph; $('#lp').textContent = T.praia; $('#lv').textContent = T.valor; $('#nota').textContent = T.nota; $('#lead').textContent = T.lead; $('#soT').textContent = T.soT; $('#soP').textContent = T.soP; $('#soA').textContent = T.soA; $('#limpa').textContent = T.limpa;
if (embed) { $('#lkLista').target = '_top'; $('#conta').insertAdjacentHTML('afterend', `<a id="lkCheio" target="_top" href="/mapa/${lang === 'pt' ? '' : '?lang=' + lang}">${T.cheio}</a>`); }
$('#lkSite').href = base + '/'; $('#lkLista').href = base + '/propriedades'; $('#lkLista').textContent = T.lista;
const FX = [[0, 5e5], [5e5, 1e6], [1e6, 3e6], [3e6, 1e12]];
const nf = n => n.toLocaleString(T.loc, { maximumFractionDigits: 0 });
const preco = x => x.preco ? (x.precoRot ? T.de : '') + 'R$ ' + nf(x.preco) : T.consulta;
const area = x => x.area ? nf(x.area) + ' m²' : '';
const link = x => base + '/propriedade/' + encodeURIComponent(String(x.url || '').split('/propriedade/')[1] || x.id);

const map = L.map('map', { zoomControl: true, attributionControl: true, scrollWheelZoom: !embed }).setView([-2.85, -40.45], 10);
L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { maxNativeZoom: 17, maxZoom: 19, attribution: 'Imagem: Esri, Maxar, Earthstar Geographics' }).addTo(map);
L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { maxNativeZoom: 17, maxZoom: 19 }).addTo(map);

let IT = [], tipo = '', sel = null;
const st = { q: '', praia: '', fx: '' };
const passa = x => (!tipo || x.tipo === tipo) && (!st.praia || x.praia === st.praia) && (st.fx === '' || (x.preco && x.preco >= FX[st.fx][0] && x.preco < FX[st.fx][1])) &&
  (!st.q || sa(st.q).split(/\s+/).every(w => x.busca.includes(w)));
const cartao = x => `<div class="cartao">${x.img ? `<img src="${esc(x.img)}" alt="" loading="lazy">` : ''}<div><b>${esc(x.nome)}</b><small>${esc([x.praia, area(x)].filter(Boolean).join(' · '))}</small><span class="pr">${esc(preco(x))}</span><a href="${link(x)}"${embed ? ' target="_top"' : ''}>${T.ver}</a>${x.aprox ? `<em>${T.aprox}</em>` : ''}</div></div>`;
function escolhe(x, voa) {
  sel = x; IT.forEach(y => y.m.getElement()?.querySelector('.pino').classList.toggle('on', y === x));
  document.querySelectorAll('#lista button').forEach(b => b.classList.toggle('on', b.dataset.id === x.id));
  if (voa) map.flyTo([x.lat, x.lon], Math.max(map.getZoom(), 15), { duration: .6 });
  x.m.openPopup();
}
function pinta(enquadra) {
  const V = IT.filter(passa), ativo = tipo || st.praia || st.fx !== '' || st.q;
  IT.forEach(x => { const on = V.includes(x); if (on && !map.hasLayer(x.m)) x.m.addTo(map); if (!on && map.hasLayer(x.m)) map.removeLayer(x.m); });
  $('#conta').textContent = V.length === 1 ? T.um : T.n(V.length); $('#limpa').hidden = !ativo;
  $('#lista').innerHTML = V.length ? V.map(x => `<li><button type="button" data-id="${esc(x.id)}">${x.img ? `<img src="${esc(x.img)}" alt="" loading="lazy">` : '<span class="sem"></span>'}<span><b>${esc(x.nome)}</b><small>${esc([x.praia, area(x)].filter(Boolean).join(' · '))}</small><span class="pr">${esc(preco(x))}</span></span></button></li>`).join('') : `<li class="vazio">${T.vazio}</li>`;
  const perto = V.filter(x => x.lat > -4.6 && x.lat < -2.3 && x.lon > -42 && x.lon < -38);   // o enquadre ignora imóveis fora do Ceará
  if (enquadra && perto.length) map.fitBounds(L.latLngBounds(perto.map(x => [x.lat, x.lon])).pad(.18), { maxZoom: 15 });
}
fetch('/app/dados/venda.json').then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => {
  IT = d.itens.filter(x => isFinite(x.lat) && isFinite(x.lon)).map(x => ({ ...x, busca: sa([x.nome, x.praia, x.loc, T[x.tipo] || '', x.tipo].join(' ')) }));
  IT.forEach(x => { x.m = L.marker([x.lat, x.lon], { icon: L.divIcon({ className: '', html: `<span class="pino${x.aprox ? ' ap' : ''}"></span>`, iconSize: [22, 22], iconAnchor: [11, 11] }), title: x.nome, keyboard: false }).bindPopup(() => cartao(x), { closeButton: true, autoPanPadding: [24, 24] }); x.m.on('click', () => escolhe(x, false)); });
  const tipos = ['terreno', 'casa', 'lancamento'].filter(t => IT.some(x => x.tipo === t));
  $('#tipos').innerHTML = ['', ...tipos].map(t => `<button type="button" data-t="${t}" aria-pressed="${t === ''}">${t ? T[t] : T.todos}</button>`).join('');
  const praias = [...new Set(IT.map(x => x.praia).filter(Boolean))].sort((a, b) => IT.filter(x => x.praia === b).length - IT.filter(x => x.praia === a).length);
  $('#praia').innerHTML = `<option value="">${T.todas}</option>` + praias.map(p => `<option>${esc(p)}</option>`).join('');
  $('#preco').innerHTML = `<option value="">${T.qualquer}</option>` + T.fx.map((f, i) => `<option value="${i}">${f}</option>`).join('');
  const p0 = new URLSearchParams(location.search).get('praia'); if (p0 && praias.includes(p0)) { st.praia = p0; $('#praia').value = p0; }
  pinta(true);
}).catch(() => { $('#lista').innerHTML = `<li class="vazio">${T.erro}</li>`; });
let espera;
$('#q').oninput = e => { clearTimeout(espera); espera = setTimeout(() => { st.q = e.target.value.trim(); pinta(true); }, 180); };
$('#praia').onchange = e => { st.praia = e.target.value; pinta(true); };
$('#preco').onchange = e => { st.fx = e.target.value === '' ? '' : +e.target.value; pinta(true); };
$('#tipos').onclick = e => { const b = e.target.closest('button'); if (!b) return; tipo = b.dataset.t; [...$('#tipos').children].forEach(c => c.setAttribute('aria-pressed', c === b)); pinta(true); };
$('#limpa').onclick = () => { tipo = ''; st.q = ''; st.praia = ''; st.fx = ''; $('#q').value = ''; $('#praia').value = ''; $('#preco').value = ''; [...$('#tipos').children].forEach((c, i) => c.setAttribute('aria-pressed', i === 0)); pinta(true); };
$('#lista').onclick = e => { const b = e.target.closest('button'); if (!b) return; const x = IT.find(y => y.id === b.dataset.id); if (x) { escolhe(x, true); if (matchMedia('(max-width:820px)').matches) window.scrollTo({ top: 0, behavior: 'smooth' }); } };
map.on('popupclose', () => { if (sel) { sel.m.getElement()?.querySelector('.pino').classList.remove('on'); document.querySelectorAll('#lista button.on').forEach(b => b.classList.remove('on')); sel = null; } });
})();
