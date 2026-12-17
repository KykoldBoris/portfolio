// Демо-API Sushi San для портфолио.
// Подменяет fetch к /api/* и отвечает из снимка данных (меню, отзывы) + состояния в sessionStorage.
// На сервер не уходит НИ ОДИН запрос: заказы «оформляются» только в этой вкладке браузера,
// а их статус сам идёт по шагам, чтобы показать живой трекинг заказа.
//
// Подключается в сборке демо: scripts/build-demo.mjs копирует этот файл в src/web/demo/.

import menuSnap from './data/menu.json';
import availSnap from './data/availability.json';
import reviewsSnap from './data/reviews.json';
import { addDays, dayLabel, kyivNow } from '../../shared/logic';

type Json = Record<string, any>;

/* ------------------------------------------------------------------ */
/* Состояние демо (живёт только в этой вкладке)                         */
/* ------------------------------------------------------------------ */
const store = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = sessionStorage.getItem('demo:' + key);
      return raw ? (JSON.parse(raw) as T) : fallback;
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown) {
    try {
      sessionStorage.setItem('demo:' + key, JSON.stringify(value));
    } catch {
      /* приватный режим — живём без сохранения */
    }
  },
};

const menu = menuSnap as Json;
const products: Json[] = menu.products;
const settings: Json = menu.settings;

/* ------------------------------------------------------------------ */
/* Ответы                                                               */
/* ------------------------------------------------------------------ */
const ok = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });
const fail = (error: string, status = 400) => ok({ error }, status);
const DEMO_ONLY = 'Це демо-версія — у справжньому застосунку це працює через Telegram 🙂';

/** «Зараз» по Києву; поза робочими годинами вдаємо, що зараз 13:05 — демо завжди «відкрите». */
function demoNow() {
  const now = kyivNow();
  const [oh, om] = String(settings.open_time ?? '10:00').split(':').map(Number);
  const [ch, cm] = String(settings.close_time ?? '21:00').split(':').map(Number);
  const open = oh * 60 + om;
  const close = ch * 60 + cm;
  if (now.minutes < open || now.minutes > close - 90) now.minutes = 13 * 60 + 5;
  return now;
}

function availability() {
  const now = demoNow();
  const rules = { ...availSnap.rules, closed_today: false, closed_dates: [] };
  const days = Array.from({ length: Math.max(1, rules.days_ahead ?? 7) }, (_, i) => {
    const date = addDays(now.date, i);
    return { date, label: dayLabel(date, now.date) };
  });
  return { rules, data: { jobs: [], blocks: [] }, now, days };
}

/* ---------- заказы ---------- */
const STEPS: [number, string][] = [
  [0, 'new'],
  [7, 'accepted'],
  [16, 'delivering'],
  [26, 'done'],
];

function withStatus(o: Json) {
  const sec = (Date.now() - o._createdMs) / 1000;
  const status = [...STEPS].reverse().find(([t]) => sec >= t)![1];
  const iso = (s: number) => new Date(o._createdMs + s * 1000).toISOString();
  return {
    ...o,
    status,
    accepted_at: sec >= 7 ? iso(7) : null,
    done_at: sec >= 26 ? iso(26) : null,
    reviewed: !!o._reviewed,
  };
}

const orders = () => store.get<Json[]>('orders', []).map(withStatus);

function createOrder(body: Json) {
  const all = store.get<Json[]>('orders', []);
  const items = (body.items ?? []).map((line: Json) => {
    const p = products.find((x) => x.id === line.productId) ?? { name: 'Страва', price: 0, variants: [] };
    const v = (p.variants ?? []).find((x: Json) => x.id === line.variantId);
    const x2 = line.x2 ? Number(settings.double_salmon_price ?? 0) : 0;
    return {
      name: v ? `${p.name} (${v.name})` : p.name,
      price: (v ? v.price : p.price) + x2,
      qty: line.qty,
      product_id: p.id ?? null,
      variant_id: v?.id ?? null,
      mild: line.mild ? 1 : 0,
      x2: line.x2 ? 1 : 0,
    };
  });
  const itemsTotal = items.reduce((s: number, i: Json) => s + i.price * i.qty, 0);
  const pickup = body.type === 'pickup';
  const delivery = !pickup && itemsTotal < Number(settings.free_delivery_from ?? 0) ? Number(settings.delivery_price ?? 0) : 0;
  const discount = pickup ? Math.round((itemsTotal * Number(settings.pickup_discount_percent ?? 0)) / 100) : 0;
  const prepaid = ['transfer', 'fop', 'online'].includes(body.payment);
  const id = 9000 + all.length + 1;
  const order = {
    id,
    number: `Д-${id - 8000}`,
    asap: body.asap ? 1 : 0,
    wasabi: body.wasabi ?? null,
    ginger: body.ginger ?? null,
    user_tg_id: 0,
    type: body.type,
    address: pickup ? null : body.address ?? null,
    slot_start: body.slotStart,
    persons: body.persons ?? 1,
    training_sticks: body.trainingSticks ?? 0,
    allergies: body.allergies ?? '',
    comment: body.comment ?? '',
    customer_name: body.name ?? '',
    customer_phone: body.phone ?? '',
    payment: body.payment,
    change_from: body.changeFrom ?? null,
    receipt_key: null,
    items_total: itemsTotal,
    delivery_price: delivery,
    discount,
    promo_code: null,
    promo_discount: 0,
    registered_at: null,
    manual_discount: 0,
    manual_discount_pct: null,
    printed_at: null,
    source: 'app',
    total: itemsTotal + delivery - discount,
    proposed_time: null,
    // в демо предоплата сразу «прошла» — никаких реквизитов и переводов
    payment_status: prepaid ? 'paid' : 'none',
    pay_rejected: 0,
    prep_estimate: 25,
    created_at: new Date().toISOString(),
    items,
    _createdMs: Date.now(),
  };
  store.set('orders', [order, ...all]);

  // адрес «зберегти» — в профиль
  if (!pickup && body.address?.save && body.address.text) {
    const list = store.get<Json[]>('addresses', []);
    if (!list.some((a) => a.text === body.address.text))
      store.set('addresses', [
        { id: list.length + 1, label: body.address.label ?? 'Дім', text: body.address.text, entrance: body.address.entrance ?? '', lat: body.address.lat ?? null, lng: body.address.lng ?? null },
        ...list,
      ]);
  }
  if (body.name) store.set('name', body.name);
  return withStatus(order);
}

