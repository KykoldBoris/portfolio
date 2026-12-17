// Сборка живого демо Sushi San для портфолио (статичные файлы, без сервера).
//
// 1. Копирует фронтенд Sushi San во временную папку scripts/.demo (оригинал НЕ меняется).
// 2. Вносит в копию правки для демо: свой API-мок вместо сервера, относительные пути, без Service Worker.
// 3. Снимает с живого приложения снимок меню и отзывов (только чтение), заменяет платёжные реквизиты заглушками.
// 4. Собирает Vite-ом в public/demo/sushisan и кладёт рядом пережатые фото.
//
// Запуск: node scripts/build-demo.mjs

import { execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const SRC = path.resolve(ROOT, '../Claude_Sushisan_bot'); // проект Sushi San
const LIVE = 'https://sushisan.sushisan.workers.dev';
const WORK = path.join(ROOT, 'scripts/.demo/app');
const OUT = path.join(ROOT, 'public/demo/sushisan');

const log = (s) => console.log('•', s);

/* ------------------------------------------------------------------ */
/* 1. Копия исходников                                                  */
/* ------------------------------------------------------------------ */
log('копирую исходники Sushi San');
rmSync(path.dirname(WORK), { recursive: true, force: true });
mkdirSync(WORK, { recursive: true });
cpSync(path.join(SRC, 'index.html'), path.join(WORK, 'index.html'));
cpSync(path.join(SRC, 'src/web'), path.join(WORK, 'src/web'), { recursive: true });
cpSync(path.join(SRC, 'src/shared'), path.join(WORK, 'src/shared'), { recursive: true });
mkdirSync(path.join(WORK, 'public'));
for (const f of ['icon.png', 'logo-wide.png', 'logo-square.png']) cpSync(path.join(SRC, 'public', f), path.join(WORK, 'public', f));
// зависимости берём из проекта Sushi San (ссылка-«junction», ничего не копируется и не меняется)
symlinkSync(path.join(SRC, 'node_modules'), path.join(WORK, 'node_modules'), 'junction');

/* ------------------------------------------------------------------ */
/* 2. Правки копии под демо                                             */
/* ------------------------------------------------------------------ */
function patch(file, pairs) {
  const p = path.join(WORK, file);
  let s = readFileSync(p, 'utf8');
  for (const [from, to] of pairs) {
    if (!s.includes(from)) throw new Error(`Не нашёл в ${file}: ${from.slice(0, 60)} — исходники Sushi San изменились, поправьте build-demo.mjs`);
    s = s.split(from).join(to);
  }
  writeFileSync(p, s);
}
log('правлю копию под демо');
patch('index.html', [
  ['<script src="https://telegram.org/js/telegram-web-app.js"></script>', ''],
  ['<link rel="manifest" href="/manifest.webmanifest" />', ''],
  ['href="/icon.png"', 'href="icon.png"'],
  ['src="/src/web/main.tsx"', 'src="/src/web/demo/entry.tsx"'],
  ['<title>Sushi San — доставка суші</title>', '<title>Sushi San — демо</title>\n    <meta name="robots" content="noindex" />\n    <style>html { scrollbar-width: none; } html::-webkit-scrollbar { display: none; }</style>'],
]);
patch('src/web/main.tsx', [['import.meta.env.PROD && "serviceWorker" in navigator', 'false']]);
// фото: абсолютный путь /img/… → относительный img/…, иначе на GitHub Pages они уйдут в корень домена
{
  const walk = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
      e.isDirectory() ? walk(path.join(dir, e.name)) : /\.(tsx?|css)$/.test(e.name) ? [path.join(dir, e.name)] : [],
    );
  let n = 0;
  for (const f of walk(path.join(WORK, 'src/web'))) {
    const s = readFileSync(f, 'utf8');
    const t = s.replaceAll('`/img/${', '`img/${').replaceAll("'/img/", "'img/").replaceAll('"/img/', '"img/');
    if (t !== s) {
      writeFileSync(f, t);
      n++;
    }
  }
  if (!n) throw new Error('Не нашёл путей /img/ — исходники Sushi San изменились');
}
patch('src/web/components/Seasonal.tsx', [['src="/logo-wide.png"', 'src="logo-wide.png"']]);
patch('src/web/components/ui.tsx', [['src="/logo-wide.png"', 'src="logo-wide.png"']]);
patch('src/web/pages/Menu.tsx', [['src="/logo-square.png"', 'src="logo-square.png"']]);
patch('src/web/components/ContactBlock.tsx', [
  ['+380… (лише локальний тест)', '+380…'],
  ['Тестовий режим: у Telegram номер береться лише з контакту.', 'Демо: номер нікуди не надсилається. У справжньому застосунку він береться з Telegram.'],
]);

