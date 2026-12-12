// Gera src/data/heroImages.json: imóveis cuja foto principal tem qualidade para o
// banner da home (largura ≥ 1280 px e formato horizontal). Roda antes de cada build,
// então imóveis novos com foto pequena ou vertical ficam fora do banner automaticamente.
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { oportunidadesData } from '../src/data/oportunidadesData.ts';

const MIN_WIDTH = 1280;
const root = path.resolve(import.meta.dirname, '..');
const ok = [];
for (const item of oportunidadesData) {
  if (item.unlisted || item.category === 'temporada') continue;
  const img = item.gallery?.main || item.image;
  if (!img || img.startsWith('http') || /planta/i.test(img)) continue;
  try {
    const { width = 0, height = 0 } = await sharp(path.join(root, 'public', img)).metadata();
    if (width >= MIN_WIDTH && width > height * 1.2) ok.push(item.slug);
  } catch {
    /* imagem ausente ou ilegível: fica fora do banner */
  }
}
fs.writeFileSync(path.join(root, 'src/data/heroImages.json'), `${JSON.stringify(ok, null, 2)}\n`);
console.log(`Banner da home: ${ok.length} imóveis com foto em alta resolução.`);
