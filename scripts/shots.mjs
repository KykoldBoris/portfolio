// Скриншоты живых приложений для мокапов (телефон и ноутбук).
// Запуск: node scripts/shots.mjs
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const OUT = 'scripts/.shots';
mkdirSync(OUT, { recursive: true });

const targets = [
  { name: 'anker', url: 'https://anker-shop.anker-shop-cloud.workers.dev' },
  { name: 'sushisan', url: 'https://sushisan.sushisan.workers.dev' },
];
const sizes = [
  { tag: 'phone', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { tag: 'laptop', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
];

const browser = await chromium.launch({ channel: 'chrome' });
for (const t of targets) {
  for (const s of sizes) {
    const { tag, ...opts } = s;
    const ctx = await browser.newContext({ ...opts, locale: 'uk-UA', colorScheme: 'dark' });
    const page = await ctx.newPage();
    try {
      await page.goto(t.url, { waitUntil: 'networkidle', timeout: 30000 });
      await page.waitForTimeout(2000);
      await page.screenshot({ path: `${OUT}/${t.name}-${tag}.png` });
      console.log('ok', t.name, tag);
    } catch (e) {
      console.log('fail', t.name, tag, e.message.split('\n')[0]);
    }
    await ctx.close();
  }
}
await browser.close();