function profile() {
  const list = orders();
  return {
    user: {
      tg_id: 0,
      first_name: store.get('name', 'Гість'),
      phone: null,
      phone_verified: 0,
      preferences: '{}',
      created_at: new Date().toISOString(),
    },
    addresses: store.get<Json[]>('addresses', []),
    orders: list,
    stats: { count: list.length, sum: list.reduce((s, o) => s + o.total, 0) },
    isAdmin: false,
  };
}

/* ------------------------------------------------------------------ */
/* Маршруты                                                             */
/* ------------------------------------------------------------------ */
async function handle(path: string, method: string, body: Json | null): Promise<Response> {
  const m = (re: RegExp) => path.match(re);

  if (path === '/api/menu') return ok(menu);
  if (path === '/api/availability') return ok(availability());
  if (path === '/api/reviews/public') return ok(reviewsSnap);
  if (path === '/api/promo/mine') return ok([]);
  if (path === '/api/promo/check') return fail('Такого промокоду немає. У демо промокоди не діють 🙂', 404);

  if (path === '/api/status') {
    const list = orders();
    const active = list.find((o) => o.status !== 'done' && o.status !== 'cancelled') ?? null;
    return ok({ active, last: list[0] ?? null, isAdmin: false });
  }

  if (path === '/api/me') {
    if (method !== 'GET' && body?.first_name) store.set('name', body.first_name);
    return ok(profile());
  }
  const addr = m(/^\/api\/addresses\/(\d+)$/);
  if (addr) {
    store.set('addresses', store.get<Json[]>('addresses', []).filter((a) => a.id !== Number(addr[1])));
    return ok({ ok: true });
  }

  if (path === '/api/favorites') {
    const ids = store.get<number[]>('favs', []);
    if (method === 'GET') return ok(ids);
    const next = body?.on ? [body.productId, ...ids.filter((x) => x !== body.productId)] : ids.filter((x) => x !== body?.productId);
    store.set('favs', next);
    return ok({ ok: true });
  }

  if (path === '/api/orders' && method === 'POST') {
    if (!body?.items?.length) return fail('Кошик порожній');
    return ok(createOrder(body));
  }
  const ord = m(/^\/api\/orders\/(\d+)(?:\/(\w+))?$/);
  if (ord) {
    const o = orders().find((x) => x.id === Number(ord[1]));
    if (!o) return fail('Замовлення не знайдено', 404);
    if (!ord[2]) return ok(o);
    return ord[2] === 'paid' ? ok(o) : fail(DEMO_ONLY);
  }

  const rev = m(/^\/api\/reviews\/order\/(\d+)$/);
  if (rev) return ok({ review: null });
  if (path === '/api/reviews' && method === 'POST') {
    const all = store.get<Json[]>('orders', []);
    store.set('orders', all.map((o) => (o.id === body?.orderId ? { ...o, _reviewed: true } : o)));
    return ok({ ok: true });
  }

  return fail(DEMO_ONLY, 404);
}

/* ------------------------------------------------------------------ */
/* Подмена fetch                                                        */
/* ------------------------------------------------------------------ */
const realFetch = window.fetch.bind(window);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
  const url = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url, location.href);
  const i = url.pathname.indexOf('/api/');
  if (i === -1) return realFetch(input, init); // фото, шрифты, карта — как обычно
  const path = url.pathname.slice(i);
  const method = (init?.method ?? 'GET').toUpperCase();
  let body: Json | null = null;
  if (typeof init?.body === 'string') {
    try {
      body = JSON.parse(init.body);
    } catch {
      body = null;
    }
  }
  await wait(method === 'GET' ? 120 : 450); // чуть-чуть «сети», чтобы интерфейс вёл себя как настоящий
  return handle(path, method, body);
};
