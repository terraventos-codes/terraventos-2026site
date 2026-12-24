// Raio-X do Terreno (/app): ponte com as fontes oficiais e com as APIs pagas.
// Roda em São Paulo porque vários servidores do governo só respondem para o Brasil.
// As consultas pagas exigem a senha interna (RAIOX_SENHA) e as chaves nas variáveis de ambiente:
//   INFOSIMPLES_TOKEN  (infosimples.com)   REGISTRO_RURAL_KEY  (registrorural.com.br)
// Nunca escreva as chaves neste arquivo: o repositório vai para o site.
import tls from 'node:tls';




const busca = async (url, opt = {}, ms = 14000) => {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms);
  try { return await fetch(url, { ...opt, signal: c.signal }); } finally { clearTimeout(t); }
};

const BB = '-40.42,-2.83,-40.40,-2.81';
const TESTES = {
  sicar: `https://geoserver.car.gov.br/geoserver/sicar/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=sicar:sicar_imoveis_ce&maxFeatures=1&outputFormat=application/json&bbox=${BB}`,
  spu: 'https://geoportal-spunet.gestao.gov.br/geoserver/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=spunet:vw_app_trecho_terreno_marinha_a&maxFeatures=1&outputFormat=application/json',
  inde: 'https://geoservicos.inde.gov.br/geoserver/SPU/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=SPU:vw_lpp_trecho_lpm_l_12112026&maxFeatures=1&outputFormat=application/json&propertyName=uf',
  pamgia: 'https://pamgia.ibama.gov.br/server/rest/services/01_Publicacoes_Bases/adm_embargos_ibama_a/MapServer?f=json',
  pedea: 'https://pedea.sema.ce.gov.br/portal/',
  incra: 'https://acervofundiario.incra.gov.br/i3geo/ogc.php?tema=certificada_sigef_particular_ce&service=WFS&version=1.0.0&request=GetFeature&typeName=certificada_sigef_particular_ce&maxFeatures=1',
  incra_zip: 'https://certificacao.incra.gov.br/csv_shp/export_shp.py',
  funai: 'https://geoserver.funai.gov.br/geoserver/Funai/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=Funai:tis_poligonais_portarias&maxFeatures=1&outputFormat=application/json',
};

const cert = (host) => new Promise((ok) => {
  const c = tls.connect({ host, port: 443, servername: host, rejectUnauthorized: false, timeout: 8000 }, () => {
    const p = c.getPeerCertificate(true); const l = []; let x = p; const v = new Set();
    while (x && x.subject && !v.has(x.fingerprint)) { v.add(x.fingerprint); l.push([x.subject.CN, x.issuer?.CN, x.infoAccess?.['CA Issuers - URI']]); x = x.issuerCertificate; }
    const e = c.authorizationError; c.end(); ok({ e: String(e), l });
  });
  c.on('error', (e) => ok({ e: e.code || String(e) })); c.on('timeout', () => { c.destroy(); ok({ e: 'timeout' }); });
});

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.query.a === 'fontes') {
    const r = await Promise.all(Object.entries(TESTES).map(async ([k, url]) => {
      const t = Date.now();
      try { const x = await busca(url, {}, 12000); const b = await x.text(); return [k, { http: x.status, ms: Date.now() - t, inicio: b.slice(0, 120) }]; }
      catch (e) { return [k, { erro: e.cause?.code || String(e).slice(0, 90), ms: Date.now() - t, tls: await cert(new URL(url).host) }]; }
    }));
    return res.status(200).json({ regiao: process.env.VERCEL_REGION, ...Object.fromEntries(r) });
  }
  return res.status(400).json({ erro: 'acao' });
}
