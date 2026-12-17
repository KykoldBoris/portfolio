// Раскладка плавающих карточек первого экрана.
// Заголовок крупный, и на невысоких экранах (ноутбуки 1280×720, 1366×768) карточки из CSS налезали на текст.
// Здесь на каждом размере экрана замеряем текст и ставим каждую карточку как можно ближе
// к её позиции из CSS, но без наложений: при нехватке места карточка чуть уменьшается, а если места нет — прячется.

import { gsap } from 'gsap';
import { onLangChange } from './i18n.js';

const SCALES = [1, 0.92, 0.84, 0.76, 0.68];
const STEP = 12; // шаг перебора позиций, px
const TEXT_PAD = 18; // отступ от текста
const CARD_PAD = 14; // отступ между карточками
const ORDER = ['f1', 'f3', 'f2', 'f5', 'f4']; // кому место достаётся первым

export function initHeroLayout() {
  const hero = document.querySelector('.hero');
  const content = hero?.querySelector('.hero__content');
  const floats = [...(hero?.querySelectorAll('.ui-float') ?? [])];
  if (!hero || !content || !floats.length) return;

  // второй проход в следующем кадре: после разбивки заголовка на слова переносы строк могут смениться
  const run = () => {
    layout(hero, content, floats);
    requestAnimationFrame(() => layout(hero, content, floats));
  };
  // ждём именно шрифты заголовка: document.fonts.ready может сработать раньше, чем они начнут грузиться
  const fonts = Promise.all([
    document.fonts.load('600 64px "Unbounded Variable"'),
    document.fonts.load('400 18px "Manrope Variable"'),
  ]).catch(() => {});
  Promise.race([fonts, new Promise((r) => setTimeout(r, 2500))]).then(run);
  // язык: этот слушатель зарегистрирован раньше анимаций, поэтому срабатывает до повторной разбивки заголовка
  onLangChange(run);
  let t;
  addEventListener('resize', () => {
    clearTimeout(t);
    t = setTimeout(run, 150);
  });
}

function layout(hero, content, floats) {
  // 1. Сброс к позициям из CSS — это «желаемые» места
  for (const f of floats) {
    f.style.left = f.style.top = f.style.right = f.style.bottom = f.style.display = '';
  }
  const heroBox = hero.getBoundingClientRect();
  const W = hero.clientWidth;
  const H = hero.clientHeight;

  // 2. Замер текста без анимационных сдвигов (класс снимает transform на время замера, до отрисовки)
  content.classList.add('is-measuring');
  const obstacles = [];
  for (const el of content.querySelectorAll('[data-hero]')) {
    if (getComputedStyle(el).display === 'none') continue;
    const rects = el.matches('.hero__actions') ? [...el.children].map((c) => c.getBoundingClientRect()) : textRects(el);
    for (const r of rects) {
      if (r.width < 2 || r.height < 2) continue;
      obstacles.push(pad({ x: r.left - heroBox.left, y: r.top - heroBox.top, w: r.width, h: r.height }, TEXT_PAD));
    }
  }
  content.classList.remove('is-measuring');
  const scroll = hero.querySelector('.hero__scroll');
  if (scroll && getComputedStyle(scroll).display !== 'none') {
    const r = scroll.getBoundingClientRect();
    obstacles.push(pad({ x: r.left - heroBox.left, y: 0, w: r.width, h: H }, 12));
  }
  const top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 76) + 8;

  // 3. Расстановка по очереди
  const placed = [];
  const byName = (f) => ORDER.findIndex((n) => f.classList.contains(n));
  for (const f of [...floats].sort((a, b) => byName(a) - byName(b))) {
    if (getComputedStyle(f).display === 'none') continue;
    const w = f.offsetWidth;
    const h = f.offsetHeight;
    const want = { x: f.offsetLeft, y: f.offsetTop };
    let best = null;

    for (const s of SCALES) {
      const vw = w * s;
      const vh = h * s;
      // запас на поворот, покачивание и параллакс за мышью
      const mx = 12 + vh * 0.07;
      const my = 20 + vw * 0.07;
      const wantX = want.x + (w - vw) / 2;
      const wantY = want.y + (h - vh) / 2;
      for (let y = top + my; y + vh + my <= H; y += STEP) {
        for (let x = mx + 8; x + vw + mx + 8 <= W; x += STEP) {
          const box = { x: x - mx, y: y - my, w: vw + 2 * mx, h: vh + 2 * my };
          if (obstacles.some((o) => hit(box, o)) || placed.some((o) => hit(box, o))) continue;
          const score = Math.hypot(x - wantX, (y - wantY) * 1.4) + (1 - s) * 700;
          if (!best || score < best.score) best = { score, x, y, s, box };
        }
      }
    }

    if (!best) {
      f.style.display = 'none';
      continue;
    }
    placed.push(pad(best.box, CARD_PAD));
    f.style.right = f.style.bottom = 'auto';
    f.style.left = `${best.x - (w * (1 - best.s)) / 2}px`;
    f.style.top = `${best.y - (h * (1 - best.s)) / 2}px`;
    gsap.set(f.firstElementChild, { scale: best.s }); // через GSAP: он сам ведёт transform карточки
  }
}

/** Прямоугольники самого текста (по текстовым узлам), а не блоков-обёрток во всю ширину. */
function textRects(el) {
  const out = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue;
    range.selectNodeContents(n);
    out.push(...range.getClientRects());
  }
  return out;
}

const pad = (r, p) => ({ x: r.x - p, y: r.y - p, w: r.w + 2 * p, h: r.h + 2 * p });
const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
