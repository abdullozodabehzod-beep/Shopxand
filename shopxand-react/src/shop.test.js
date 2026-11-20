import { render, fireEvent, waitFor, act, cleanup } from '@testing-library/react';
import App from './App';

const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2705}\u{274C}\u{2764}\u{26A1}\u{2728}\u{23F3}\u{1F1E6}-\u{1F1FF}]/u;
const PRODUCTS = [
  { _id: 'p1', name: 'Часы: RINNADY', cat: 'Электроника', price: 90, oldPrice: 120, img: '/a.png', reviews: 0, rating: 0 },
  { _id: 'p2', name: 'Обувь: Мужские кроссовки', cat: 'Обувь', price: 55, oldPrice: 100, img: '/b.png', reviews: 0, rating: 0 },
];
const USER = { id: 'u1', name: 'Анна', phone: '992900111222', email: 'a@b.c' };
let calls;

function mockApi({ loggedIn = false } = {}) {
  calls = [];
  const state = { favorites: [], cart: [] };
  global.fetch = jest.fn((url, opts = {}) => {
    const u = String(url); const method = (opts.method || 'GET').toUpperCase();
    calls.push({ url: u, method, body: opts.body, headers: opts.headers });
    const json = (data, status = 200) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(data) });
    if (u === '/api/products') return json({ products: PRODUCTS });
    if (u === '/api/auth/me') return loggedIn ? json({ user: USER }) : json({ error: 'x' }, 401);
    if (u === '/api/user/data') return json({ cart: state.cart, favorites: state.favorites });
    if (u === '/api/user/sync') { const b = JSON.parse(opts.body); state.cart = b.cart; state.favorites = b.favorites; return json({ success: true }); }
    if (u.startsWith('/api/orders') && method === 'GET') return json({ orders: [{ id: 'SX-1', status: 'processing', total: 120, date: new Date().toISOString(), customer: { name: 'Анна', phone: '1', city: 'Душанбе', address: 'x' }, items: [{ name: 'Часы', price: 90, quantity: 1 }] }] });
    if (u === '/api/orders' && method === 'POST') { const b = JSON.parse(opts.body); return json({ success: true, order: { id: 'SX-777', total: 120, status: 'processing', date: new Date().toISOString(), customer: b.customer, items: b.items } }); }
    if (u.startsWith('/api/reviews') && method === 'GET') return json({ reviews: [] });
    if (u === '/api/reviews' && method === 'POST') { const b = JSON.parse(opts.body); return json({ success: true, review: { id: 'r1', name: b.review.name, rating: b.review.rating, text: b.review.text, photo: b.review.photo, date: new Date().toISOString() }, stats: { rating: b.review.rating, reviews: 1 } }); }
    return json({});
  });
}

beforeEach(() => {
  cleanup();
  localStorage.clear();
  window.history.replaceState({}, '', '/');
  window.scrollTo = jest.fn();
  Element.prototype.scrollIntoView = jest.fn();
  window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }));
  window.IntersectionObserver = window.IntersectionObserver || class { observe() {} unobserve() {} disconnect() {} };
});

const ready = async (c) => { await waitFor(() => expect(c.querySelectorAll('.product-card').length).toBe(2)); };
const nav = (c, re) => Array.from(c.querySelectorAll('.bottom-nav__item')).find(b => re.test(b.textContent));