mkdirSync(path.join(WORK, 'src/web/demo/data'), { recursive: true });
cpSync(path.join(ROOT, 'demo-src/sushisan-api-mock.ts'), path.join(WORK, 'src/web/demo/api-mock.ts'));
// мок должен подменить fetch раньше, чем приложение начнёт грузить меню
writeFileSync(path.join(WORK, 'src/web/demo/entry.tsx'), "import './api-mock';\nimport '../main';\n");

/* ------------------------------------------------------------------ */
/* 3. Снимок данных (только GET)                                        */
/* ------------------------------------------------------------------ */
log('снимаю меню и отзывы с живого приложения');
const get = async (p) => {
  const r = await fetch(LIVE + p);
  if (!r.ok) throw new Error(`${p}: ${r.status}`);
  return r.json();
};
const menu = await get('/api/menu');
const availability = await get('/api/availability');
const reviews = await get('/api/reviews/public');

// демо-режим: оформление без Telegram, «відкрито», без игры и онлайн-оплаты
Object.assign(menu, { devMode: true, isOpenNow: true });
Object.assign(menu.settings, {
  notice: 'Демо-версія: замовлення нікуди не надсилаються 🙂',
  closed_today: false,
  closed_dates: '',
  game_enabled: false,
  online_enabled: false,
  online_ready: false,
  // настоящие реквизиты в демо не показываем
  payment_details: 'Реквізити для оплати приходять у справжньому замовленні.',
  payment_copy: '',
  card_number: '0000 0000 0000 0000',
  card_holder: 'ДЕМО',
  fop_recipient: 'ФОП Демо',
  fop_iban: 'UA000000000000000000000000000',
  fop_code: '0000000000',
  fop_bank: 'Демо-банк',
});
const data = path.join(WORK, 'src/web/demo/data');
writeFileSync(path.join(data, 'menu.json'), JSON.stringify(menu));
writeFileSync(path.join(data, 'availability.json'), JSON.stringify(availability));
writeFileSync(path.join(data, 'reviews.json'), JSON.stringify(reviews));
log(`меню: ${menu.products.length} позиций, отзывов: ${reviews.reviews?.length ?? 0}`);

/* ------------------------------------------------------------------ */
/* 4. Сборка                                                            */
/* ------------------------------------------------------------------ */
log('собираю Vite');
writeFileSync(
  path.join(WORK, 'vite.demo.config.mjs'),
  `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({
  root: ${JSON.stringify(WORK)},
  base: './',
  plugins: [react(), tailwindcss()],
  logLevel: 'warn',
  build: { outDir: ${JSON.stringify(OUT)}, emptyOutDir: true, chunkSizeWarningLimit: 1500 },
});
`,
);
execFileSync(
  process.execPath,
  [path.join(SRC, 'node_modules/vite/bin/vite.js'), 'build', '--config', path.join(WORK, 'vite.demo.config.mjs'), '--configLoader', 'native'],
  { cwd: WORK, stdio: 'inherit' },
);

/* ------------------------------------------------------------------ */
/* 5. Фото: скачать и пережать (480 px, WebP)                           */
/* ------------------------------------------------------------------ */
const keys = new Set([
  ...menu.products.map((p) => p.image_key),
  ...(reviews.top ?? []).map((t) => t.image_key),
].filter(Boolean));
log(`фото: ${keys.size} шт.`);
let bytes = 0;
await Promise.all(
  [...keys].map(async (key, i) => {
    await new Promise((r) => setTimeout(r, i * 40)); // не долбим сервер разом
    const res = await fetch(`${LIVE}/img/${key}`);
    if (!res.ok) return console.warn('  нет фото', key, res.status);
    const file = path.join(OUT, 'img', key);
    mkdirSync(path.dirname(file), { recursive: true });
    const info = await sharp(Buffer.from(await res.arrayBuffer()))
      .resize({ width: 480, withoutEnlargement: true })
      .webp({ quality: 78, alphaQuality: 85 })
      .toFile(file);
    bytes += info.size;
  }),
);
log(`фото готовы: ${(bytes / 1024 / 1024).toFixed(1)} МБ`);
log(`демо собрано → ${path.relative(ROOT, OUT)}`);
