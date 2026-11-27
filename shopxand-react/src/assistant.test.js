import { render, fireEvent, waitFor, act, cleanup } from '@testing-library/react';
import App from './App';

const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}\u{2705}\u{274C}\u{2764}\u{26A1}\u{2728}\u{23F3}\u{1F1E6}-\u{1F1FF}]/u;
const PRODUCTS = [
  { _id: 'a1a1a1a1a1a1a1a1a1a1a1a1', name: 'Кроссовки мужские', cat: 'Обувь', price: 55, oldPrice: 100, img: '/b.png', reviews: 0, rating: 0 },
  { _id: 'b2b2b2b2b2b2b2b2b2b2b2b2', name: 'Часы RINNADY', cat: 'Электроника', price: 90, img: '/a.png', reviews: 0, rating: 0 },
];
let calls, mode;

function mockApi() {
  calls = [];
  global.fetch = jest.fn((url, opts = {}) => {
    const u = String(url); const method = (opts.method || 'GET').toUpperCase();
    calls.push({ url: u, method, body: opts.body, headers: opts.headers });
    const json = (data, status = 200) => Promise.resolve({ ok: status < 400, status, json: () => Promise.resolve(data) });
    if (u === '/api/products') return json({ products: PRODUCTS });
    if (u === '/api/assistant/status') return json({ enabled: mode !== 'disabled' });
    if (u === '/api/assistant' && method === 'POST') {
      if (mode === 'error') return json({ error: 'unavailable' }, 502);
      if (mode === 'busy') return json({ error: 'busy' }, 503);
      if (mode === 'limit') return json({ error: 'Слишком много' }, 429);
      return json({ reply: 'Рекомендую мужские кроссовки за 55 смн.', products: [{ id: PRODUCTS[0]._id, name: PRODUCTS[0].name, price: 55, oldPrice: 100, img: '/b.png', cat: 'Обувь', inStock: true }] });
    }
    return json({});
  });
}

beforeEach(() => {
  cleanup(); localStorage.clear(); sessionStorage.clear(); mode = 'ok';
  window.history.replaceState({}, '', '/');
  window.scrollTo = jest.fn();
  Element.prototype.scrollIntoView = jest.fn();
  window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }));
  window.IntersectionObserver = window.IntersectionObserver || class { observe() {} unobserve() {} disconnect() {} };
});

const ready = async (c) => { await waitFor(() => expect(c.querySelectorAll('.product-card').length).toBe(2)); };
const openAssistant = async (c) => { await waitFor(() => expect(c.querySelector('.asst-fab')).not.toBeNull()); fireEvent.click(c.querySelector('.asst-fab')); };

test('помощник скрыт, пока не включён на сервере', async () => {
  mode = 'disabled'; mockApi();
  const { container } = render(<App />);
  await ready(container);
  await act(async () => { await new Promise(r => setTimeout(r, 30)); });
  expect(container.querySelector('.asst-fab')).toBeNull();
});

test('помощник: вопрос → ответ с карточкой товара → карточка открывает товар', async () => {
  mockApi();
  const { container } = render(<App />);
  await ready(container);
  await openAssistant(container);
  expect(container.querySelector('.asst-panel')).not.toBeNull();
  expect(container.querySelector('.asst-msg--bot').textContent).toMatch(/Помогу найти товар/);
  expect(container.querySelectorAll('.asst-chips button').length).toBe(4);
  fireEvent.change(container.querySelector('.asst-form input'), { target: { value: 'нужны кроссовки' } });
  await act(async () => { fireEvent.submit(container.querySelector('.asst-form')); });
  await waitFor(() => expect(container.querySelector('.asst-card')).not.toBeNull());
  expect(container.querySelector('.asst-list').textContent).toMatch(/Рекомендую мужские кроссовки/);
  const post = calls.find(c => c.url === '/api/assistant' && c.method === 'POST');
  const body = JSON.parse(post.body);
  expect(body.messages).toEqual([{ role: 'user', content: 'нужны кроссовки' }]);
  expect(body.lang).toBe('ru');
  expect(container.querySelector('.asst-chips')).toBeNull();
  fireEvent.click(container.querySelector('.asst-card'));
  await waitFor(() => expect(container.querySelector('.quickview__modal')).not.toBeNull());
  expect(container.querySelector('.quickview__name').textContent).toBe('Кроссовки мужские');
});

