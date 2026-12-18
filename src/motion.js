// Анимации сайта: плавный скролл Lenis + GSAP (ScrollTrigger, SplitText).
// Анимируем только transform и opacity, чтобы было плавно на телефонах.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { onBeforeLangChange, onLangChange } from './i18n.js';

gsap.registerPlugin(ScrollTrigger, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

export function initMotion() {
  setupHeader();
  if (reduceMotion) return; // без анимаций: всё видно сразу, скролл обычный

  document.documentElement.classList.add('has-motion');
  setupLenis();
  setupStory();
  setupReveals();
  setupHeroFloat();
  setupServices();
  setupProcess();
  setupDevices();
  if (finePointer) setupMagnets();

  // Заголовки разбиваем на слова после загрузки шрифтов, иначе строки посчитаются неверно
  const fontsReady = Promise.race([
    Promise.all([document.fonts.load('600 64px "Unbounded Variable"'), document.fonts.load('400 18px "Manrope Variable"')]).catch(() => {}),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
  fontsReady.then(() => {
    createSplits();
    heroIntro();
    ScrollTrigger.refresh();
  });

  // Смена языка: разбираем заголовки до замены текста и собираем заново после
  onBeforeLangChange(revertSplits);
  onLangChange(() => {
    createSplits();
    ScrollTrigger.refresh();
  });
}

/* ------------------------------------------------------------
   Плавный скролл
   ------------------------------------------------------------ */
let lenis;
function setupLenis() {
  lenis = new Lenis({
    autoRaf: false,
    lerp: 0.1,
    anchors: { offset: -40 },
  });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

/* ------------------------------------------------------------
   Шапка: фон после начала прокрутки, прячется при скролле вниз
   ------------------------------------------------------------ */
function setupHeader() {
  const header = $('.header');
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate(self) {
      const y = self.scroll();
      header.classList.toggle('is-scrolled', y > 24);
      header.classList.toggle('is-hidden', !reduceMotion && self.direction === 1 && y > 700);
    },
  });
}

/* ------------------------------------------------------------
   Заголовки: слова выплывают снизу из-под маски строки
   ------------------------------------------------------------ */
const SPLIT_TARGETS = '.hero__title, .section-title, .case__title, .try__title, .contact__title';
let splits = [];

function createSplits() {
  splits = $$(SPLIT_TARGETS).map((el) => {
    const isHero = el.matches('.hero__title');
    gsap.set(el, { visibility: 'visible' });
    return SplitText.create(el, {
      type: 'words,lines',
      mask: 'lines',
      linesClass: 'split-line',
      autoSplit: true,
      onSplit(self) {
        return gsap.from(self.words, {
          yPercent: 120,
          rotate: isHero ? 6 : 3,
          transformOrigin: '0% 100%',
          duration: isHero ? 1.3 : 1.1,
          ease: 'expo.out',
          stagger: isHero ? 0.07 : 0.045,
          delay: isHero ? 0.15 : 0,
          scrollTrigger: isHero ? undefined : { trigger: el, start: 'top 88%', once: true },
        });
      },
    });
  });
}

function revertSplits() {
  splits.forEach((s) => s.revert());
  splits = [];
}

/* ------------------------------------------------------------
   Первый экран: вступление
   ------------------------------------------------------------ */
function heroIntro() {
  gsap.set('[data-hero]', { visibility: 'visible' });
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.from('.hero .eyebrow', { y: 20, autoAlpha: 0, duration: 1 }, 0.05)
    .from('.hero__lead', { y: 30, autoAlpha: 0, duration: 1.2 }, 0.6)
    .from('.hero__actions > *', { y: 26, autoAlpha: 0, duration: 1.1, stagger: 0.08 }, 0.75)
    .from('.hero__scroll', { autoAlpha: 0, duration: 1 }, 1.2)
    .fromTo(
      '.ui-float',
      { autoAlpha: 0, scale: 0.7, yPercent: 40 },
      { autoAlpha: 1, scale: 1, yPercent: 0, duration: 1.4, ease: 'back.out(1.5)', stagger: 0.12 },
      0.35,
    );
}

/* ------------------------------------------------------------
   Первый экран: карточки плавают, реагируют на мышь и скролл
   ------------------------------------------------------------ */
function setupHeroFloat() {
  const hero = $('.hero');
  const cards = $$('.ui-card');
  const floats = $$('.ui-float');

  // лёгкое «покачивание»
  cards.forEach((card, i) => {
    gsap.to(card, {
      y: gsap.utils.random(-16, 16),
      rotation: gsap.utils.random(-2.5, 2.5),
      duration: gsap.utils.random(3.2, 5),
      ease: 'sine.inOut',
      yoyo: true,
      repeat: -1,
      delay: 1.5 + i * 0.15,
    });
  });

  // параллакс за курсором (только мышь)
  if (finePointer) {
    const depth = [34, 22, 44, 16, 26];
    const movers = floats.map((el, i) => ({
      x: gsap.quickTo(el, 'x', { duration: 1.2, ease: 'power3' }),
      y: gsap.quickTo(el, 'y', { duration: 1.2, ease: 'power3' }),
      d: depth[i % depth.length],
    }));
    hero.addEventListener('pointermove', (e) => {
      const nx = e.clientX / innerWidth - 0.5;
      const ny = e.clientY / innerHeight - 0.5;
      movers.forEach((m) => {
        m.x(nx * m.d);
        m.y(ny * m.d);
      });
    });
  }

  // при скролле карточки улетают вверх быстрее текста, текст мягко гаснет
  const tl = gsap.timeline({
    scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: true, invalidateOnRefresh: true },
  });
  tl.to('.hero__float', { y: () => -innerHeight * 0.35, ease: 'none' }, 0)
    .to('.hero__content', { y: () => innerHeight * 0.12, autoAlpha: 0.15, ease: 'none' }, 0);
}

/* ------------------------------------------------------------
   Появление блоков снизу
   ------------------------------------------------------------ */
function setupReveals() {
  const items = $$(
    [
      '.stat',
      '.section-head .eyebrow',
      '.section-lead',
      '.case__index',
      '.case__head .eyebrow',
      '.case__lead',
      '.anker__points li',
      '.booking__note',
      '.booking__switch',
      '.case__head .case__links',
      '.case__facts > div',
      '.case--sushi .case__links',
      '.try__text > *',
      '.services__deal',
      '.contact .eyebrow',
      '.contact .btn--huge',
      '.contact__handle',
    ].join(','),
  );
  gsap.set(items, { autoAlpha: 0, y: 44 });
  ScrollTrigger.batch(items, {
    start: 'top 90%',
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, { autoAlpha: 1, y: 0, duration: 1.1, ease: 'expo.out', stagger: 0.09, overwrite: true }),
  });

  // Телефон «Спробуйте самі» въезжает с поворотом
  gsap.from('.try .phone', {
    y: 140,
    rotation: 7,
    autoAlpha: 0,
    duration: 1.5,
    ease: 'expo.out',
    scrollTrigger: { trigger: '.try', start: 'top 75%', once: true },
  });

  gsap.from('.booking .phone', {
    y: 140,
    rotation: -7,
    autoAlpha: 0,
    duration: 1.5,
    ease: 'expo.out',
    scrollTrigger: { trigger: '.booking', start: 'top 75%', once: true },
  });
}

