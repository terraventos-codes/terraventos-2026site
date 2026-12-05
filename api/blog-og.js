// Imagem de preview social (og:image) de um post do blog: a foto de capa do post
// recortada em 1200x630 com o logo oficial da Terra Ventos aplicado na base.
// É o que aparece no card do link no WhatsApp, Instagram, LinkedIn etc.
// Uso: /api/blog-og?slug=<slug-do-post>
import sharp from 'sharp';
import { LOGO_WHITE_PNG_BASE64 } from './_blog-logo.js';
import { fetchPublishedPost, isValidSlug, requestOrigin } from './_blog-post.js';

const WIDTH = 1200;
const HEIGHT = 630;
const LOGO_WIDTH = 300;
const LOGO_BOTTOM_MARGIN = 48;
const MAX_IMAGE_BYTES = 20 * 1024 * 1024;
const DEFAULT_IMAGE_PATH = '/og/banners/banners-01.webp';

// Degradê azul-marinho na metade de baixo, só para o logo branco ter contraste.
const GRADIENT_SVG = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.45" stop-color="#0b1a2b" stop-opacity="0"/>
        <stop offset="1" stop-color="#0b1a2b" stop-opacity="0.78"/>
      </linearGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
  </svg>`,
);

async function downloadImage(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error(`Imagem respondeu ${response.status}`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    throw new Error('Imagem vazia ou grande demais');
  }
  return buffer;
}

function resolveImageUrl(source, origin) {
  if (!source) return null;
  if (source.startsWith('/')) return `${origin}${source}`;
  return /^https?:\/\//i.test(source) ? source : null;
}

async function composePreview(photo) {
  const logo = await sharp(Buffer.from(LOGO_WHITE_PNG_BASE64, 'base64'))
    .resize({ width: LOGO_WIDTH })
    .toBuffer({ resolveWithObject: true });

  return sharp(photo)
    .rotate()
    .resize(WIDTH, HEIGHT, { fit: 'cover', position: 'attention' })
    .composite([
      { input: GRADIENT_SVG },
      {
        input: logo.data,
        left: Math.round((WIDTH - logo.info.width) / 2),
        top: HEIGHT - logo.info.height - LOGO_BOTTOM_MARGIN,
      },
    ])
    .jpeg({ quality: 82, mozjpeg: true })
    .toBuffer();
}

export default async function handler(req, res) {
  const origin = requestOrigin(req);
  const defaultImageUrl = `${origin}${DEFAULT_IMAGE_PATH}`;
  const slug = Array.isArray(req.query?.slug) ? req.query.slug[0] : req.query?.slug;

  try {
    let coverUrl = null;
    if (isValidSlug(slug)) {
      const post = await fetchPublishedPost(slug);
      coverUrl = resolveImageUrl(post?.cover_image_url, origin);
    }

    let photo;
    try {
      photo = await downloadImage(coverUrl || defaultImageUrl);
    } catch (error) {
      // Capa fora do ar (link externo expirado, por exemplo): usa a imagem institucional.
      if (!coverUrl) throw error;
      photo = await downloadImage(defaultImageUrl);
    }

    const image = await composePreview(photo);

    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800');
    return res.status(200).send(image);
  } catch (error) {
    console.error('[blog-og] falha ao gerar preview:', error);
    res.setHeader('Cache-Control', 'no-store');
    return res.redirect(302, defaultImageUrl);
  }
}
