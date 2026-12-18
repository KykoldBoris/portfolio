// Обкладинки для демо онлайн-запису (головний екран барбершопу й салону).
// Потрібен запущений dev-сервер: npm run dev
// Запуск: node scripts/shots-booking.mjs
import { chromium } from 'playwright-core';
import sharp from 'sharp';

const BASE = process.env.BASE || 'http://127.0.0.1:5180/demo/booking/index.html';
const browser = await chromium.launch({ channel: 'chrome' });
for (const v of ['barber', 'salon']) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 798 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'uk-UA' });
  const page = await ctx.newPage();
  await page.goto(`${BASE}?v=${v}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForTimeout(1200);
  const png = await page.screenshot();
  await sharp(png).webp({ quality: 82 }).toFile(`public/media/booking-${v}.webp`);
  console.log('ok', v);
  await ctx.close();
}
await browser.close();
