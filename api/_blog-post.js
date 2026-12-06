// Leitura de um post publicado do blog direto pela API REST do Supabase (sem o SDK,
// para manter as funções de preview leves). Compartilhado por api/blog-page.js e
// api/blog-og.js. Arquivos com "_" no início não viram endpoint na Vercel.

export const SITE_URL = 'https://www.terraventos.com';

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,199}$/i;

const POST_FIELDS = [
  'slug',
  'published_at',
  'updated_at',
  'cover_image_url',
  'title_pt',
  'title_en',
  'title_es',
  'excerpt_pt',
  'excerpt_en',
  'excerpt_es',
].join(',');

export function isValidSlug(slug) {
  return typeof slug === 'string' && SLUG_PATTERN.test(slug);
}

export function toLang(lang) {
  return lang === 'en' || lang === 'es' ? lang : 'pt';
}

/** Origem da própria requisição (domínio de produção ou de preview). */
export function requestOrigin(req) {
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'www.terraventos.com';
  const protocol = req.headers['x-forwarded-proto'] || 'https';
  return `${protocol}://${host}`;
}

/**
 * Retorna o post publicado com esse slug, ou null se não existir.
 * Lança erro quando o Supabase não responde — quem chama decide o fallback.
 */
export async function fetchPublishedPost(slug) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !key) {
    throw new Error('Credenciais do Supabase não configuradas');
  }

  const query = new URLSearchParams({
    slug: `eq.${slug}`,
    published: 'eq.true',
    select: POST_FIELDS,
    limit: '1',
  });

  const response = await fetch(`${supabaseUrl}/rest/v1/posts?${query}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) {
    throw new Error(`Supabase respondeu ${response.status}`);
  }

  const rows = await response.json();
  return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
}

/** Versão curta do post (muda quando ele é editado) para invalidar caches de imagem. */
export function postVersion(post) {
  const stamp = Date.parse(post.updated_at || post.published_at || '');
  return Number.isFinite(stamp) ? Math.floor(stamp / 1000).toString(36) : '1';
}
