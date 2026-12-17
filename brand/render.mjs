// Рендер вариантов аватарки (brand/avatars.html) в PNG 1080×1080 + лист сравнения.
// Запуск: node brand/render.mjs
import { chromium } from 'playwright-core';
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const dir = path.resolve('brand');
const out = path.join(dir, 'out');
mkdirSync(out, { recursive: true });

const b = await chromium.launch({ channel: 'chrome' });
const page = await b.newPage({ viewport: { width: 1200, height: 1200 } });
await page.goto(pathToFileURL(path.join(dir, 'avatars.html')).href);
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(300);
const ids = await page.$$eval('.av', (els) => els.map((e) => e.id));
for (const id of ids) await page.locator('#' + id).screenshot({ path: path.join(out, `avatar-${id}.png`) });
await b.close();

// лист сравнения: круг 300 px + как в ленте (56 px) на тёмной и светлой теме
const circle = (size) => Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="#fff"/></svg>`);
const round = async (file, size) =>
  sharp(file).resize(size, size).composite([{ input: circle(size), blend: 'dest-in' }]).png().toBuffer();

const COL = 380;
const W = COL * ids.length;
const H = 560;
const label = (t, x) => `<text x="${x}" y="40" font-family="Segoe UI, Arial" font-size="30" font-weight="700" fill="#fff" text-anchor="middle">${t}</text>`;
const layers = [];
let svgText = '';
for (const [i, id] of ids.entries()) {
  const file = path.join(out, `avatar-${id}.png`);
  const x = i * COL;
  svgText += label(String(i + 1), x + COL / 2);
  layers.push({ input: await round(file, 300), left: x + 40, top: 70 });
  layers.push({ input: await round(file, 56), left: x + 100, top: 420 });
  layers.push({ input: await round(file, 56), left: x + 220, top: 420 });
}
const bg = Buffer.from(`<svg width="${W}" height="${H}">
  <rect width="${W}" height="${H}" fill="#2b2b2b"/>
  ${ids.map((_, i) => `<rect x="${i * COL + 80}" y="400" width="96" height="96" rx="14" fill="#000"/><rect x="${i * COL + 200}" y="400" width="96" height="96" rx="14" fill="#fff"/>`).join('')}
  ${svgText}
  <text x="${W / 2}" y="540" font-family="Segoe UI, Arial" font-size="22" fill="#aaa" text-anchor="middle">внизу — размер как в ленте и комментариях, на тёмной и светлой теме Instagram</text>
</svg>`);
await sharp(bg).composite(layers).png().toFile(path.join(out, 'sheet.png'));
console.log('ok:', ids.join(', '));
