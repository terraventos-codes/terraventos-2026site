// HTML de um post do blog (/blog/:slug, /en/blog/:slug, /es/blog/:slug) com a
// metadata do próprio post já no <head>: título, descrição, og:image, canonical,
// hreflang e JSON-LD. Os posts vivem no Supabase e não passam pelo
// generate-static.mjs, então sem isto todo link de post compartilhado no WhatsApp
// (e todo crawler que não executa JS) recebia o título, o texto e a foto da home.
//
// A página servida continua sendo o mesmo index.html do build: o app React carrega
// normalmente por cima. Se algo falhar aqui, devolve o index.html intacto.
import fs from 'fs';
import path from 'path';
import { SITE_URL, fetchPublishedPost, isValidSlug, postVersion, requestOrigin, toLang } from './_blog-post.js';

const LOCALES = {
  pt: { html: 'pt-BR', og: 'pt_BR', prefix: '' },
  en: { html: 'en', og: 'en_US', prefix: '/en' },
  es: { html: 'es', og: 'es_ES', prefix: '/es' },
};

let cachedTemplate = null;

async function loadTemplate(origin) {
  if (cachedTemplate) return cachedTemplate;
  try {
    // Incluído no bundle da função via "functions.includeFiles" no vercel.json.
    cachedTemplate = fs.readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf8');
    return cachedTemplate;
  } catch {
    // Fallback: busca o index.html estático deste mesmo deploy.
    const response = await fetch(`${origin}/index.html`, { signal: AbortSignal.timeout(6000) });
    if (!response.ok) throw new Error(`index.html respondeu ${response.status}`);
    cachedTemplate = await response.text();
    return cachedTemplate;
  }
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function pick(post, field, lang) {
  return (post[`${field}_${lang}`] || post[`${field}_pt`] || '').trim();
}

// Troca a tag encontrada pelo regex; se o template não tiver a tag, injeta antes do </head>.
// O replacement é sempre uma função para que "$" em títulos (ex.: "R$ 1 mi") não seja interpretado.
function setTag(html, pattern, tag) {
  if (pattern.test(html)) return html.replace(pattern, () => tag);
  return html.replace('</head>', () => `${tag}\n</head>`);
}

function renderPostHtml(template, post, lang) {
  const locale = LOCALES[lang];
  const slug = post.slug;
  const title = pick(post, 'title', lang);
  const description = pick(post, 'excerpt', lang) || title;
  const pageTitle = title.includes('Terra Ventos') ? title : `${title} | Terra Ventos`;
  const url = `${SITE_URL}${locale.prefix}/blog/${slug}`;
  const imageUrl = `${SITE_URL}/api/blog-og?slug=${encodeURIComponent(slug)}&v=${postVersion(post)}`;

  const t = escapeHtml(title);
  const pt = escapeHtml(pageTitle);
  const d = escapeHtml(description);
  const u = escapeHtml(url);
  const img = escapeHtml(imageUrl);

  let html = template;

  // Básico
  html = html.replace(/<html lang="[^"]*"/, () => `<html lang="${locale.html}"`);
  html = setTag(html, /<title>[\s\S]*?<\/title>/, `<title>${pt}</title>`);
  html = setTag(html, /<meta name="description" content="[^"]*" ?\/?>/, `<meta name="description" content="${d}" />`);
  html = html.replace(/\s*<meta name="keywords" content="[^"]*" ?\/?>/g, '');

  // Open Graph — o título do card é o título do post, sem sufixo
  html = setTag(html, /<meta property="og:type" content="[^"]*" ?\/?>/, '<meta property="og:type" content="article" />');
  html = setTag(html, /<meta property="og:url" content="[^"]*" ?\/?>/, `<meta property="og:url" content="${u}" />`);
  html = setTag(html, /<meta property="og:title" content="[^"]*" ?\/?>/, `<meta property="og:title" content="${t}" />`);
  html = setTag(html, /<meta property="og:description" content="[^"]*" ?\/?>/, `<meta property="og:description" content="${d}" />`);
  html = setTag(html, /<meta property="og:image" content="[^"]*" ?\/?>/, `<meta property="og:image" content="${img}" />`);
  html = setTag(html, /<meta property="og:image:width" content="[^"]*" ?\/?>/, '<meta property="og:image:width" content="1200" />');
  html = setTag(html, /<meta property="og:image:height" content="[^"]*" ?\/?>/, '<meta property="og:image:height" content="630" />');
  html = setTag(html, /<meta property="og:image:alt" content="[^"]*" ?\/?>/, `<meta property="og:image:alt" content="${t}" />`);
  html = setTag(html, /<meta property="og:locale" content="[^"]*" ?\/?>/, `<meta property="og:locale" content="${locale.og}" />`);

  // Twitter / X
  html = setTag(html, /<meta name="twitter:url" content="[^"]*" ?\/?>/, `<meta name="twitter:url" content="${u}" />`);
  html = setTag(html, /<meta name="twitter:title" content="[^"]*" ?\/?>/, `<meta name="twitter:title" content="${t}" />`);
  html = setTag(html, /<meta name="twitter:description" content="[^"]*" ?\/?>/, `<meta name="twitter:description" content="${d}" />`);
  html = setTag(html, /<meta name="twitter:image" content="[^"]*" ?\/?>/, `<meta name="twitter:image" content="${img}" />`);

  // Canônica e hreflang apontam para este post em cada idioma, nunca para a home
  const altUrl = (code) => escapeHtml(`${SITE_URL}${LOCALES[code].prefix}/blog/${slug}`);
  html = setTag(html, /<link rel="canonical" href="[^"]*" ?\/?>/, `<link rel="canonical" href="${u}" />`);
  html = setTag(html, /<link rel="alternate" hreflang="pt-BR" href="[^"]*" ?\/?>/, `<link rel="alternate" hreflang="pt-BR" href="${altUrl('pt')}" />`);
  html = setTag(html, /<link rel="alternate" hreflang="en-US" href="[^"]*" ?\/?>/, `<link rel="alternate" hreflang="en-US" href="${altUrl('en')}" />`);
  html = setTag(html, /<link rel="alternate" hreflang="es-ES" href="[^"]*" ?\/?>/, `<link rel="alternate" hreflang="es-ES" href="${altUrl('es')}" />`);
  html = setTag(html, /<link rel="alternate" hreflang="x-default" href="[^"]*" ?\/?>/, `<link rel="alternate" hreflang="x-default" href="${altUrl('pt')}" />`);

  // Idioma inicial do app igual ao da URL
  html = html.replace(/localStorage\.setItem\('i18nextLng', '[a-z-]*'\)/i, () => `localStorage.setItem('i18nextLng', '${lang}')`);

  // Datas do artigo + dados estruturados
  const published = post.published_at || undefined;
  const modified = post.updated_at || published;
  const articleLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    description,
    image: [imageUrl],
    url,
    mainEntityOfPage: url,
    inLanguage: locale.html,
    datePublished: published,
    dateModified: modified,
    author: { '@type': 'Organization', name: 'Terra Ventos', url: SITE_URL },
    publisher: {
      '@type': 'Organization',
      name: 'Terra Ventos',
      url: SITE_URL,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo.avif` },
    },
  };
  const extraHead = [
    '<meta property="og:image:type" content="image/jpeg" />',
    published ? `<meta property="article:published_time" content="${escapeHtml(published)}" />` : '',
    modified ? `<meta property="article:modified_time" content="${escapeHtml(modified)}" />` : '',
    `<script type="application/ld+json">${JSON.stringify(articleLd).replace(/</g, '\\u003c')}</script>`,
  ]
    .filter(Boolean)
    .join('\n');
  html = html.replace('</head>', () => `${extraHead}\n</head>`);

  // Conteúdo estático dentro do #root (lido por crawlers sem JS; o React substitui ao carregar):
  // troca o bloco da home pelo título, resumo e imagem deste post.
  const staticMain = `<main>
        <article>
          <h1>${t}</h1>
          <p>${d}</p>
          <img src="${img}" alt="${t}" />
        </article>
      </main>`;
  html = html.replace(/<main>[\s\S]*?<\/main>/, () => staticMain);

  return html;
}

export default async function handler(req, res) {
  const origin = requestOrigin(req);
  const slug = Array.isArray(req.query?.slug) ? req.query.slug[0] : req.query?.slug;
  const lang = toLang(Array.isArray(req.query?.lang) ? req.query.lang[0] : req.query?.lang);

  let template;
  try {
    template = await loadTemplate(origin);
  } catch (error) {
    console.error('[blog-page] index.html indisponível:', error);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(500).send('Erro ao carregar a página. Tente novamente.');
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  try {
    const post = isValidSlug(slug) ? await fetchPublishedPost(slug) : null;

    if (!post) {
      // Post inexistente ou despublicado: o app mostra a página 404 dele; o status 404
      // real evita "soft 404" no Google (mesma lógica do middleware de /f/*).
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60');
      return res.status(404).send(template);
    }

    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600');
    return res.status(200).send(renderPostHtml(template, post, lang));
  } catch (error) {
    // Supabase fora do ar ou erro inesperado: serve o app como antes, sem cache.
    console.error('[blog-page] falha ao montar metadata:', error);
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).send(template);
  }
}