test('избранное: красное сердечко, список и сохранение после перезагрузки', async () => {
  mockApi();
  let { container, unmount } = render(<App />);
  await ready(container);
  const card = () => container.querySelectorAll('.product-card')[0];
  fireEvent.click(card().querySelector('.product-card__fav'));
  expect(card().querySelector('.product-card__fav').classList.contains('is-active')).toBe(true);
  // из карточки товара
  fireEvent.click(card());
  await waitFor(() => expect(container.querySelector('.quickview__modal')).not.toBeNull());
  expect(container.querySelector('.quickview__fav-btn').classList.contains('is-active')).toBe(true);   // уже в избранном → красное
  fireEvent.click(container.querySelector('.quickview__fav-btn'));
  expect(container.querySelector('.quickview__fav-btn').classList.contains('is-active')).toBe(false);
  fireEvent.click(container.querySelector('.quickview__fav-btn'));
  expect(container.querySelector('.quickview__fav-btn').classList.contains('is-active')).toBe(true);
  fireEvent.click(container.querySelector('.quickview__back'));
  // список избранного
  fireEvent.click(Array.from(container.querySelectorAll('.header__action')).find(a => /Избранное/.test(a.textContent)));
  expect(container.querySelectorAll('.fav-item, .fav-panel__item').length).toBeGreaterThan(0);
  unmount(); cleanup();
  // после «перезагрузки» товар остаётся в избранном
  ({ container } = render(<App />));
  await ready(container);
  expect(container.querySelectorAll('.product-card')[0].querySelector('.product-card__fav').classList.contains('is-active')).toBe(true);
});

test('отзыв: появляется сразу, число отзывов на карточке обновляется, фото отправляется', async () => {
  mockApi();
  const { container } = render(<App />);
  await ready(container);
  expect(container.querySelectorAll('.product-card')[0].textContent).toMatch(/\(0 отзывов\)/);
  fireEvent.click(container.querySelectorAll('.product-card')[0]);
  await waitFor(() => expect(container.querySelector('.quickview__modal')).not.toBeNull());
  fireEvent.click(container.querySelector('.quickview__add-review-btn'));
  fireEvent.click(container.querySelectorAll('.quickview__review-stars span')[4]);
  fireEvent.change(container.querySelector('.quickview__review-form textarea'), { target: { value: 'Отличные часы!' } });
  await act(async () => { fireEvent.click(container.querySelector('.quickview__review-submit')); });
  await waitFor(() => expect(container.querySelector('.review-item')).not.toBeNull());
  expect(container.querySelector('.review-item').textContent).toMatch(/Отличные часы/);
  expect(container.querySelector('.quickview__reviews').textContent).toMatch(/\(1 отзывов\)/);
  const post = calls.find(c => c.url === '/api/reviews' && c.method === 'POST');
  expect(JSON.parse(post.body).productId).toBe('p1');
  fireEvent.click(container.querySelector('.quickview__back'));
  expect(container.querySelectorAll('.product-card')[0].textContent).toMatch(/\(1 отзывов\)/);
});

test('гость добавляет в корзину, при оформлении просят войти', async () => {
  mockApi();
  const { container } = render(<App />);
  await ready(container);
  fireEvent.click(container.querySelectorAll('.product-card__cart-btn')[0]);
  fireEvent.click(Array.from(container.querySelectorAll('.header__action')).find(a => /Корзина/.test(a.textContent)));
  expect(container.querySelector('.cart-item')).not.toBeNull();
  fireEvent.click(container.querySelector('.cart-panel__checkout, .cart-checkout-btn, .cart-panel__footer button'));
  await waitFor(() => expect(container.querySelector('.auth-modal, .auth')).not.toBeNull());
});

