import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getOportunidadesData } from './src/data/oportunidadesDataI18n.ts';
import { derivePropertyKeywords, PAGE_KEYWORDS } from './src/utils/seoKeywords.ts';
import { toOgImage } from './src/utils/seoImages.ts';
import { CRECI } from './src/data/creci.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const baseUrl = 'https://www.terraventos.com';

// Metadados fixos de cada idioma. A lista de imóveis é derivada diretamente de
// getOportunidadesData() — a mesma fonte de dados usada pelo app — para que toda
// propriedade (incluindo `unlisted`) ganhe automaticamente sua própria página
// estática, sem depender de uma lista mantida manualmente aqui.
const localeMeta = {
  pt: {
    code: 'pt_BR',
    homeTitle: 'Terra Ventos | Imobiliária no Litoral do Ceará — Casas e Terrenos',
    homeDesc: 'Imobiliária no litoral oeste do Ceará: casas de praia, terrenos e áreas frente mar no Preá, Barrinha, Tatajuba, Guriú, Guajiru, Icaraizinho, Curimãs e Bitupitá.',
  },
  en: {
    code: 'en_US',
    homeTitle: 'Terra Ventos | Real Estate Agency on the Ceará Coast, Brazil',
    homeDesc: 'Real estate agency on Ceará\'s west coast, Brazil: beach houses, land and beachfront plots in Preá, Barrinha, Tatajuba, Guriú, Guajiru, Icaraizinho, Curimãs and Bitupitá.',
  },
  es: {
    code: 'es_ES',
    homeTitle: 'Terra Ventos | Inmobiliaria en la Costa de Ceará, Brasil',
    homeDesc: 'Inmobiliaria en la costa oeste de Ceará, Brasil: casas de playa, terrenos y áreas frente al mar en Preá, Barrinha, Tatajuba, Guriú, Guajiru, Icaraizinho, Curimãs y Bitupitá.',
  },
};

const locales = Object.fromEntries(
  Object.entries(localeMeta).map(([langId, meta]) => [
    langId,
    {
      ...meta,
      properties: getOportunidadesData(langId).map((item) => ({
        slug: item.slug,
        title: item.propertyTitle,
        description: item.summaryDescription || item.exclusiveText || item.about[0] || '',
        image: item.image,
        unlisted: item.unlisted || false,
        // Conteúdo real do imóvel, para o fallback estático visível a crawlers
        // que não executam JS (hoje só título/descrição apareciam; preço,
        // infraestrutura e facilidades só existiam depois do JS rodar).
        location: item.location,
        about: item.about,
        infra: item.infra,
        facilities: item.facilities,
        priceTag: item.priceTag,
        price: item.price,
        keywords: derivePropertyKeywords(item, langId),
      })),
    },
  ]),
);

const distPath = path.resolve(__dirname, 'dist');
const templatePath = path.resolve(distPath, 'index.html');

if (!fs.existsSync(templatePath)) {
  console.error('ERRO: dist/index.html não encontrado. Execute "npm run build" primeiro.');
  process.exit(1);
}

const template = fs.readFileSync(templatePath, 'utf8');

const LIST_LABEL = { pt: 'Imóveis à venda', en: 'Properties for sale', es: 'Inmuebles en venta' };

