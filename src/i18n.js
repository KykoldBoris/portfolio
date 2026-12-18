// Переключатель языка UA / RU.
// Украинский текст лежит прямо в HTML (его видят поисковики и пользователи без JS).
// Русский перевод — в словаре ниже, по ключу из атрибута data-i18n.

const ru = {
  skip: 'Перейти к содержимому',
  logo: 'Николай',
  'nav.cases': 'Кейсы',
  'nav.services': 'Услуги',
  'nav.process': 'Как работаю',
  'nav.contact': 'Контакты',
  'header.cta': 'Написать',

  'float.product': 'Филадельфия',
  'float.order': 'Новый заказ #1042',
  'float.orderMeta': '3 позиции · 840 ₴ · на 18:30',
  'float.booking': 'Запись подтверждена',
  'float.bookingMeta': 'Маникюр · пт, 14:30',
  'float.stock': 'В наличии',
  'float.stockMeta': 'Болт, кл. 8.8, оцинк.',
  'float.cart': 'Корзина · 3',

  'hero.eyebrow': 'Разработка для бизнеса · по всей Украине',
  'hero.title': 'Сайты и Telegram-приложения для вашего бизнеса',
  'hero.lead': 'Заказы, запись и каталог прямо в телефоне клиента. Без лишних звонков.',
  'hero.cta': 'Обсудить проект',
  'hero.cases': 'Смотреть работы',
  'hero.scroll': 'листайте',

  'stats.projects': 'запущенных проекта — работают каждый день в реальных бизнесах',
  'stats.weeksNum': '1–2 нед.',
  'stats.weeks': 'от первого звонка до запуска',
  'stats.hosting': 'в месяц за хостинг — бесплатный тариф Cloudflare',
  'stats.always': 'принимает заказы, даже когда вы спите',

  'sushi.eyebrow': 'Кейс · Telegram Mini App · доставка суши',
  'sushi.lead': 'Доставка суши в Александрии. Вместо звонков и переписок в Instagram — приложение прямо в Telegram, где клиент сам собирает заказ.',
  'sushi.s1.title': 'Меню и выбор блюд',
  'sushi.s1.text': 'Фото, вес, состав и цена каждой позиции. Категории, поиск, избранное — как в больших сервисах доставки.',
  'sushi.s2.title': 'Допы и соусы',
  'sushi.s2.text': 'Соусы, имбирь и палочки добавляются в один тап. Ничего не нужно уточнять по телефону.',
  'sushi.s3.title': 'Корзина и оформление',
  'sushi.s3.text': 'Адрес на карте, время доставки, способ оплаты. Заказ сразу летит администраторам в Telegram.',
  'sushi.s4.title': 'Стиль приложения',
  'sushi.s4.text': 'Фирменные цвета, свои иконки и сезонное оформление. Приложение выглядит как продолжение бренда.',
  'sushi.alt': 'Меню приложения Sushi San',
  'facts.task': 'Задача',
  'facts.done': 'Что сделали',
  'facts.result': 'Результат',
  'sushi.task': 'Принимать заказы без звонков и переписок, чтобы ничего не терялось в мессенджерах.',
  'sushi.done': 'Telegram Mini App с меню, корзиной и оформлением, админка для владельца, бот для уведомлений.',
  'sushi.result': 'Заказы приходят прямо в Telegram, меню владелец обновляет сам за минуту.',
  'sushi.open': 'Открыть бота в Telegram',

  'try.eyebrow': 'Живое демо',
  'try.title': 'Попробуйте сами',
  'try.text': 'Это живая копия приложения. Листайте меню, добавляйте блюда в корзину, оформляйте заказ.',
  'try.note': 'Демо-версия: заказы из неё никуда не уходят.',
  'try.start': 'Запустить демо',
  'try.full': 'Открыть на весь экран',

  'booking.eyebrow': 'Демо · онлайн-запись · салоны и барбершопы',
  'booking.title': 'Онлайн-запись',
  'booking.lead': 'Клиент сам выбирает услугу, мастера и свободное время — без звонков и переписок в Direct. Вы получаете запись в Telegram, клиент — напоминание.',
  'booking.p1': 'Услуги с ценами и длительностью, несколько за раз',
  'booking.p2': 'Запись к конкретному мастеру или к любому свободному',
  'booking.p3': 'Напоминания в Telegram за сутки и за 2 часа',
  'booking.p4': 'Перенос и отмена в один тап',
  'booking.p5': 'Расписание всех мастеров и касса за день — для владельца',
  'booking.note': 'Демо на вымышленных заведениях: записи из него никуда не уходят.',
  'booking.barber': 'Барбершоп',
  'booking.salon': 'Салон красоты',
  'booking.start': 'Попробовать записаться',

  'anker.eyebrow': 'Кейс · каталог + Telegram · магазин крепежа',
  'anker.title': 'Анкер',
  'anker.lead': 'Каталог метизов и инструмента для магазина. Владелец загружает таблицу из складской программы — цены и остатки обновляются сами.',
  'anker.p1': 'Импорт Excel без ручного ввода товаров',
  'anker.p2': 'Товары сами раскладываются по категориям',
  'anker.p3': 'Поиск по размеру: «болт M8×40»',
  'anker.p4': 'Сайт и бот в Telegram с одним каталогом',
  'anker.site': 'Открыть сайт',
  'anker.bot': 'Бот в Telegram',
  'anker.altLaptop': 'Сайт магазина Анкер на ноутбуке',
  'anker.altPhone': 'Каталог Анкер на телефоне',

  'services.eyebrow': 'Услуги',
  'services.title': 'Что я могу сделать для вас',
  'services.lead': 'Не про технологии, а про то, что изменится в вашем бизнесе.',
  'svc1.title': 'Приложение для заказов',
  'svc1.for': 'Доставка еды, кафе, пекарни, цветы',
  'svc1.text': 'Меню, корзина и заказ прямо в Telegram. Заявки сразу приходят вам.',
  'svc1.example': 'Как в Sushi San →',
  'svc2.title': 'Онлайн-запись',
  'svc2.for': 'Салоны красоты, барберы, массаж, автосервисы, репетиторы',
  'svc2.text': 'Клиент сам выбирает услугу, мастера и время. Меньше звонков и переписок.',
  'svc2.example': 'Попробовать демо →',
  'svc3.title': 'Каталог товаров',
  'svc3.for': 'Магазины, стройматериалы, крепёж',
  'svc3.text': 'Товары с фото и ценами. Вы обновляете таблицу — каталог обновляется сам.',
  'svc3.example': 'Как в Анкере →',
  'svc4.title': 'Сайт-визитка или портфолио',
  'svc4.for': 'Мастера, фотографы, тренеры, частные специалисты',
  'svc4.text': 'Красивая страница с работами, отзывами и кнопкой связи.',
  'svc4.example': 'Как этот сайт',
  'price1': 'от 5 000 ₴',
  'market1': 'у студий — от 15 000 ₴',
  'price2': 'от 2 500 ₴',
  'market2': 'у студий — от 5 000 ₴',
  'price3': 'от 5 000 ₴',
  'market3': 'у студий — от 15 000 ₴',
  'price4': 'от 5 000 ₴',
  'market4': 'у студий — от 7 000 ₴',
  'deal.num': '<small>до</small>×3',
  'deal.numcap': 'дешевле студий',
  'deal.title': 'Почему так дёшево?',
  'deal.text': 'У студий такие проекты стоят от 5 000 ₴ за простого бота до 15 000 ₴ и больше за приложение. Я работаю сам, без менеджеров, офиса и накруток, поэтому мои цены — от 2 500 ₴. Хостинг — 0 ₴ в месяц.',
  'deal.note': 'Цены студий — из открытых прайсов украинских веб-студий, декабрь 2026.',
  'deal.cta': 'Узнать цену моего проекта',

  'process.eyebrow': 'Процесс',
  'process.title': 'Как проходит работа',
  'process.lead': 'От первого звонка до запуска — 1–2 недели.',
  'p1.title': 'Созвон и задача',
  'p1.text': 'Разбираемся, что мешает: звонки, переписки, хаос с заказами. Бесплатно и ни к чему не обязывает.',
  'p2.title': 'Дизайн',
  'p2.text': 'Показываю, как будет выглядеть приложение, ещё до разработки. Все правки — на этом этапе.',
  'p3.title': 'Разработка',
  'p3.text': 'Собираю приложение, наполняю меню или каталог, тестируем на ваших телефонах.',
  'p4.title': 'Запуск и поддержка',
  'p4.text': 'Подключаю бота, показываю, как пользоваться админкой, и помогаю после запуска.',

  'contact.eyebrow': 'Контакты',
  'contact.title': 'Расскажите о своём бизнесе — предложу решение бесплатно',
  'contact.cta': 'Написать в Telegram',
  'footer.top': 'Наверх ↑',
};