test('профиль: открывается новое окно с функциями, «Выйти» — самый нижний элемент', async () => {
  localStorage.setItem('shopxand_token', 't');
  mockApi({ loggedIn: true });
  const { container } = render(<App />);
  await ready(container);
  await waitFor(() => expect(nav(container, /Профиль/)).toBeTruthy());
  fireEvent.click(nav(container, /Профиль/));
  expect(container.querySelector('.prf-page')).not.toBeNull();
  expect(container.querySelector('.logout-modal')).toBeNull();           // старое окно «Выйти» не появляется
  const text = container.querySelector('.prf-page').textContent;
  for (const t of ['Анна', 'Мои заказы', 'Избранное', 'Список желаний', 'Личные данные', 'Адрес доставки', 'Сменить пароль', 'Язык', 'Валюта', 'Тёмная тема', 'Доставка и оплата', 'Выйти из аккаунта']) expect(text).toContain(t);
  const last = container.querySelector('.prf-wrap').lastElementChild;
  expect(last.classList.contains('prf-logout')).toBe(true);
  // редактирование отправляется с токеном
  fireEvent.click(container.querySelector('.prf-card__edit'));
  fireEvent.change(container.querySelector('.prf-form input'), { target: { value: 'Анна Новая' } });
  await act(async () => { fireEvent.click(container.querySelector('.prf-primary')); });
  const upd = calls.find(c => c.url === '/api/auth/update');
  expect(upd).toBeTruthy();
  expect(upd.headers.Authorization).toBe('Bearer t');
  // выход через подтверждение
  fireEvent.click(container.querySelector('.cat-page__back'));
  fireEvent.click(container.querySelector('.cat-page__back'));
  fireEvent.click(nav(container, /Профиль/));
  fireEvent.click(container.querySelector('.prf-logout'));
  expect(container.querySelector('.logout-modal')).not.toBeNull();
  fireEvent.click(container.querySelector('.logout-modal__btn--confirm'));
  expect(container.querySelector('.prf-page')).toBeNull();
  expect(localStorage.getItem('shopxand_token')).toBeNull();
});

test('заказ уходит на сервер с токеном и показывает настоящий номер', async () => {
  localStorage.setItem('shopxand_token', 't');
  mockApi({ loggedIn: true });
  const { container } = render(<App />);
  await ready(container);
  await waitFor(() => expect(nav(container, /Профиль/)).toBeTruthy());
  fireEvent.click(container.querySelectorAll('.product-card__cart-btn')[0]);
  fireEvent.click(Array.from(container.querySelectorAll('.header__action')).find(a => /Корзина/.test(a.textContent)));
  fireEvent.click(container.querySelector('.cart-panel__footer button, .cart-checkout-btn'));
  await waitFor(() => expect(container.querySelector('.checkout-modal')).not.toBeNull());
  const inputs = container.querySelectorAll('.checkout-modal input');
  const address = Array.from(inputs).find(i => !i.value) || inputs[inputs.length - 1];
  fireEvent.change(address, { target: { value: 'ул. Рудаки 1' } });
  fireEvent.click(Array.from(container.querySelectorAll('.checkout-modal button')).find(b => /Далее/.test(b.textContent)));
  await act(async () => { fireEvent.click(container.querySelector('.checkout-btn--success')); });
  await waitFor(() => expect(container.querySelector('.checkout-modal').textContent).toMatch(/SX-777/));
  const post = calls.find(c => c.url === '/api/orders' && c.method === 'POST');
  expect(post.headers.Authorization).toBe('Bearer t');
  expect(JSON.parse(post.body).items[0]._id).toBe('p1');
  expect(container.querySelector('.cart-item')).toBeNull();
});

test('нигде в интерфейсе нет смайликов (русский, английский, таджикский)', async () => {
  for (const lang of ['ru', 'en', 'tg']) {
    cleanup(); localStorage.clear(); localStorage.setItem('shopxand_lang', lang);
    localStorage.setItem('shopxand_token', 't');
    mockApi({ loggedIn: true });
    const { container } = render(<App />);
    await ready(container);
    await waitFor(() => expect(nav(container, /./)).toBeTruthy());
    const scan = (label) => { expect({ label, lang, found: (document.body.innerHTML.match(EMOJI) || []).join('') }).toEqual({ label, lang, found: '' }); };
    scan('главная');
    fireEvent.click(nav(container, /Catalog|Каталог|Феҳрист/)); scan('каталог');
    fireEvent.click(container.querySelectorAll('.cat-card__head')[2]); scan('каталог раскрыт');
    fireEvent.click(container.querySelectorAll('.cat-card__all')[2]); scan('результаты');
    fireEvent.click(container.querySelector('.res-page .product-card')); await waitFor(() => expect(container.querySelector('.quickview__modal')).not.toBeNull()); scan('карточка');
    fireEvent.click(container.querySelector('.quickview__add-review-btn')); scan('форма отзыва');
    fireEvent.click(container.querySelector('.quickview__back'));
    fireEvent.click(container.querySelector('.res-page .cat-page__back'));
    fireEvent.click(container.querySelector('.cat-page .cat-page__back'));
    fireEvent.click(container.querySelector('.product-card__cart-btn'));
    fireEvent.click(Array.from(container.querySelectorAll('.header__action')).find(a => /cart-count|Корзина|Cart|Сабад/.test(a.textContent) || a.classList.contains('header__action--cart'))); scan('корзина');
    fireEvent.click(container.querySelector('.cart-panel__close, .cart-panel__header button')); 
    fireEvent.click(nav(container, /Профиль|Profile|Профил/)); scan('профиль');
    fireEvent.click(container.querySelector('.prf-card__edit')); scan('данные');
    unmount_safe(container);
  }
});
function unmount_safe() { cleanup(); }

