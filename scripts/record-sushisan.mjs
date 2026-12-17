// Автозапись коротких видео Sushi San для кейса на сайте.
// Браузер в размере телефона (390×844) сам кликает по живому приложению,
// на месте каждого тапа вспыхивает кружок. Кадры пишутся через CDP screencast,
// потом ffmpeg собирает из них WebM + MP4 (без звука, для autoplay/loop).
//
// Безопасность: все запросы кроме GET к приложению блокируются — заказ уйти не может.
// Кнопку «Замовити» сценарии не нажимают.
//
// Запуск:  node scripts/record-sushisan.mjs            — все сценарии
//          node scripts/record-sushisan.mjs menu style — только выбранные
//          DEBUG=1 node scripts/record-sushisan.mjs    — плюс скриншоты каждого шага

import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync, statSync } from 'node:fs';
import path from 'node:path';

const APP = 'https://sushisan.sushisan.workers.dev/';
const OUT = 'public/media/video';
const TMP = 'scripts/.rec';
const DEBUG = !!process.env.DEBUG;
const VIEW = { width: 390, height: 844 };
const VIDEO_W = 600; // ширина ролика: хватает для телефона на сайте при 2× плотности

/* ------------------------------------------------------------------ */
/* Кружок на месте тапа                                                */
/* ------------------------------------------------------------------ */
const TAP_SCRIPT = `
(() => {
  // палец: кружок появляется при касании, едет за пальцем при свайпе и гаснет с кольцом
  const css = \`
    .__tap{position:fixed;z-index:2147483647;pointer-events:none;width:46px;height:46px;margin:-23px 0 0 -23px;
      border-radius:50%;background:rgba(255,255,255,.36);box-shadow:0 0 0 2px rgba(255,255,255,.9),0 0 24px rgba(255,255,255,.35);
      animation:__in .18s cubic-bezier(.22,1,.36,1) both}
    .__tap.__up{animation:__out .55s cubic-bezier(.22,1,.36,1) forwards}
    .__tap.__up::after{content:"";position:absolute;inset:-2px;border-radius:50%;border:2px solid rgba(255,255,255,.75);
      animation:__ring .55s cubic-bezier(.22,1,.36,1) forwards}
    @keyframes __in{from{transform:scale(.55);opacity:.6}to{transform:scale(1);opacity:1}}
    @keyframes __out{from{transform:scale(1);opacity:1}to{transform:scale(.85);opacity:0}}
    @keyframes __ring{from{transform:scale(1);opacity:.9}to{transform:scale(2.1);opacity:0}}
  \`;
  const ensureCss = () => {
    if (document.getElementById('__tapcss')) return;
    const s = document.createElement('style'); s.id = '__tapcss'; s.textContent = css;
    document.documentElement.appendChild(s);
  };
  let dot = null;
  const place = (t) => { dot.style.left = t.clientX + 'px'; dot.style.top = t.clientY + 'px'; };
  const opt = { capture: true, passive: true };
  document.addEventListener('touchstart', (e) => {
    if (window.__noTap || !e.touches[0]) return;
    ensureCss();
    dot = document.createElement('div');
    dot.className = '__tap';
    place(e.touches[0]);
    document.documentElement.appendChild(dot);
  }, opt);
  document.addEventListener('touchmove', (e) => { if (dot && e.touches[0]) place(e.touches[0]); }, opt);
  const up = () => {
    if (!dot) return;
    const d = dot; dot = null;
    d.classList.add('__up');
    setTimeout(() => d.remove(), 600);
  };
  document.addEventListener('touchend', up, opt);
  document.addEventListener('touchcancel', up, opt);
})();
`;

// Флаг devMode включает служебную подсказку у поля телефона — в настоящем приложении её нет
const HIDE_DEV_HINTS = `
(() => {
  const fix = () => {
    document.querySelectorAll('p').forEach((p) => {
      if (p.textContent.startsWith('Тестовий режим')) p.style.display = 'none';
    });
    document.querySelectorAll('input[placeholder*="локальний тест"]').forEach((i) => (i.placeholder = '+380'));
  };
  new MutationObserver(fix).observe(document, { childList: true, subtree: true });
})();
`;