/* ------------------------------------------------------------
   Кейс Sushi San: телефон «прилипает», подписи меняются
   ------------------------------------------------------------ */
function setupStory() {
  const story = $('.story');
  const steps = $$('.story__step', story);
  const media = $$('.phone__media', story);
  const bars = $$('.story__progress i', story);
  const phone = $('.phone', story);
  let current = -1;
  let onScreen = false; // видео грузятся и играют, только когда кейс рядом с экраном

  const syncVideos = () => {
    media.forEach((m) => {
      if (m.tagName !== 'VIDEO') return;
      const i = Number(m.dataset.step);
      const on = i === current;
      // активное и следующее видео подгружаем заранее, остальные — по мере надобности
      if (onScreen && (on || i === current + 1) && m.preload !== 'auto') m.preload = 'auto';
      if (on && onScreen) {
        if (m.paused) m.play().catch(() => {});
      } else if (!m.paused) m.pause();
    });
  };

  const setStep = (i) => {
    if (i === current) return;
    current = i;
    steps.forEach((s, k) => s.classList.toggle('is-active', k === i));
    bars.forEach((b, k) => b.classList.toggle('is-active', k === i));
    media.forEach((m) => {
      const on = Number(m.dataset.step) === i;
      m.classList.toggle('is-active', on);
      if (on && m.tagName === 'VIDEO') m.currentTime = 0; // каждый шаг — с начала ролика
    });
    syncVideos();
    // лёгкий «тап» по телефону при смене экрана
    gsap.fromTo(phone, { scale: 0.97 }, { scale: 1, duration: 0.7, ease: 'back.out(2.5)', overwrite: 'auto' });
  };
  setStep(0);



  const mm = gsap.matchMedia();

  // Десктоп: подписи скроллятся, телефон стоит (position: sticky)
  mm.add('(min-width: 861px)', () => {
    steps.forEach((step, i) =>
      ScrollTrigger.create({
        trigger: step,
        start: 'top 55%',
        end: 'bottom 55%',
        onToggle: (self) => self.isActive && setStep(i),
      }),
    );
    gsap.from(phone, {
      y: 160,
      rotation: -6,
      autoAlpha: 0,
      duration: 1.6,
      ease: 'expo.out',
      scrollTrigger: { trigger: story, start: 'top 80%', once: true },
    });
  });

  // Телефон: весь блок закрепляется на экране, подписи сменяют друг друга
  mm.add('(max-width: 860px)', () => {
    story.classList.add('is-pinned');
    ScrollTrigger.create({
      trigger: story,
      start: 'top top',
      end: () => '+=' + innerHeight * steps.length * 0.75,
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      onUpdate: (self) => setStep(Math.min(steps.length - 1, Math.floor(self.progress * steps.length))),
    });
    return () => story.classList.remove('is-pinned');
  });

  // Видимость кейса: закреплённый блок физически на экране, поэтому хватает IntersectionObserver.
  // Запас 50% сверху и снизу — ролики начинают грузиться чуть раньше, чем блок появится.
  new IntersectionObserver(
    ([entry]) => {
      onScreen = entry.isIntersecting;
      syncVideos();
    },
    { rootMargin: '50% 0px 50% 0px' },
  ).observe(story);
}