const meta = {
  uk: {
    title: 'Микола — сайти та Telegram-застосунки для бізнесу',
    tg: 'Привіт! Хочу обговорити проєкт.',
  },
  ru: {
    title: 'Николай — сайты и Telegram-приложения для бизнеса',
    tg: 'Привет! Хочу обсудить проект.',
  },
};

const STORAGE_KEY = 'lang';
const listeners = new Set();
const beforeListeners = new Set();
let current = 'uk';
let original = null; // украинские тексты из HTML, собираются при первом запуске

function collectOriginal() {
  original = { text: new Map(), alt: new Map() };
  document.querySelectorAll('[data-i18n]').forEach((el) => original.text.set(el, el.innerHTML));
  document.querySelectorAll('[data-i18n-alt]').forEach((el) => original.alt.set(el, el.getAttribute('alt')));
}

export function getLang() {
  return current;
}

export function onLangChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// Вызывается до замены текста — чтобы анимации успели «разобрать» разбитые на слова заголовки
export function onBeforeLangChange(fn) {
  beforeListeners.add(fn);
  return () => beforeListeners.delete(fn);
}

export function setLang(lang) {
  if (!original) collectOriginal();
  const next = lang === 'ru' ? 'ru' : 'uk';
  const changed = next !== current;
  if (changed) beforeListeners.forEach((fn) => fn(next));
  current = next;

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const value = current === 'ru' ? ru[el.dataset.i18n] : original.text.get(el);
    if (value != null && el.innerHTML !== value) el.innerHTML = value;
  });
  document.querySelectorAll('[data-i18n-alt]').forEach((el) => {
    const value = current === 'ru' ? ru[el.dataset.i18nAlt] : original.alt.get(el);
    if (value != null) el.setAttribute('alt', value);
  });

  // Ссылки на Telegram с готовым первым сообщением
  const text = encodeURIComponent(meta[current].tg);
  document.querySelectorAll('[data-tg]').forEach((a) => {
    a.href = `https://t.me/Velichayschui?text=${text}`;
  });

  document.documentElement.lang = current;
  document.title = meta[current].title;
  document.querySelectorAll('[data-lang]').forEach((b) => {
    const active = b.dataset.lang === current;
    b.classList.toggle('is-active', active);
    b.setAttribute('aria-pressed', String(active));
  });

  try { localStorage.setItem(STORAGE_KEY, current); } catch {}
  if (changed) listeners.forEach((fn) => fn(current));
}

export function initI18n() {
  collectOriginal();
  const fromUrl = new URLSearchParams(location.search).get('lang');
  let saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch {}
  setLang(fromUrl || saved || 'uk');

  document.querySelectorAll('[data-lang]').forEach((b) =>
    b.addEventListener('click', () => setLang(b.dataset.lang)),
  );
}
