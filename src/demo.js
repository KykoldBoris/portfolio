// Живі демо в мокапі телефона: Sushi San і онлайн-запис.
// Застосунок малюється в рідному розмірі 390 px і масштабується під екран мокапа.
// iframe створюється лише за кнопкою: сторінка не тягне зайві мегабайти, а на телефоні
// свайп по мокапу до запуску гортає сайт, а не застосунок.

const APP_W = 390;
// у dev Vite не віддає index.html за адресою папки, на Cloudflare Pages навпаки «/index.html» веде редиректом
const demoUrl = (name, query = '') => `${import.meta.env.BASE_URL}demo/${name}/${import.meta.env.DEV ? 'index.html' : ''}${query}`;

const DEMOS = {
  sushisan: { title: 'Демо Sushi San' },
  booking: { title: 'Демо онлайн-запису' },
};

function setupPhone(phone) {
  const name = phone.dataset.demo || 'sushisan';
  const host = phone.querySelector('[data-demo-host]');
  const cover = phone.querySelector('[data-demo-cover]');
  const start = phone.querySelector('[data-demo-start]');
  const clock = phone.querySelector('[data-demo-clock]');
  const poster = phone.querySelector('[data-demo-poster]');
  const scope = phone.closest('section') || document;
  const full = scope.querySelector('[data-demo-full]');
  const switches = [...scope.querySelectorAll('[data-demo-variant]')];

  let variant = switches.find((b) => b.getAttribute('aria-selected') === 'true')?.dataset.demoVariant || '';
  const url = () => demoUrl(name, variant ? `?v=${variant}` : '');
  if (full) full.href = url();

  // годинник у рядку статусу
  const tick = () => {
    clock.textContent = new Date().toLocaleTimeString('uk-UA', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Kyiv' });
  };
  tick();
  setInterval(tick, 30_000);

  let frame = null;
  const fit = () => {
    if (!frame) return;
    const scale = host.clientWidth / APP_W;
    frame.style.height = `${host.clientHeight / scale}px`;
    frame.style.transform = `scale(${scale})`;
  };
  new ResizeObserver(fit).observe(host);

  const launch = () => {
    cover.classList.remove('is-gone');
    cover.classList.add('is-loading');
    if (!frame) {
      frame = document.createElement('iframe');
      frame.title = DEMOS[name]?.title || 'Демо';
      host.append(frame);
    }
    frame.addEventListener(
      'load',
      () => {
        // даємо застосунку відмалюватися, потім знімаємо обкладинку
        setTimeout(() => {
          cover.classList.remove('is-loading');
          cover.classList.add('is-gone');
          frame.focus({ preventScroll: true });
        }, 350);
      },
      { once: true },
    );
    frame.src = url();
    fit();
  };

  start.addEventListener('click', () => {
    if (!frame) launch();
  });

  // перемикач варіантів (барбершоп / салон): міняє обкладинку, посилання й уже запущене демо
  switches.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (btn.dataset.demoVariant === variant) return;
      variant = btn.dataset.demoVariant;
      switches.forEach((b) => b.setAttribute('aria-selected', String(b === btn)));
      phone.dataset.variant = variant;
      if (poster) poster.src = `/media/${name}-${variant}.webp`;
      if (full) full.href = url();
      if (frame) launch();
    });
  });
}

export function initDemo() {
  document.querySelectorAll('[data-demo]').forEach(setupPhone);
}