/* ------------------------------------------------------------
   Услуги: карточки лежат стопкой и раскладываются при скролле
   ------------------------------------------------------------ */
function setupServices() {
  const grid = $('.services__grid');
  const cards = $$('.service', grid);
  const mm = gsap.matchMedia();

  mm.add('(min-width: 601px)', () => {
    gsap.from(cards, {
      x: (i, el) => grid.offsetWidth / 2 - (el.offsetLeft + el.offsetWidth / 2),
      y: (i, el) => grid.offsetHeight / 2 - (el.offsetTop + el.offsetHeight / 2) + 80,
      rotation: (i) => (i - (cards.length - 1) / 2) * 7,
      ease: 'power2.out',
      stagger: 0.04,
      scrollTrigger: {
        trigger: grid,
        start: 'top 92%',
        end: 'top 35%',
        scrub: 1,
        invalidateOnRefresh: true,
      },
    });
  });

  mm.add('(max-width: 600px)', () => {
    gsap.set(cards, { autoAlpha: 0, y: 60, rotation: 3 });
    ScrollTrigger.batch(cards, {
      start: 'top 88%',
      once: true,
      onEnter: (batch) =>
        gsap.to(batch, { autoAlpha: 1, y: 0, rotation: 0, duration: 1.1, ease: 'expo.out', stagger: 0.1 }),
    });
  });
}

/* ------------------------------------------------------------
   Этапы работы: линия рисуется, шаги появляются по очереди
   ------------------------------------------------------------ */
function setupProcess() {
  const list = $('.process__list');
  const steps = $$('.pstep', list);
  const mm = gsap.matchMedia();

  mm.add('(min-width: 901px)', () => {
    const tl = gsap.timeline({
      scrollTrigger: { trigger: list, start: 'top 85%', end: 'top 40%', scrub: 1 },
    });
    tl.from('.process__rail', { scaleX: 0, ease: 'none', duration: steps.length }, 0);
    steps.forEach((step, i) => {
      tl.from(step, { '--dot': 0, duration: 0.3, ease: 'back.out(3)' }, i * 0.9)
        .from(step.children, { y: 30, autoAlpha: 0, duration: 0.8, stagger: 0.1, ease: 'power3.out' }, i * 0.9);
    });
  });

  mm.add('(max-width: 900px)', () => {
    gsap.from(steps, {
      x: 80,
      autoAlpha: 0,
      duration: 1.1,
      ease: 'expo.out',
      stagger: 0.1,
      scrollTrigger: { trigger: list, start: 'top 85%', once: true },
    });
  });
}

/* ------------------------------------------------------------
   Анкер: ноутбук и телефон с разной скоростью (параллакс)
   ------------------------------------------------------------ */
function setupDevices() {
  const devices = $('.devices');
  const st = { trigger: devices, start: 'top bottom', end: 'bottom 40%', scrub: 1 };
  gsap.from('.laptop', { y: 90, autoAlpha: 0.3, ease: 'none', scrollTrigger: st });
  gsap.from('.devices .phone--small', { y: 240, rotation: 9, ease: 'none', scrollTrigger: { ...st } });
}

/* ------------------------------------------------------------
   «Магнитные» главные кнопки (только мышь)
   ------------------------------------------------------------ */
function setupMagnets() {
  $$('.btn--accent, .btn--case').forEach((btn) => {
    const xTo = gsap.quickTo(btn, 'x', { duration: 0.6, ease: 'power3' });
    const yTo = gsap.quickTo(btn, 'y', { duration: 0.6, ease: 'power3' });
    btn.addEventListener('pointermove', (e) => {
      const r = btn.getBoundingClientRect();
      xTo((e.clientX - r.left - r.width / 2) * 0.25);
      yTo((e.clientY - r.top - r.height / 2) * 0.35);
    });
    btn.addEventListener('pointerleave', () => {
      xTo(0);
      yTo(0);
    });
  });
}

export { lenis };