/* ------------------------------------------------------------------ */
/* Запись кадров через CDP screencast                                   */
/* ------------------------------------------------------------------ */
async function startScreencast(page) {
  const cdp = await page.context().newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
    frames.push({ t: metadata.timestamp, data });
    try { await cdp.send('Page.screencastFrameAck', { sessionId }); } catch {}
  });
  await cdp.send('Page.startScreencast', {
    format: 'jpeg',
    quality: 92,
    maxWidth: VIEW.width * 2,
    maxHeight: VIEW.height * 2,
    everyNthFrame: 1,
  });
  return {
    cdp,
    frames,
    now: () => Date.now() / 1000,
    stop: () => cdp.send('Page.stopScreencast').catch(() => {}),
  };
}

/** Собирает кадры [from, to] в видео с правильными длительностями кадров. */
function encode(name, frames, from, to) {
  const dir = path.join(TMP, name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });

  // кадр, который был на экране в момент начала, + все кадры внутри интервала
  const before = frames.filter((f) => f.t <= from).pop();
  const inside = frames.filter((f) => f.t > from && f.t <= to);
  const list = [...(before ? [{ ...before, t: from }] : []), ...inside];
  if (list.length < 2) throw new Error(`${name}: слишком мало кадров (${list.length})`);

  let concat = '';
  list.forEach((f, i) => {
    const file = `f${String(i).padStart(5, '0')}.jpg`;
    writeFileSync(path.join(dir, file), Buffer.from(f.data, 'base64'));
    const next = i + 1 < list.length ? list[i + 1].t : to;
    concat += `file '${file}'\nduration ${Math.max(0.001, next - f.t).toFixed(4)}\n`;
  });
  concat += `file 'f${String(list.length - 1).padStart(5, '0')}.jpg'\n`;
  writeFileSync(path.join(dir, 'list.txt'), concat);

  mkdirSync(OUT, { recursive: true });
  const input = ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(dir, 'list.txt')];
  // JPEG-кадры идут в «полном» цветовом диапазоне — Chrome такой VP9 не декодирует, переводим в стандартный (tv)
  const vf = `fps=30,scale=${VIDEO_W}:-2:flags=lanczos:in_range=pc:out_range=tv,format=yuv420p`;
  const webm = path.join(OUT, `${name}.webm`);
  const mp4 = path.join(OUT, `${name}.mp4`);
  const poster = path.join(OUT, `${name}.webp`);

  execFileSync('ffmpeg', [...input, '-vf', vf, '-color_range', 'tv', '-an', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '36',
    '-row-mt', '1', '-deadline', 'good', '-cpu-used', '2', webm]);
  execFileSync('ffmpeg', [...input, '-vf', vf, '-color_range', 'tv', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27',
    '-profile:v', 'high', '-movflags', '+faststart', mp4]);
  // постер — первый кадр (показывается, пока видео не загрузилось)
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, 'f00000.jpg'),
    '-vf', `scale=${VIDEO_W}:-2`, '-quality', '80', poster]);

  const kb = (f) => Math.round(statSync(f).size / 1024) + ' KB';
  console.log(`  ✓ ${name}: ${(to - from).toFixed(1)} c, ${list.length} кадров → webm ${kb(webm)}, mp4 ${kb(mp4)}`);
}

