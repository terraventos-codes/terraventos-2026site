/**
 * Facetas de navegação dos imóveis (região e tipo), usadas no menu "Imóveis à venda"
 * e nos filtros da página /propriedades.
 *
 * Calculadas sempre a partir dos dados em português (por slug), para que o filtro
 * funcione igual em PT/EN/ES mesmo com títulos traduzidos.
 */
import { oportunidadesData, type OportunidadeDetalhe } from '../data/oportunidadesData';
import { normalizeString } from './normalizeString';

/** Regiões em que a Terra Ventos atua, na ordem do menu. */
export const REGIOES = [
  'prea',
  'barrinha',
  'tatajuba',
  'guriu',
  'guajiru',
  'icaraizinho',
  'curimas',
] as const;
export type Regiao = (typeof REGIOES)[number];

export const TIPOS = ['casas', 'terrenos', 'frente-mar', 'lancamentos', 'temporada'] as const;
export type Tipo = (typeof TIPOS)[number];

const REGIAO_PATTERNS: Record<Regiao, RegExp> = {
  prea: /\bprea\b|parque nacional|cavalo bravo/,
  barrinha: /barrinha|castelhano/,
  tatajuba: /tatajuba/,
  guriu: /guriu/,
  guajiru: /guajiru|itarema|farol do itapaje|praia do farol/,
  icaraizinho: /icaraizinho|icarai de amontada|amontada/,
  curimas: /curima/,
};

const FRENTE_MAR = /frente mar|frente ao mar|frente a praia|pe na areia|beira[- ]mar|beachfront/;
const TERRENO = /^(terreno|terrenos|lote|lotes|area)\b|morada barlavento/;

type Facets = { regioes: Regiao[]; tipos: Tipo[] };

function computeFacets(item: OportunidadeDetalhe): Facets {
  const place = normalizeString(`${item.location} ${item.propertyTitle}`);
  const title = normalizeString(`${item.propertyTitle} ${item.searchTitle ?? ''} ${item.badge ?? ''}`);
  const regioes = REGIOES.filter((r) => REGIAO_PATTERNS[r].test(place));

  const tipos: Tipo[] = [];
  if (item.category === 'temporada') {
    tipos.push('temporada');
  } else {
    if (TERRENO.test(normalizeString(item.propertyTitle))) tipos.push('terrenos');
    else tipos.push('casas');
    if (item.category === 'lancamento') tipos.push('lancamentos');
  }
  if (FRENTE_MAR.test(`${title} ${place}`)) tipos.push('frente-mar');
  return { regioes, tipos };
}

const FACETS_BY_SLUG: Record<string, Facets> = Object.fromEntries(
  oportunidadesData.map((item) => [item.slug, computeFacets(item)]),
);

export function getFacets(slug: string): Facets {
  return FACETS_BY_SLUG[slug] ?? { regioes: [], tipos: [] };
}

export function matchesRegiao(slug: string, regiao: string | null): boolean {
  return !regiao || getFacets(slug).regioes.includes(regiao as Regiao);
}

export function matchesTipo(slug: string, tipo: string | null): boolean {
  return !tipo || getFacets(slug).tipos.includes(tipo as Tipo);
}

const LISTED = oportunidadesData.filter((item) => !item.unlisted);

/** Regiões que têm pelo menos um imóvel publicado — só essas aparecem no menu. */
export const REGIOES_COM_IMOVEIS: Regiao[] = REGIOES.filter((r) =>
  LISTED.some((item) => getFacets(item.slug).regioes.includes(r)),
);

/** Tipos com pelo menos um imóvel publicado. */
export const TIPOS_COM_IMOVEIS: Tipo[] = TIPOS.filter((tp) =>
  LISTED.some((item) => getFacets(item.slug).tipos.includes(tp)),
);