test('подсказка отправляет вопрос, чат сохраняется и очищается', async () => {
  mockApi();
  const { container } = render(<App />);
  await ready(container);
  await openAssistant(container);
  await act(async () => { fireEvent.click(container.querySelectorAll('.asst-chips button')[1]); });
  await waitFor(() => expect(container.querySelectorAll('.asst-msg--bot').length).toBeGreaterThan(1));
  expect(JSON.parse(calls.find(c => c.url === '/api/assistant' && c.method === 'POST').body).messages[0].content).toBe('Сколько идёт доставка?');
  expect(JSON.parse(sessionStorage.getItem('sx_assistant')).length).toBe(2);
  fireEvent.click(container.querySelector('.asst-head__btn'));
  expect(container.querySelectorAll('.asst-msg--me').length).toBe(0);
  expect(container.querySelectorAll('.asst-chips button').length).toBe(4);
});

test('при ошибке показывается понятный текст, «Повторить» и WhatsApp', async () => {
  mode = 'error'; mockApi();
  const { container } = render(<App />);
  await ready(container);
  await openAssistant(container);
  fireEvent.change(container.querySelector('.asst-form input'), { target: { value: 'привет' } });
  await act(async () => { fireEvent.submit(container.querySelector('.asst-form')); });
  await waitFor(() => expect(container.querySelector('.asst-error')).not.toBeNull());
  expect(container.querySelector('.asst-error').textContent).toMatch(/недоступен/);
  expect(container.querySelector('.asst-error a').getAttribute('href')).toContain('wa.me/992300003230');
  mode = 'ok';
  await act(async () => { fireEvent.click(container.querySelector('.asst-error button')); });
  await waitFor(() => expect(container.querySelector('.asst-card')).not.toBeNull());
  expect(container.querySelector('.asst-error')).toBeNull();
  mode = 'busy';
  fireEvent.change(container.querySelector('.asst-form input'), { target: { value: 'ещё' } });
  await act(async () => { fireEvent.submit(container.querySelector('.asst-form')); });
  await waitFor(() => expect(container.querySelector('.asst-error')).not.toBeNull());
  expect(container.querySelector('.asst-error').textContent).toMatch(/занят/);
});

test('кнопка «Назад» закрывает помощника; нет смайликов; переводы en/tg', async () => {
  mockApi();
  const { container } = render(<App />);
  await ready(container);
  await openAssistant(container);
  expect(document.body.innerHTML.match(EMOJI)).toBeNull();
  await act(async () => { window.history.back(); await new Promise(r => setTimeout(r, 50)); });
  expect(container.querySelector('.asst-panel')).toBeNull();
  cleanup(); sessionStorage.clear(); localStorage.setItem('shopxand_lang', 'en'); mockApi();
  const r2 = render(<App />);
  await ready(r2.container);
  await openAssistant(r2.container);
  expect(r2.container.querySelector('.asst-head__text b').textContent).toBe('ShopXand assistant');
  expect(r2.container.querySelector('.asst-msg--bot').textContent).toMatch(/I am the ShopXand assistant/);
  cleanup(); sessionStorage.clear(); localStorage.setItem('shopxand_lang', 'tg'); mockApi();
  const r3 = render(<App />);
  await ready(r3.container);
  await openAssistant(r3.container);
  expect(r3.container.querySelector('.asst-head__text b').textContent).toBe('Ёрдамчии ShopXand');
  expect(document.body.innerHTML.match(EMOJI)).toBeNull();
});