/** "R$ 3.000.000,00" / "R$ 3,000,000" / "R$ 1,8 mi" → número (ou null se não der para ler). */
function parsePrice(raw) {
  if (!raw) return null;
  const text = String(raw).toLowerCase();
  const mi = text.match(/([\d.,]+)\s*(mi|milh)/);
  if (mi) {
    const n = Number(mi[1].replace(/\./g, '').replace(',', '.'));
    return Number.isFinite(n) ? Math.round(n * 1_000_000) : null;
  }
  const digits = text.match(/[\d.,]+/g);
  if (!digits) return null;
  const longest = digits.sort((a, b) => b.length - a.length)[0];
  const cleaned = longest.replace(/[.,]\d{2}$/, '').replace(/[.,]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 10000 ? n : null;
}

const SECTION_LABELS = {
  pt: { details: 'Detalhes do Imóvel', infra: 'Infraestrutura', facilities: 'Facilidades' },
  en: { details: 'Property Details', infra: 'Infrastructure', facilities: 'Facilities' },
  es: { details: 'Detalles del Inmueble', infra: 'Infraestructura', facilities: 'Facilidades' },
};

function generatePage(targetPath, title, desc, img, url, langCode, langId, imgAlt = null, suffix = '/', property = null, keywords = '') {
  let html = template;
  // og:image/twitter:image usa o recorte 1200x630 pré-gerado (nunca a foto original direto):
  // resolve tanto o aspect ratio (fotos reais são quase quadradas ou 16:9) quanto o avif
  // (suporte inconsistente nos crawlers de preview social). O <img> visível na página segue
  // usando a imagem original normalmente.
  const socialImg = toOgImage(img);
  const fullImageUrl = socialImg.startsWith('http') ? socialImg : `${baseUrl}${socialImg}`;
  const displayTitle = title.includes('Terra Ventos') ? title : `${title} | Terra Ventos`;
  // Meta description com no máximo ~160 caracteres (o Google corta o resto); o texto
  // completo continua no corpo da página.
  const fullDesc = desc;
  desc = desc.length > 160 ? `${desc.slice(0, 157).replace(/\s+\S*$/, '')}…` : desc;
  const imageAltText = imgAlt || displayTitle;

  // Basico
  html = html.replace(/<html lang=".*?"/g, `<html lang="${langId}" prefix="og: http://ogp.me/ns#"`);
  html = html.replace(/<title>.*?<\/title>/g, `<title>${displayTitle}</title>`);
  html = html.replace(/<meta name="description" content=".*?" ?\/?>/g, `<meta name="description" content="${desc}" />`);

  // Meta keywords — não existe no template base, então injeta se ausente
  if (keywords) {
    if (!html.includes('name="keywords"')) {
      html = html.replace('</head>', `<meta name="keywords" content="${keywords}" />\n</head>`);
    } else {
      html = html.replace(/<meta name="keywords" content=".*?" ?\/?>/g, `<meta name="keywords" content="${keywords}" />`);
    }
  }

  // Open Graph
  html = html.replace(/<meta property="og:title" content=".*?" ?\/?>/g, `<meta property="og:title" content="${displayTitle}" />`);
  html = html.replace(/<meta property="og:description" content=".*?" ?\/?>/g, `<meta property="og:description" content="${desc}" />`);
  html = html.replace(/<meta property="og:image" content=".*?" ?\/?>/g, `<meta property="og:image" content="${fullImageUrl}" />`);
  html = html.replace(/<meta property="og:url" content=".*?" ?\/?>/g, `<meta property="og:url" content="${url}" />`);
  html = html.replace(/<meta property="og:site_name" content=".*?" ?\/?>/g, `<meta property="og:site_name" content="Terra Ventos" />`);

  // Canônica — cada página deve declarar a própria URL, nunca a home
  html = html.replace(/<link rel="canonical" href=".*?" ?\/?>/g, `<link rel="canonical" href="${url}" />`);

  // Hreflang — alternates devem apontar para a versão traduzida desta mesma página, não para a home
  const ptUrl = `${baseUrl}${suffix}`;
  const enUrl = suffix === '/' ? `${baseUrl}/en/` : `${baseUrl}/en${suffix}`;
  const esUrl = suffix === '/' ? `${baseUrl}/es/` : `${baseUrl}/es${suffix}`;
  html = html.replace(/<link rel="alternate" hreflang="pt-BR" href=".*?" ?\/?>/g, `<link rel="alternate" hreflang="pt-BR" href="${ptUrl}" />`);
  html = html.replace(/<link rel="alternate" hreflang="en-US" href=".*?" ?\/?>/g, `<link rel="alternate" hreflang="en-US" href="${enUrl}" />`);
  html = html.replace(/<link rel="alternate" hreflang="es-ES" href=".*?" ?\/?>/g, `<link rel="alternate" hreflang="es-ES" href="${esUrl}" />`);
  html = html.replace(/<link rel="alternate" hreflang="x-default" href=".*?" ?\/?>/g, `<link rel="alternate" hreflang="x-default" href="${ptUrl}" />`);
  html = html.replace(/<meta property="og:locale" content=".*?" ?\/?>/g, `<meta property="og:locale" content="${langCode}" />`);

  // Twitter
  html = html.replace(/<meta name="twitter:title" content=".*?" ?\/?>/g, `<meta name="twitter:title" content="${displayTitle}" />`);
  html = html.replace(/<meta name="twitter:description" content=".*?" ?\/?>/g, `<meta name="twitter:description" content="${desc}" />`);
  html = html.replace(/<meta name="twitter:image" content=".*?" ?\/?>/g, `<meta name="twitter:image" content="${fullImageUrl}" />`);
  html = html.replace(/<meta name="twitter:url" content=".*?" ?\/?>/g, `<meta name="twitter:url" content="${url}" />`);

  // OG image dimensions + alt (melhora preview no LinkedIn, WhatsApp, Instagram)
  html = html.replace(/<meta property="og:image:width" content=".*?">/g, '<meta property="og:image:width" content="1200">');
  html = html.replace(/<meta property="og:image:height" content=".*?">/g, '<meta property="og:image:height" content="630">');
  // Inject og:image:alt if not already present
  if (!html.includes('og:image:alt')) {
    html = html.replace('</head>', `<meta property="og:image:alt" content="${imageAltText}" />\n</head>`);
  } else {
    html = html.replace(/<meta property="og:image:alt" content=".*?" ?\/?>/g, `<meta property="og:image:alt" content="${imageAltText}" />`);
  }

  // Dados estruturados do imóvel (Google e assistentes de IA): anúncio + oferta + trilha.
  if (property && !property.unlisted) {
    const numericPrice = parsePrice(property.price);
    const listingName = title.replace(/\s*\|\s*Terra Ventos$/, '');
    const listing = {
      '@context': 'https://schema.org',
      '@type': 'RealEstateListing',
      name: listingName,
      description: desc,
      url,
      image: fullImageUrl,
      inLanguage: langId,
      provider: { '@id': `${baseUrl}/#organization` },
      about: {
        '@type': 'Place',
        name: listingName,
        address: {
          '@type': 'PostalAddress',
          addressLocality: property.location || undefined,
          addressRegion: 'CE',
          addressCountry: 'BR',
        },
      },
      ...(numericPrice
        ? {
            offers: {
              '@type': 'Offer',
              price: numericPrice,
              priceCurrency: 'BRL',
              availability: 'https://schema.org/InStock',
              seller: { '@id': `${baseUrl}/#organization` },
            },
          }
        : {}),
    };
    const homeUrl = langId === 'pt' ? `${baseUrl}/` : `${baseUrl}/${langId}/`;
    const breadcrumb = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Terra Ventos', item: homeUrl },
        { '@type': 'ListItem', position: 2, name: LIST_LABEL[langId] || LIST_LABEL.pt, item: `${homeUrl}propriedades`.replace(/\/\/propriedades$/, '/propriedades') },
        { '@type': 'ListItem', position: 3, name: listingName, item: url },
      ],
    };
    const ld = (obj) => `<script type="application/ld+json">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`;
    html = html.replace('</head>', `${ld(listing)}\n${ld(breadcrumb)}\n</head>`);
  }

  // Imóveis "unlisted" (vendidos/retirados) continuam acessíveis por link, mas fora do Google.
  if (property && property.unlisted) {
    html = html.replace('</head>', '<meta name="robots" content="noindex, follow" />\n</head>');
  }

  // Injetar script para forçar o idioma no React (através do localStorage)
  const langScript = `<script>localStorage.setItem('i18nextLng', '${langId}');</script>`;
  html = html.replace('</head>', `${langScript}\n</head>`);

  const dir = path.dirname(targetPath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  // Conteúdo real do imóvel (preço, infra, facilidades) para o fallback estático —
  // sem isso, crawlers que não executam JS só viam título + uma linha de descrição.
  const labels = SECTION_LABELS[langId] || SECTION_LABELS.pt;
  const propertySection = property ? `
        <section>
          <h2>${labels.details}</h2>
          ${property.location ? `<p>${property.location}</p>` : ''}
          ${property.price ? `<p><strong>${property.priceTag ? `${property.priceTag} ` : ''}${property.price}</strong></p>` : ''}
          <p>${CRECI}</p>
          ${(property.about || []).map((paragraph) => `<p>${paragraph}</p>`).join('\n          ')}
        </section>
        ${(property.infra || []).length ? `
        <section>
          <h3>${labels.infra}</h3>
          <ul>
            ${property.infra.map((item) => `<li>${item}</li>`).join('\n            ')}
          </ul>
        </section>` : ''}
        ${(property.facilities || []).length ? `
        <section>
          <h3>${labels.facilities}</h3>
          <ul>
            ${property.facilities.map((item) => `<li>${item.replace(/^!/, '')}</li>`).join('\n            ')}
          </ul>
        </section>` : ''}
  ` : '';

  // Injetar H1 e conteúdo básico no root para crawlers que não executam JS
  const staticContent = `
    <div id="root">
      <header>
        <img src="${baseUrl}/logo.avif" alt="Terra Ventos" />
        <nav>
          <a href="${baseUrl}/">Terra Ventos</a>
          <a href="${baseUrl}/propriedades">Imóveis à venda</a>
          <a href="${baseUrl}/quem-somos">Quem somos</a>
          <a href="${baseUrl}/contato">Contato</a>
        </nav>
      </header>
      <main>
        <h1>${displayTitle}</h1>
        <p>${fullDesc}</p>
        <img src="${fullImageUrl}" alt="${displayTitle}" />
        ${propertySection}
        <section>
          <h2>Sobre a Terra Ventos</h2>
          <p>A Terra Ventos é uma imobiliária (${CRECI}) especializada no litoral oeste do Ceará, de Icaraizinho a Bitupitá. Vendemos casas de praia, terrenos e áreas frente mar, com assessoria completa da busca à escritura: análise de documentação, due diligence e negociação. Atendemos em português, inglês e espanhol.</p>
        </section>

        <section>
          <h2>Regiões de atuação</h2>
          <ul>
            <li><a href="${baseUrl}/prea"><strong>Preá</strong></a> — vizinha de Jericoacoara, o maior spot de kitesurf do Ceará.</li>
            <li><strong>Barrinha</strong> (Acaraú) — praias extensas e terrenos com matrícula.</li>
            <li><a href="${baseUrl}/tatajuba"><strong>Tatajuba</strong></a> e <strong>Guriú</strong> (Camocim) — dunas, lagoas e natureza preservada.</li>
            <li><strong>Ilha do Guajiru</strong> (Itarema) e <strong>Icaraizinho</strong> (Amontada) — vilas de pescadores e vento constante.</li>
            <li><strong>Curimãs</strong> e <a href="${baseUrl}/bitupita"><strong>Bitupitá</strong></a> (Barroquinha) — o extremo oeste do Ceará, na divisa com o Piauí.</li>
          </ul>
        </section>
      </main>
      <footer>
        <p>Terra Ventos | Imóveis de Luxo no Ceará</p>
        <p>Contatos: +55 (85) 9 8557-2807 | WhatsApp</p>
        <p>Endereço: Rua Monsenhor Bruno, nº 1153, sala 608, Aldeota, Fortaleza - CE</p>
      </footer>
    </div>
  `;
  
  html = html.replace('<div id="root"></div>', staticContent);

  fs.writeFileSync(targetPath, html);
}

