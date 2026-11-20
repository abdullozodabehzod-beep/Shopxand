import { render, fireEvent, waitFor, act } from '@testing-library/react';
import App from './App';

const PRODUCTS = [
  { _id: '1', name: 'Часы: RINNADY', cat: 'Электроника', price: 90, oldPrice: 120, img: '/a.png', reviews: 1, rating: 4 },
  { _id: '2', name: 'Обувь: Мужские кроссовки спортивные', cat: 'Обувь', price: 55, oldPrice: 100, img: '/b.png', reviews: 0, rating: 4.1 },
];

beforeEach(() => {
  localStorage.clear();
  global.fetch = jest.fn((url) => Promise.resolve({ ok: true, json: () => Promise.resolve(String(url).includes('/products') ? { products: PRODUCTS } : {}) }));
  window.scrollTo = jest.fn();
  Element.prototype.scrollIntoView = jest.fn();
  window.matchMedia = window.matchMedia || ((q) => ({ matches: false, media: q, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }));
  window.IntersectionObserver = window.IntersectionObserver || class { observe() {} unobserve() {} disconnect() {} };
});

const ready = async (container) => { await waitFor(() => expect(container.querySelectorAll('.product-card').length).toBe(2)); };
const openCatalog = (container) => fireEvent.click(Array.from(container.querySelectorAll('.bottom-nav__item')).find(b => /Каталог/.test(b.textContent)));

test('главная: только популярные товары, внизу «Каталог» вместо «Желания»', async () => {
  const { container } = render(<App />);
  await ready(container);
  expect(container.querySelector('.mk-block')).toBeNull();
  expect(container.querySelector('.products').textContent).not.toMatch(/Женская одежда|Мужская одежда/);
  expect(container.querySelector('.hero').textContent).not.toMatch(/Женская одежда/);
  expect(container.querySelector('.products__title').textContent).toBe('Популярные товары');
  const nav = container.querySelector('.bottom-nav').textContent;
  expect(nav).toMatch(/Каталог/);
  expect(nav).not.toMatch(/Желания/);
});

test('каталог: окно на весь экран, разделы свёрнуты, раскрываются по нажатию, результаты отдельным окном', async () => {
  const { container } = render(<App />);
  await ready(container);
  openCatalog(container);
  expect(container.querySelector('.cat-page')).not.toBeNull();
  expect(document.body.classList.contains('sx-fullscreen')).toBe(true);
  const cards = container.querySelectorAll('.cat-card');
  expect(cards.length).toBe(10);
  expect(container.querySelectorAll('.cat-card.is-open').length).toBe(0);
  // раскрываем «Аксессуары»
  fireEvent.click(cards[3].querySelector('.cat-card__head'));
  expect(cards[3].classList.contains('is-open')).toBe(true);
  expect(cards[3].querySelectorAll('.cat-card__item').length).toBe(10);
  // «Женский кошелёк» — товаров нет → пустое окно
  fireEvent.click(cards[3].querySelectorAll('.cat-card__item')[1]);
  expect(container.querySelector('.res-page')).not.toBeNull();
  expect(container.querySelector('.res-page .cat-page__bar-text h2').textContent).toBe('Женский кошелёк');
  expect(container.querySelector('.res-page .products__empty')).not.toBeNull();
  // назад из результатов — каталог остаётся
  fireEvent.click(container.querySelector('.res-page .cat-page__back'));
  expect(container.querySelector('.res-page')).toBeNull();
  expect(container.querySelector('.cat-page')).not.toBeNull();
  // закрыть каталог
  fireEvent.click(container.querySelector('.cat-page .cat-page__back'));
  expect(container.querySelector('.cat-page')).toBeNull();
  expect(document.body.classList.contains('sx-fullscreen')).toBe(false);
});

test('раздел «Обувь» показывает свой товар, карточка открывается', async () => {
  const { container } = render(<App />);
  await ready(container);
  openCatalog(container);
  fireEvent.click(container.querySelectorAll('.cat-card')[2].querySelector('.cat-card__head'));
  fireEvent.click(container.querySelectorAll('.cat-card')[2].querySelector('.cat-card__all'));
  expect(container.querySelectorAll('.res-page .product-card').length).toBe(1);
  fireEvent.click(container.querySelector('.res-page .product-card'));
  await waitFor(() => expect(container.querySelector('.quickview__modal')).not.toBeNull());
});

test('«Смотреть все» и поиск открывают отдельное окно', async () => {
  const { container } = render(<App />);
  await ready(container);
  fireEvent.click(container.querySelector('.products__all'));
  expect(container.querySelectorAll('.res-page .product-card').length).toBe(2);
  fireEvent.click(container.querySelector('.res-page .cat-page__back'));
  const input = container.querySelector('.sx-search__input');
  fireEvent.change(input, { target: { value: 'часы' } });
  fireEvent.click(container.querySelector('.sx-search__btn'));
  expect(container.querySelectorAll('.res-page .product-card').length).toBe(1);
  expect(container.querySelector('.res-page .cat-page__bar-text h2').textContent).toBe('часы');
});

test('кнопка «Назад» (popstate) закрывает окна по очереди', async () => {
  const { container } = render(<App />);
  await ready(container);
  openCatalog(container);
  fireEvent.click(container.querySelectorAll('.cat-card')[0].querySelector('.cat-card__head'));
  fireEvent.click(container.querySelectorAll('.cat-card')[0].querySelector('.cat-card__all'));
  expect(container.querySelector('.res-page')).not.toBeNull();
  await act(async () => { window.history.back(); await new Promise(r => setTimeout(r, 50)); });
  expect(container.querySelector('.res-page')).toBeNull();
  expect(container.querySelector('.cat-page')).not.toBeNull();
  await act(async () => { window.history.back(); await new Promise(r => setTimeout(r, 50)); });
  expect(container.querySelector('.cat-page')).toBeNull();
});

test('английский: каталог и нижнее меню переведены', async () => {
  localStorage.setItem('shopxand_lang', 'en');
  const { container } = render(<App />);
  await ready(container);
  expect(container.querySelector('.bottom-nav').textContent).toMatch(/Catalog/);
  fireEvent.click(Array.from(container.querySelectorAll('.bottom-nav__item')).find(b => /Catalog/.test(b.textContent)));
  expect(container.querySelector('.cat-page').textContent).toMatch(/Women's clothing/);
  expect(container.querySelector('.cat-page').textContent).toMatch(/Choose a category/);
});

test('товар поверх результатов: «Назад» сначала закрывает товар, потом результаты', async () => {
  const { container } = render(<App />);
  await ready(container);
  fireEvent.click(container.querySelector('.products__all'));
  fireEvent.click(container.querySelector('.res-page .product-card'));
  await waitFor(() => expect(container.querySelector('.quickview__modal')).not.toBeNull());
  await act(async () => { window.history.back(); await new Promise(r => setTimeout(r, 50)); });
  expect(container.querySelector('.quickview__modal')).toBeNull();
  expect(container.querySelector('.res-page')).not.toBeNull();
  await act(async () => { window.history.back(); await new Promise(r => setTimeout(r, 50)); });
  expect(container.querySelector('.res-page')).toBeNull();
});

test('выпадающий каталог на компьютере открывает отдельное окно с товарами', async () => {
  const { container } = render(<App />);
  await ready(container);
  fireEvent.click(container.querySelector('.header__catalog-btn'));
  const links = container.querySelectorAll('.catalog-dropdown__category');
  expect(links.length).toBe(10);
  fireEvent.click(links[2]); // Обувь
  expect(container.querySelectorAll('.res-page .product-card').length).toBe(1);
});