/* ------------------------------------------------------------------ */
/* Действия «пальцем»                                                  */
/* ------------------------------------------------------------------ */
function actions(page, rec, name) {
  let n = 0;
  const shot = async (label) => {
    if (!DEBUG) return;
    mkdirSync(path.join(TMP, 'debug'), { recursive: true });
    await page.screenshot({ path: path.join(TMP, 'debug', `${name}-${String(++n).padStart(2, '0')}-${label}.png`) });
  };
  const wait = (ms) => page.waitForTimeout(ms);

  /** Тап по центру элемента (элемент сначала прокручивается в зону видимости). */
  const tap = async (locator, label = 'tap', { pause = 380 } = {}) => {
    const el = locator.first();
    await el.waitFor({ state: 'visible', timeout: 10000 });
    await el.scrollIntoViewIfNeeded();
    const box = await el.boundingBox();
    await wait(pause);
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await shot(label);
  };

  /** Свайп пальцем (настоящие touch-события): dy > 0 — листаем вниз. */
  const swipe = async (dy, { x = VIEW.width * 0.58, y = VIEW.height * 0.72, ms = 420 } = {}) => {
    if (Math.abs(dy) > 440) {
      // длинный свайп — двумя движениями, чтобы палец не уходил за край экрана
      await swipe(dy / 2, { x, y, ms });
      await wait(120);
      return swipe(dy / 2, { x, y, ms });
    }
    const send = (type, pts) => rec.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
    const steps = 16;
    await send('touchStart', [{ x, y }]);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const e = 1 - (1 - t) * (1 - t); // палец замедляется к концу
      await send('touchMove', [{ x: x - 6 * t, y: y - dy * e }]);
      await wait(ms / steps);
    }
    await send('touchEnd', []);
    await shot(`swipe${dy}`);
  };

  const type = async (locator, text) => {
    await tap(locator, 'focus');
    await page.keyboard.type(text, { delay: 55 });
    await shot('typed');
  };

  return { tap, swipe, wait, type, shot };
}

/* ------------------------------------------------------------------ */
/* Сценарии                                                             */
/* ------------------------------------------------------------------ */
const scenarios = {
  // 1. Меню и выбор блюд
  async menu(page, a, mark) {
    await page.waitForTimeout(1500);
    mark.start();
    await a.wait(700);
    await a.swipe(420);
    await a.wait(500);
    await a.tap(page.locator('[data-chip]').filter({ hasText: 'Філадельф' }), 'chip');
    await a.wait(1100);
    await a.swipe(260);
    await a.wait(500);
    await a.tap(page.locator('[data-cat] img').nth(2), 'card');
    await a.wait(1600);
    mark.end();
  },

  // 2. Допы и соусы
  async extras(page, a, mark) {
    await page.locator('[data-chip]').filter({ hasText: 'Філадельф' }).first().click();
    await page.waitForTimeout(900);
    await page.evaluate(() => (window.__noTap = true));
    await page.locator('[data-cat] img').nth(2).click();
    await page.waitForTimeout(1300);
    await page.evaluate(() => (window.__noTap = false));
    mark.start();
    await a.wait(600);
    await a.tap(page.getByRole('switch').filter({ hasText: 'Слабосолений' }), 'mild');
    await a.wait(500);
    const x2 = page.getByRole('switch').filter({ hasText: 'Подвійний' });
    if (await x2.count()) {
      await a.tap(x2, 'x2');
      await a.wait(450);
    }
    await a.tap(page.getByRole('button', { name: /^Додати ·/ }), 'add');
    await a.wait(1000);
    await a.tap(page.locator('#cart-bar'), 'cart');
    await a.wait(900);
    await a.tap(page.getByRole('button', { name: '2', exact: true }), 'persons');
    await a.wait(450);
    const plusNear = (text) =>
      page.getByText(text).first().locator('xpath=ancestor::div[.//button[@aria-label="Більше"]][1]').getByRole('button', { name: 'Більше' });
    await a.tap(plusNear('Затискачі для паличок'), 'clamps');
    await a.wait(450);
    await a.tap(plusNear(/Васабі/), 'wasabi');
    await a.wait(1100);
    mark.end();
  },

  // 3. Корзина и оформление заказа (кнопку «Замовити» не нажимаем)
  async checkout(page, a, mark) {
    await page.evaluate(() => (window.__noTap = true));
    await page.locator('[data-cat] img').nth(1).click();
    await page.waitForTimeout(1100);
    await page.getByRole('button', { name: /^Додати ·/ }).click();
    await page.waitForTimeout(800);
    await page.locator('#cart-bar').click();
    await page.waitForTimeout(1500);
    await page.evaluate(() => (window.__noTap = false));
    mark.start();
    await a.wait(600);
    await a.tap(page.getByRole('button', { name: /Адреса/ }), 'step-address');
    await a.wait(700);
    await a.type(page.getByPlaceholder('напр. вул. Шевченка, 12'), 'вул. Шевченка, 12');
    await a.wait(300);
    await a.swipe(300);
    await a.wait(400);
    await a.tap(page.getByRole('button', { name: 'Завтра', exact: true }), 'tomorrow');
    await a.wait(600);
    await a.swipe(620);
    await a.wait(400);
    await a.tap(page.getByText('Переказ на картку').first(), 'pay');
    await a.wait(1200);
    mark.end();
  },

  // 4. Оформление и стиль
  async style(page, a, mark) {
    await page.waitForTimeout(1500);
    mark.start();
    await a.wait(900);
    await a.tap(page.getByRole('button', { name: 'Список' }), 'list');
    await a.wait(1100);
    await a.tap(page.getByRole('button', { name: 'Сітка' }), 'grid');
    await a.wait(700);
    await a.swipe(480);
    await a.wait(700);
    await a.tap(page.getByRole('navigation').getByText('Відгуки'), 'reviews');
    await a.wait(1500);
    mark.end();
  },
};

