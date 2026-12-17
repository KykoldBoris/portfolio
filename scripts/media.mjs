// Готовит картинки для сайта: скриншоты -> WebP, фото роллов -> маленькие WebP.
// Запуск: node scripts/media.mjs
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';

const OUT = 'public/media';
mkdirSync(OUT, { recursive: true });
const SUSHI = '../Claude_Sushisan_bot/assets/products-cut';

const jobs = [
  ['scripts/.shots/anker-laptop.png', 'anker-laptop.webp', 1440, 80],
  ['scripts/.shots/anker-phone.png', 'anker-phone.webp', 780, 80],
  ['scripts/.shots/sushisan-phone.png', 'sushisan-menu.webp', 780, 80],
  [`${SUSHI}/philadelphia.webp`, 'roll-philadelphia.webp', 320, 82],
  [`${SUSHI}/set-kansai.webp`, 'roll-set.webp', 320, 82],
  [`${SUSHI}/maki-salmon.webp`, 'roll-maki.webp', 320, 82],
];
for (const [src, dst, w, q] of jobs) {
  const info = await sharp(src).resize({ width: w, withoutEnlargement: true }).webp({ quality: q }).toFile(`${OUT}/${dst}`);
  console.log(dst, info.width + 'x' + info.height, Math.round(info.size / 1024) + 'KB');
}