// Páginas "estáticas" (não dependem de uma lista de imóveis): institucionais,
// mais /taiba e /ventoafavor — que antes não eram geradas fisicamente e por
// isso caíam no fallback SPA (HTML da home) para qualquer crawler sem JS.
const staticPages = [
  {
    slug: 'guia-casa-para-reformar',
    unlisted: true, // página de entrega do guia (link da DM VILA), fora do sitemap
    image: '/guia-casa-para-reformar.webp',
    titles: {
      pt: 'Guia grátis: como avaliar uma casa para reformar no Preá | Terra Ventos',
      en: 'Guia grátis: como avaliar uma casa para reformar no Preá | Terra Ventos',
      es: 'Guia grátis: como avaliar uma casa para reformar no Preá | Terra Ventos'
    },
    descriptions: {
      pt: 'Baixe o guia da Terra Ventos: o caso real da Vila do Inglês, as 4 decisões que fizeram diferença e o checklist antes de fechar negócio.',
      en: 'Baixe o guia da Terra Ventos: o caso real da Vila do Inglês, as 4 decisões que fizeram diferença e o checklist antes de fechar negócio.',
      es: 'Baixe o guia da Terra Ventos: o caso real da Vila do Inglês, as 4 decisões que fizeram diferença e o checklist antes de fechar negócio.'
    }
  },
  {
    slug: 'quem-somos',
    priority: 0.7,
    titles: {
      pt: 'Quem Somos | Terra Ventos',
      en: 'About Us | Terra Ventos',
      es: 'Quiénes Somos | Terra Ventos'
    },
    descriptions: {
      pt: 'Imobiliária de casas de praia, terrenos e áreas frente mar no litoral oeste do Ceará, com assessoria completa da busca à escritura.',
      en: 'Real estate agency for beach houses, land and beachfront plots on Ceará\'s west coast, with full support from search to deed.',
      es: 'Inmobiliaria de casas de playa, terrenos y áreas frente al mar en la costa oeste de Ceará, con asesoría completa hasta la escritura.'
    }
  },
  {
    slug: 'termos-e-condicoes',
    priority: 0.7,
    titles: {
      pt: 'Termos e Condições | Terra Ventos',
      en: 'Terms & Conditions | Terra Ventos',
      es: 'Términos y Condiciones | Terra Ventos'
    },
    descriptions: {
      pt: 'Regras e diretrizes para navegação e serviços da Terra Ventos.',
      en: 'Rules and guidelines for browsing and using Terra Ventos services.',
      es: 'Reglas y directrices para la navegación y servicios de Terra Ventos.'
    }
  },
  {
    slug: 'politica-de-privacidade',
    priority: 0.7,
    titles: {
      pt: 'Política de Privacidade | Terra Ventos',
      en: 'Privacy Policy | Terra Ventos',
      es: 'Política de Privacidad | Terra Ventos'
    },
    descriptions: {
      pt: 'Como protegemos e respeitamos os seus dados pessoais.',
      en: 'How we protect and respect your personal data.',
      es: 'Cómo protegemos y respetamos sus datos personales.'
    }
  },
  {
    slug: 'contato',
    priority: 0.7,
    titles: {
      pt: 'Contato | Terra Ventos',
      en: 'Contact Us | Terra Ventos',
      es: 'Contacto | Terra Ventos'
    },
    descriptions: {
      pt: 'Canais oficiais de atendimento da Terra Ventos. CNPJ 60.726.249/0001-00.',
      en: 'Official service channels for Terra Ventos. CNPJ 60.726.249/0001-00.',
      es: 'Canales oficiales de atención de Terra Ventos. CNPJ 60.726.249/0001-00.'
    }
  },
  {
    slug: 'taiba',
    unlisted: true, // fora do ar a pedido (02/10/2026): página segue acessível, mas sai do sitemap
    priority: 0.8,
    image: '/imoveis/lote-barramar-lagoa-taiba-03.webp',
    titles: {
      pt: 'Oportunidades Exclusivas em Taíba | Terra Ventos',
      en: 'Exclusive Opportunities in Taíba | Terra Ventos',
      es: 'Oportunidades Exclusivas en Taíba | Terra Ventos'
    },
    descriptions: {
      pt: 'Terrenos selecionados com alto potencial de valorização e segurança jurídica na Taíba. Opções com MATRÍCULA e VISTA MAR.',
      en: 'Selected land plots with high appreciation potential and legal security in Taíba. Options with clear title and sea view.',
      es: 'Terrenos seleccionados con alto potencial de valorización y seguridad jurídica en Taíba. Opciones con escritura y vista al mar.'
    }
  },
  {
    slug: 'tatajuba',
    priority: 0.8,
    image: '/imoveis/area-exclusiva-tatajuba-guriu-100000m-01.webp',
    titles: {
      pt: 'Imóveis em Tatajuba | Terra Ventos',
      en: 'Properties in Tatajuba | Terra Ventos',
      es: 'Inmuebles en Tatajuba | Terra Ventos'
    },
    descriptions: {
      pt: 'Terrenos e imóveis à venda em Tatajuba, no litoral oeste do Ceará — natureza preservada, dunas intocadas e um dos destinos com valorização mais acelerada da região.',
      en: 'Land and properties for sale in Tatajuba, on Ceará\'s west coast — preserved nature, untouched dunes and one of the fastest-appreciating destinations in the region.',
      es: 'Terrenos e inmuebles en venta en Tatajuba, en el litoral oeste de Ceará — naturaleza preservada, dunas intactas y uno de los destinos con mayor valorización de la región.'
    }
  },
  {
    slug: 'prea',
    priority: 0.8,
    image: '/imoveis/mansao-praia-do-prea-01.webp',
    titles: {
      pt: 'Imóveis no Preá | Terra Ventos',
      en: 'Properties in Preá | Terra Ventos',
      es: 'Inmuebles en Preá | Terra Ventos'
    },
    descriptions: {
      pt: 'Terrenos, casas e mansões à venda na Praia do Preá — o maior spot de kitesurf e wingfoil do Ceará, com infraestrutura em crescimento e alto padrão de investimento.',
      en: 'Land, houses and mansions for sale in Preá Beach — the biggest kitesurf and wingfoil spot in Ceará, with growing infrastructure and high-end investment appeal.',
      es: 'Terrenos, casas y mansiones en venta en la Playa de Preá — el mayor spot de kitesurf y wingfoil de Ceará, con infraestructura en crecimiento y alto potencial de inversión.'
    }
  },
  {
    slug: 'bitupita',
    priority: 0.8,
    image: '/imoveis/terrenos-bitupita-01.webp',
    titles: {
      pt: 'Imóveis em Bitupitá | Terra Ventos',
      en: 'Properties in Bitupitá | Terra Ventos',
      es: 'Inmuebles en Bitupitá | Terra Ventos'
    },
    descriptions: {
      pt: 'Terrenos e imóveis pé na areia em Bitupitá — a nova fronteira do investimento no litoral cearense, com praias intocadas e potencial de valorização único.',
      en: 'Beachfront land and properties in Bitupitá — the new frontier of investment on the Ceará coast, with untouched beaches and unique appreciation potential.',
      es: 'Terrenos e inmuebles frente al mar en Bitupitá — la nueva frontera de inversión en el litoral cearense, con playas intactas y un potencial de valorización único.'
    }
  },
  {
    slug: 'ventoafavor',
    priority: 0.6,
    titles: {
      pt: 'Vento a Favor | Comunidade Terra Ventos',
      en: 'Vento a Favor | Terra Ventos Community',
      es: 'Vento a Favor | Comunidad Terra Ventos'
    },
    descriptions: {
      pt: 'A comunidade Terra Ventos para investidores e apaixonados por kitesurf no litoral do Ceará.',
      en: 'The Terra Ventos community for investors and kitesurfing enthusiasts on the Ceará coast.',
      es: 'La comunidad Terra Ventos para inversores y apasionados del kitesurf en el litoral de Ceará.'
    }
  }
];

