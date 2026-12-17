// Рендер всех картинок для Instagram из instagram/src/slides.html в instagram/<папки>.
// Запуск: node instagram/src/render.mjs
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const src = path.resolve('instagram/src');
const out = path.resolve('instagram');
const b = await chromium.launch({ channel: 'chrome' });
const page = await b.newPage({ viewport: { width: 1200, height: 2000 } });
await page.goto(pathToFileURL(path.join(src, 'slides.html')).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForFunction(() => [...document.images].every((i) => i.complete));
await page.waitForTimeout(300);
const items = await page.$$eval('[data-out]', (els) => els.map((e) => e.dataset.out));
for (const [i, rel] of items.entries()) {
  const file = path.join(out, rel);
  mkdirSync(path.dirname(file), { recursive: true });
  await page.locator('[data-out]').nth(i).screenshot({ path: file });
}
await b.close();
console.log(`готово: ${items.length} картинок`);