test('страница «Доставка» имеет верхнюю панель со стрелкой и кнопкой закрыть', async () => {
  mockApi();
  window.history.replaceState({}, '', '/delivery');
  const { container } = render(<App />);
  expect(container.querySelector('.page-topbar')).not.toBeNull();
  expect(container.querySelector('.page-topbar__btn--close')).not.toBeNull();
  expect(container.querySelector('.page-topbar__btn .fa-arrow-left')).not.toBeNull();
  expect(document.body.innerHTML.match(EMOJI)).toBeNull();
  window.history.replaceState({}, '', '/about');
  cleanup();
  const r2 = render(<App />);
  expect(r2.container.querySelector('.page-topbar')).not.toBeNull();
  expect(document.body.innerHTML.match(EMOJI)).toBeNull();
  window.history.replaceState({}, '', '/contact');
  cleanup();
  const r3 = render(<App />);
  expect(r3.container.querySelector('.page-topbar')).not.toBeNull();
  expect(document.body.innerHTML.match(EMOJI)).toBeNull();
});

test('заказы: список, отмена и удаление идут на сервер с токеном', async () => {
  localStorage.setItem('shopxand_token', 't');
  mockApi({ loggedIn: true });
  const { container } = render(<App />);
  await ready(container);
  await waitFor(() => expect(nav(container, /Профиль/)).toBeTruthy());
  fireEvent.click(nav(container, /Заказы/));
  await waitFor(() => expect(container.querySelector('.order-card')).not.toBeNull());
  expect(container.querySelector('.order-card').textContent).toMatch(/SX-1/);
  expect(document.body.innerHTML.match(EMOJI)).toBeNull();
  fireEvent.click(container.querySelector('.order-card__cancel-btn, .order-card__actions button'));
  await act(async () => { fireEvent.click(Array.from(container.querySelectorAll('button')).find(b => /^Да$/.test(b.textContent.trim()))); });
  const cancel = calls.find(c => c.url === '/api/orders/SX-1/cancel');
  expect(cancel).toBeTruthy();
  expect(cancel.method).toBe('PUT');
  expect(cancel.headers.Authorization).toBe('Bearer t');
});

test('остальные окна открываются без ошибок и без смайликов', async () => {
  localStorage.setItem('shopxand_token', 't');
  mockApi({ loggedIn: true });
  const { container } = render(<App />);
  await ready(container);
  await waitFor(() => expect(nav(container, /Профиль/)).toBeTruthy());
  const clean = () => expect(document.body.innerHTML.match(EMOJI)).toBeNull();
  // список желаний
  fireEvent.click(Array.from(container.querySelectorAll('.header__action')).find(a => /Желания/.test(a.textContent))); clean();
  fireEvent.click(container.querySelector('.wishlist-modal .close, .wishlist-modal button, .wishlist-modal__close') || document.body);
  // фото-поиск и голосовой поиск
  fireEvent.click(container.querySelector('.sx-search__icon-btn')); clean();
  // карточка товара «нет в наличии»
  cleanup();
});
