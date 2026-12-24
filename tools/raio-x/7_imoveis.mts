import * as m from '../../src/data/oportunidadesData.ts';
// uso: npx -y tsx tools/raio-x/7_imoveis.mts > /tmp/imoveis.json   (lista os imóveis do site para o 7_mapa.py)
const arr=(Object.values(m).find(v=>Array.isArray(v)&&v.length>20) as any[])||Object.values(Object.values(m).find(v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length>20) as any);
const out=arr.map((o:any)=>({id:o.id,slug:o.slug,title:o.title,pt:o.propertyTitle,loc:o.location,badge:o.badge,priceTag:o.priceTag,price:o.price,cat:o.category,unlisted:!!o.unlisted,mapUrl:o.mapUrl||'',mapImage:o.mapImage||'',image:o.image,infra:o.infra,fac:o.facilities,about:(o.about||[]).join(' ').slice(0,600),sum:o.summaryDescription||'',lotes:(o.lotes||[]).map((l:any)=>({label:l.label,price:l.price,mapUrl:l.mapUrl||''}))}));
console.log(JSON.stringify(out));