// Gerar Sitemap.xml
let sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">`;

Object.entries(locales).forEach(([langId, data]) => {
  const langPrefix = langId === 'pt' ? '' : `/${langId}`;
  
  // Home Page
  const homePath = langId === 'pt' ? templatePath : path.resolve(distPath, langId, 'index.html');
  generatePage(homePath, data.homeTitle, data.homeDesc, '/banners/banners-01.webp', `${baseUrl}${langPrefix}/`, data.code, langId, null, '/', null, PAGE_KEYWORDS.home[langId]);
  console.log(`Página Home gerada para: ${langId}`);

  sitemap += `
  <url>
    <loc>${baseUrl}${langPrefix}/</loc>
    <priority>1.0</priority>
    <xhtml:link rel="alternate" hreflang="pt" href="${baseUrl}/"/>
    <xhtml:link rel="alternate" hreflang="en" href="${baseUrl}/en/"/>
    <xhtml:link rel="alternate" hreflang="es" href="${baseUrl}/es/"/>
  </url>`;

  // Listagem de Propriedades (Oportunidades)
  const listPath = path.resolve(distPath, langId === 'pt' ? '' : langId, 'propriedades', 'index.html');
  const listTitle = langId === 'pt'
    ? 'Imóveis à Venda no Litoral do Ceará — Casas, Terrenos e Frente Mar | Terra Ventos'
    : langId === 'en'
      ? 'Properties for Sale on the Ceará Coast — Houses, Land, Beachfront | Terra Ventos'
      : 'Inmuebles en Venta en la Costa de Ceará — Casas, Terrenos, Frente al Mar | Terra Ventos';
  const listedCount = data.properties.filter((p) => !p.unlisted).length;
  const listDesc = langId === 'pt'
    ? `${listedCount} imóveis à venda no litoral oeste do Ceará: casas de praia, terrenos e áreas frente mar no Preá, Barrinha, Tatajuba, Guriú, Guajiru e região.`
    : langId === 'en'
      ? `${listedCount} properties for sale on Ceará's west coast, Brazil: beach houses, land and beachfront plots in Preá, Barrinha, Tatajuba, Guriú, Guajiru and more.`
      : `${listedCount} inmuebles en venta en la costa oeste de Ceará, Brasil: casas de playa, terrenos y áreas frente al mar en Preá, Barrinha, Tatajuba, Guriú, Guajiru y más.`;
  const listImgAlt = langId === 'pt'
    ? 'Imóveis de Luxo no Ceará — Terra Ventos'
    : langId === 'en'
      ? 'Luxury Real Estate in Ceará — Terra Ventos'
      : 'Inmuebles de Lujo en Ceará — Terra Ventos';
  generatePage(listPath, listTitle, listDesc, '/og-propriedades.png', `${baseUrl}${langPrefix}/propriedades`, data.code, langId, listImgAlt, '/propriedades', null, PAGE_KEYWORDS.propriedades[langId]);
  console.log(`Página Listagem Propriedades gerada para: ${langId}`);

  sitemap += `
  <url>
    <loc>${baseUrl}${langPrefix}/propriedades</loc>
    <priority>0.9</priority>
    <xhtml:link rel="alternate" hreflang="pt" href="${baseUrl}/propriedades"/>
    <xhtml:link rel="alternate" hreflang="en" href="${baseUrl}/en/propriedades"/>
    <xhtml:link rel="alternate" hreflang="es" href="${baseUrl}/es/propriedades"/>
  </url>`;

  // Institucionais + taiba + ventoafavor
  staticPages.forEach(p => {
    const pagePath = path.resolve(distPath, langId === 'pt' ? '' : langId, p.slug, 'index.html');
    const title = p.titles[langId];
    const desc = p.descriptions[langId];
    const keywords = PAGE_KEYWORDS[p.slug]?.[langId] || '';
    generatePage(pagePath, title, desc, p.image || '/og-propriedades.png', `${baseUrl}${langPrefix}/${p.slug}`, data.code, langId, null, `/${p.slug}`, null, keywords);
    console.log(`Página estática gerada: ${langId} - ${p.slug}`);
    if (p.unlisted) return;

    sitemap += `
  <url>
    <loc>${baseUrl}${langPrefix}/${p.slug}</loc>
    <priority>${p.priority ?? 0.7}</priority>
    <xhtml:link rel="alternate" hreflang="pt" href="${baseUrl}/${p.slug}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${baseUrl}/en/${p.slug}"/>
    <xhtml:link rel="alternate" hreflang="es" href="${baseUrl}/es/${p.slug}"/>
  </url>`;
  });

  // Propriedades — toda propriedade ganha página estática, mesmo unlisted
  // (acessível por link direto); só o sitemap.xml exclui as unlisted, para
  // não promover ativamente fichas marcadas como "não listar".
  data.properties.forEach(prop => {
    const propPath = path.resolve(distPath, langId === 'pt' ? '' : langId, 'propriedade', prop.slug, 'index.html');
    generatePage(propPath, prop.title, prop.description, prop.image, `${baseUrl}${langPrefix}/propriedade/${prop.slug}`, data.code, langId, null, `/propriedade/${prop.slug}`, prop, prop.keywords);
    console.log(`Página Propriedade gerada: ${langId} - ${prop.slug}${prop.unlisted ? ' (unlisted, fora do sitemap)' : ''}`);

    if (prop.unlisted) return;

    sitemap += `
  <url>
    <loc>${baseUrl}${langPrefix}/propriedade/${prop.slug}</loc>
    <priority>0.8</priority>
    <xhtml:link rel="alternate" hreflang="pt" href="${baseUrl}/propriedade/${prop.slug}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${baseUrl}/en/propriedade/${prop.slug}"/>
    <xhtml:link rel="alternate" hreflang="es" href="${baseUrl}/es/propriedade/${prop.slug}"/>
  </url>`;
  });
});

