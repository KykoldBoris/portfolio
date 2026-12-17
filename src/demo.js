// Живое демо Sushi San в мокапе телефона.
// Приложение рисуется в родном размере 390 px и масштабируется под экран мокапа.
// iframe создаётся только по кнопке: страница не тянет лишние ~1 МБ, а на телефоне
// свайп по мокапу до запуска листает сайт, а не приложение.

const APP_W = 390;
// в dev Vite не отдаёт index.html по адресу папки, на Cloudflare Pages наоборот «/index.html» уводит редиректом
const DEMO_URL = `${import.meta.env.BASE_URL}demo/sushisan/${import.meta.env.DEV ? "index.html" : ""}`;

export function initDemo() {
  const phone = document.querySelector('[data-demo]');
  if (!phone) return;
  const host = phone.querySelector('[data-demo-host]');
  const cover = phone.querySelector('[data-demo-cover]');
  const start = phone.querySelector('[data-demo-start]');
  const clock = phone.querySelector('[data-demo-clock]');
  const full = document.querySelector('[data-demo-full]');
  if (full) full.href = DEMO_URL;

  // часы в строке статуса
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

  start.addEventListener('click', () => {
    if (frame) return;
    cover.classList.add('is-loading');
    frame = document.createElement('iframe');
    frame.title = 'Демо Sushi San';
    frame.src = DEMO_URL;
    frame.addEventListener(
      'load',
      () => {
        // даём приложению отрисовать меню, потом снимаем обложку
        setTimeout(() => {
          cover.classList.remove('is-loading');
          cover.classList.add('is-gone');
          frame.focus({ preventScroll: true });
        }, 350);
      },
      { once: true },
    );
    host.append(frame);
    fit();
  });
}