/* ------------------------------------------------------------------ */
/* Запуск                                                               */
/* ------------------------------------------------------------------ */
const only = process.argv.slice(2);
const names = only.length ? only : Object.keys(scenarios);
const files = { menu: 'sushi-1-menu', extras: 'sushi-2-extras', checkout: 'sushi-3-checkout', style: 'sushi-4-style' };

// флаг масштаба 2× — чтобы screencast отдавал чёткие кадры 780×1688, а не 390×844
const browser = await chromium.launch({ channel: 'chrome', args: ['--force-device-scale-factor=2'] });
for (const name of names) {
  console.log(`▶ ${name}`);
  const ctx = await browser.newContext({
    viewport: VIEW,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    locale: 'uk-UA',
    timezoneId: 'Europe/Kyiv',
    colorScheme: 'dark',
    serviceWorkers: 'block',
  });

  // Только чтение: всё, что не GET, к приложению не пропускаем
  await ctx.route('**/*', (route) => {
    const req = route.request();
    if (req.method() !== 'GET' && req.url().startsWith(APP)) return route.abort();
    return route.fallback();
  });
  // Открываем экран оформления вне Telegram (флаг демо-режима только в этом браузере)
  // и показываем заведение открытым — меняются только ответы, которые видит этот браузер
  await ctx.route('**/api/menu*', async (route) => {
    const res = await route.fetch();
    const json = await res.json();
    json.devMode = true;
    json.isOpenNow = true; // снимаем «как днём», даже если запись идёт вечером
    await route.fulfill({ response: res, json });
  });
  await ctx.route('**/api/availability*', async (route) => {
    const res = await route.fetch();
    const json = await res.json();
    if (json.now) json.now.minutes = 13 * 60 + 5; // «сейчас» = 13:05 по Киеву
    if (json.rules) json.rules.closed_today = false; // вечером админка закрывает приём на сегодня
    await route.fulfill({ response: res, json });
  });
  await ctx.addInitScript(TAP_SCRIPT);
  await ctx.addInitScript(HIDE_DEV_HINTS);

  const page = await ctx.newPage();
  await page.goto(APP, { waitUntil: 'networkidle' });
  await page.locator('[data-cat] img').first().waitFor({ timeout: 20000 });

  const rec = await startScreencast(page);
  let from = 0;
  let to = 0;
  const mark = { start: () => (from = rec.now()), end: () => (to = rec.now()) };
  try {
    await scenarios[name](page, actions(page, rec, name), mark);
    await page.waitForTimeout(150);
    await rec.stop();
    encode(files[name], rec.frames, from, to);
  } catch (e) {
    console.log(`  ✗ ${name}: ${e.message.split('\n')[0]}`);
    mkdirSync(path.join(TMP, 'debug'), { recursive: true });
    await page.screenshot({ path: path.join(TMP, 'debug', `${name}-error.png`) }).catch(() => {});
  }
  await ctx.close();
}
await browser.close();