// Páginas HTML standalone fora do app React (sem versão /en, /es — sem hreflang alternates)
// "/bitupita" saiu daqui: agora é gerada com hreflang completo no laço de staticPages acima.
const standalonePages = [
  { loc: '/advogados', priority: 0.5 },
  { loc: '/parceiros', priority: 0.5 },
  { loc: '/founders', priority: 0.5 },
  { loc: '/aboutme', priority: 0.4 },
  { loc: '/gowind.html', priority: 0.4 },
  { loc: '/kite-coast-land-report/', priority: 0.7 }, // relatório de preços em inglês, gerado pelo tools/raio-x/14_relatorio.py
];
standalonePages.forEach(({ loc, priority }) => {
  sitemap += `
  <url>
    <loc>${baseUrl}${loc}</loc>
    <priority>${priority}</priority>
  </url>`;
});

sitemap += `\n</urlset>`;

// llms.txt — resumo para assistentes de IA (ChatGPT, Claude, Perplexity, Gemini),
// gerado a cada build com os imóveis publicados no momento.
{
  const pt = locales.pt.properties.filter((p) => !p.unlisted);
  const lines = pt.map((p) => {
    const price = p.price ? ` — ${p.priceTag ? `${p.priceTag} ` : ''}${p.price}` : '';
    return `- [${p.title}](${baseUrl}/propriedade/${p.slug}): ${p.location || ''}${price}`;
  });
  const llms = `# Terra Ventos
> Imobiliária (${CRECI}) no litoral oeste do Ceará, Brasil — casas de praia, terrenos e áreas frente mar, de Icaraizinho a Bitupitá. Real estate agency on Ceará's west coast, Brazil. Atendimento em português, inglês e espanhol.

## Sobre / About
A Terra Ventos é uma imobiliária especializada no litoral oeste do Ceará. Vende casas de praia, terrenos e áreas frente mar, com assessoria completa da busca à escritura: análise de documentação, due diligence e negociação. Atende compradores do Brasil e do exterior.
Terra Ventos is a real estate agency on the west coast of Ceará, Brazil (near Jericoacoara, the kitesurf coast). It sells beach houses, land and beachfront plots, with full support from search to deed: title review, due diligence and negotiation.

## Regiões de atuação / Regions
Icaraizinho (Amontada), Ilha do Guajiru (Itarema), Barrinha (Acaraú), Preá (Cruz, vizinha de Jericoacoara), Tatajuba e Guriú (Camocim), Curimãs e Bitupitá (Barroquinha).

## Imóveis à venda agora / Properties for sale (${pt.length})
${lines.join('\n')}

Lista completa e filtros: ${baseUrl}/propriedades (EN: ${baseUrl}/en/propriedades · ES: ${baseUrl}/es/propriedades)
Preços e disponibilidade podem mudar; confirme com a Terra Ventos.

## Contato / Contact
- WhatsApp: +55 85 98557-2807 (https://wa.me/5585985572807)
- Site: ${baseUrl}
- Instagram: https://instagram.com/terraventos
- Endereço: Rua Monsenhor Bruno, 1153, sala 608, Aldeota, Fortaleza/CE
- CNPJ: 60.726.249/0001-00

## Conteúdo / Content
- Blog: ${baseUrl}/blog
- Pesquisa de mercado "Lotes na Rota do Vento" (dez/2026, PDF em português): https://drive.google.com/file/d/1bIg9k6I9AYLt5n29R7GgPahEV-w9DRkR/view
`;
  fs.writeFileSync(path.resolve(distPath, 'llms.txt'), llms);
  console.log(`llms.txt gerado com ${pt.length} imóveis.`);
}
fs.writeFileSync(path.resolve(distPath, 'sitemap.xml'), sitemap);
console.log('Sitemap.xml gerado com sucesso.');

console.log('Finalizado: Todas as páginas individuais e localizadas foram criadas.');
