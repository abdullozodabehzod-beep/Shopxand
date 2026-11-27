import React, { useState, useEffect, useRef } from 'react';
import './App.css';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import { CurrencyProvider, useCurrency } from './context/CurrencyContext';
import { ThemeProvider } from './context/ThemeContext';
import Header from './components/Header';
import Hero from './components/Hero';
import Quickview from './components/Quickview';
import Cart from './components/Cart';
import Checkout from './components/Checkout';
import Orders from './components/Orders';
import Auth from './components/Auth';
import BottomNav from './components/BottomNav';
import Favorites from './components/Favorites';
import CatalogPage from './components/CatalogPage';
import ResultsPage from './components/ResultsPage';
import PhotoSearch from './components/PhotoSearch';
import TelegramButton from './components/TelegramButton';
import PwaInstall from './components/PwaInstall';
import Wishlist from './components/Wishlist';
import Profile from './components/Profile';
import Footer from './components/Footer';
import Assistant from './components/Assistant';
import Delivery from './pages/Delivery';
import About from './pages/About';
import Contact from './pages/Contact';
import { useBackClose } from './utils/backClose';
import { apiFetch } from './utils/api';
import { showToast } from './utils/toast';
import { pick, matchesItem } from './data/categories';
import { initGA, initYM } from './utils/analytics';
import { initPixel, trackEvent } from './utils/pixel';

const GUEST_KEY = 'sx_data_guest';
const userKey = (u) => 'sx_data_' + (u ? u.id : 'guest');

function readSaved(key) {
  try {
    const d = JSON.parse(localStorage.getItem(key) || '{}') || {};
    return { cart: Array.isArray(d.cart) ? d.cart : [], favorites: Array.isArray(d.favorites) ? d.favorites : [] };
  } catch (e) { return { cart: [], favorites: [] }; }
}

// В аккаунт сохраняем только нужные поля товара
const slim = (p) => ({
  _id: p._id, name: p.name, price: p.price, oldPrice: p.oldPrice, img: p.img, cat: p.cat,
  rating: p.rating, reviews: p.reviews, inStock: p.inStock, quantity: p.quantity,
  selectedSize: p.selectedSize, selectedColor: p.selectedColor, material: p.material, season: p.season, style: p.style
});

const lineKey = (p) => [p._id, p.selectedSize || '', p.selectedColor || ''].join('|');
const lineId = (i) => i.lineId || lineKey(i);

function addLine(list, product, qty) {
  const q = Math.max(1, Math.min(99, parseInt(qty, 10) || 1));
  const key = lineKey(product);
  if (list.some(i => lineId(i) === key)) {
    return list.map(i => lineId(i) === key ? { ...i, quantity: Math.min(99, (i.quantity || 1) + q) } : i);
  }
  return [...list, { ...product, lineId: key, quantity: q }];
}

const unionBy = (a, b, keyFn) => {
  const seen = new Set(a.map(keyFn));
  return [...a, ...b.filter(x => !seen.has(keyFn(x)))];
};

// Внутренний компонент (имеет доступ к контекстам)
function AppContent() {
  const { formatPrice } = useCurrency();
  const { tr, lang } = useLanguage();

  const [products, setProducts] = useState([]);
  const [productsState, setProductsState] = useState('loading'); // loading | ready | error
  const [slowServer, setSlowServer] = useState(false);
  const [visibleCount, setVisibleCount] = useState(10);

  const [cart, setCart] = useState(() => readSaved(GUEST_KEY).cart);
  const [favorites, setFavorites] = useState(() => readSaved(GUEST_KEY).favorites);
  const [orders, setOrders] = useState([]);
  const [user, setUser] = useState(null);

  const [catalogOpen, setCatalogOpen] = useState(false);
  const [results, setResults] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [showOrders, setShowOrders] = useState(false);
  const [showFavorites, setShowFavorites] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [showWishlist, setShowWishlist] = useState(false);
  const [showPhotoSearch, setShowPhotoSearch] = useState(false);
  const [showLogout, setShowLogout] = useState(false);

  const syncReady = useRef(false);
  const afterLogin = useRef(null);

  // Кнопка «Назад» на телефоне закрывает верхнее окно
  useBackClose(catalogOpen, () => setCatalogOpen(false));
  useBackClose(!!results, () => setResults(null));
  useBackClose(!!selectedProduct, () => setSelectedProduct(null));
  useBackClose(showCart, () => setShowCart(false));
  useBackClose(showCheckout, () => setShowCheckout(false));
  useBackClose(showAuth, () => setShowAuth(false));
  useBackClose(showOrders, () => setShowOrders(false));
  useBackClose(showFavorites, () => setShowFavorites(false));
  useBackClose(showProfile, () => setShowProfile(false));
  useBackClose(showWishlist, () => setShowWishlist(false));
  useBackClose(showPhotoSearch, () => setShowPhotoSearch(false));

  // Пока открыт каталог или результаты — прячем плавающие кнопки и нижнее меню
  useEffect(() => {
    document.body.classList.toggle('sx-fullscreen', catalogOpen || !!results || showProfile);
    return () => document.body.classList.remove('sx-fullscreen');
  }, [catalogOpen, results, showProfile]);

  useEffect(() => { initGA(); initYM(); initPixel(); }, []);

  // ---------- Товары ----------
  const loadProducts = () => {
    setProductsState('loading');
    setSlowServer(false);
    const slowTimer = setTimeout(() => setSlowServer(true), 6000);
    apiFetch('/products').then(res => {
      clearTimeout(slowTimer);
      if (res.ok && res.data && res.data.products) {
        const fixed = res.data.products.map(p => ({ ...p, img: p.img && !p.img.startsWith('http') && !p.img.startsWith('/') ? '/' + p.img : p.img }));
        setProducts(fixed);
        setProductsState('ready');
      } else {
        setProductsState('error');
      }
    });
    return () => clearTimeout(slowTimer);
  };
  useEffect(() => loadProducts(), []); // eslint-disable-line react-hooks/exhaustive-deps

  // Обновить товар (например, после нового отзыва) во всех списках
  const updateProduct = (updated) => {
    setProducts(prev => prev.map(p => p._id === updated._id ? { ...p, ...updated } : p));
    setSelectedProduct(prev => prev && prev._id === updated._id ? { ...prev, ...updated } : prev);
    setResults(prev => prev ? { ...prev, list: prev.list.map(p => p._id === updated._id ? { ...p, ...updated } : p) } : prev);
    setFavorites(prev => prev.map(p => p._id === updated._id ? { ...p, rating: updated.rating, reviews: updated.reviews } : p));
  };

  // ---------- Вход ----------
  useEffect(() => {
    const token = localStorage.getItem('shopxand_token');
    if (!token) return;
    apiFetch('/auth/me').then(res => {
      if (res.ok && res.data && res.data.user) setUser(res.data.user);
      else if (res.status === 401 || res.status === 404) { localStorage.removeItem('shopxand_token'); localStorage.removeItem('shopxand_user'); }
    });
  }, []);

  // После входа: объединяем корзину и избранное (с этого устройства, из аккаунта и с сервера) и загружаем заказы
  useEffect(() => {
    if (!user) { syncReady.current = false; return undefined; }
    let cancelled = false;
    (async () => {
      const mine = readSaved(userKey(user));
      const guest = readSaved(GUEST_KEY);
      let serverCart = [], serverFav = [];
      const res = await apiFetch('/user/data');
      if (res.ok && res.data) { serverCart = res.data.cart || []; serverFav = res.data.favorites || []; }
      if (cancelled) return;

      setCart(prev => unionBy(unionBy(prev, guest.cart, lineId), unionBy(mine.cart, serverCart, lineId), lineId));
      setFavorites(prev => unionBy(unionBy(prev, guest.favorites, i => i._id), unionBy(mine.favorites, serverFav, i => i._id), i => i._id));
      localStorage.removeItem(GUEST_KEY);
      syncReady.current = true;

      const ord = await apiFetch('/orders');
      if (!cancelled && ord.ok && ord.data) setOrders(ord.data.orders || []);

      if (!cancelled && afterLogin.current) {
        const action = afterLogin.current; afterLogin.current = null;
        if (action === 'checkout') setShowCheckout(true);
      }
    })();
    return () => { cancelled = true; };
  }, [user && user.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Сохраняем корзину и избранное: на устройстве сразу, в аккаунте — с небольшой задержкой
  useEffect(() => {
    if (user && !syncReady.current) return undefined;
    const data = { cart: cart.map(slim), favorites: favorites.map(slim) };
    try { localStorage.setItem(userKey(user), JSON.stringify(data)); } catch (e) { /* память переполнена */ }
    if (!user) return undefined;
    const timer = setTimeout(() => { apiFetch('/user/sync', { method: 'POST', body: JSON.stringify(data) }); }, 800);
    return () => clearTimeout(timer);
  }, [cart, favorites, user]);

  // Цены и названия в корзине и избранном всегда актуальны
  useEffect(() => {
    if (products.length === 0) return;
    const byId = new Map(products.map(p => [p._id, p]));
    const refresh = (item) => {
      const fresh = byId.get(item._id);
      if (!fresh) return item;
      return { ...item, name: fresh.name, img: item.img || fresh.img, oldPrice: fresh.oldPrice, rating: fresh.rating, reviews: fresh.reviews, inStock: fresh.inStock };
    };
    setCart(prev => prev.map(refresh));
    setFavorites(prev => prev.map(refresh));
  }, [products]);

  const handleLogin = (loggedUser) => {
    setUser(loggedUser);
    showToast(tr('Добро пожаловать') + ', ' + loggedUser.name + '!');
  };

  const handleLogout = () => {
    localStorage.removeItem('shopxand_token');
    localStorage.removeItem('shopxand_user');
    syncReady.current = false;
    setUser(null); setCart([]); setFavorites([]); setOrders([]);
    setShowLogout(false); setShowProfile(false); setShowOrders(false); setShowFavorites(false);
    showToast(tr('Вы вышли из аккаунта'), 'info');
  };

  // ---------- Корзина и избранное ----------
  const addToCart = (product) => {
    setCart(prev => addLine(prev, slim(product), product.quantity));
    trackEvent('AddToCart', { content_name: product.name, content_ids: [product._id], content_type: 'product', value: product.price, currency: 'TJS' });
    showToast(product.name + ' ' + tr('добавлен!'));
  };
  const removeFromCart = (id) => setCart(prev => prev.filter(i => lineId(i) !== id));
  const updateCartQuantity = (id, newQty) => {
    if (newQty <= 0) { removeFromCart(id); return; }
    setCart(prev => prev.map(i => lineId(i) === id ? { ...i, quantity: Math.min(99, newQty) } : i));
  };

  const toggleFavorite = (product) => {
    const exists = favorites.some(i => i._id === product._id);
    setFavorites(prev => exists ? prev.filter(i => i._id !== product._id) : [...prev, slim(product)]);
    showToast(exists ? tr('Удалено из избранного') : tr('Добавлено в избранное'), exists ? 'info' : 'success');
  };
  const isFavorite = (product) => favorites.some(i => i._id === product._id);

  const openCart = () => setShowCart(true);
  const handleCheckout = () => {
    if (!user) {
      afterLogin.current = 'checkout';
      showToast(tr('Войдите в аккаунт, чтобы оформить заказ'), 'info');
      setShowAuth(true);
      return;
    }
    setShowCart(false);
    setShowCheckout(true);
  };

  // ---------- Заказы ----------
  const placeOrder = async (data) => {
    const payload = {
      customer: { name: data.name, phone: data.phone, city: data.city, address: data.address, comment: data.comment || '' },
      items: cart.map(i => ({ _id: i._id, name: i.name, quantity: i.quantity, selectedSize: i.selectedSize, selectedColor: i.selectedColor })),
      delivery: data.delivery, payment: data.payment
    };
    const res = await apiFetch('/orders', { method: 'POST', body: JSON.stringify(payload) });
    if (res.ok && res.data && res.data.order) {
      const order = res.data.order;
      setOrders(prev => [order, ...prev]);
      setCart([]);
      try { localStorage.setItem('shopxand_address', JSON.stringify({ city: data.city, address: data.address })); } catch (e) { /* ignore */ }
      trackEvent('Purchase', { value: order.total, currency: 'TJS', content_ids: payload.items.map(i => i._id) });
      return { ok: true, order };
    }
    return { ok: false, error: res.status === 0 ? tr('Нет связи с сервером') : (res.data && res.data.error) };
  };

  const cancelOrder = async (orderId) => {
    const res = await apiFetch('/orders/' + orderId + '/cancel', { method: 'PUT' });
    if (res.ok) setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: 'cancelled' } : o));
    else showToast((res.data && res.data.error) || tr('Ошибка сервера'), 'error');
  };

  const deleteOrder = async (orderId) => {
    const res = await apiFetch('/orders/' + orderId, { method: 'DELETE' });
    if (res.ok) setOrders(prev => prev.filter(o => o.id !== orderId));
    else showToast((res.data && res.data.error) || tr('Ошибка сервера'), 'error');
  };

  // ---------- Результаты и поиск ----------
  const openResults = (title, list) => setResults({ title, list });
  const handleViewAll = () => openResults(tr('Все товары'), products);
  const handleSelectCategory = (cat) => openResults(tr(cat), products.filter(p => p.cat === cat));
  const handleSelectBlock = (block) => openResults(pick(block.title, lang), products.filter(p => block.cats.includes(p.cat)));
  const handleSelectItem = (block, item) => openResults(pick(item, lang), products.filter(p => matchesItem(p, item[0])));
  const searchProducts = (query) => products.filter(p => (p.name || '').toLowerCase().includes(query.toLowerCase()) || (p.cat || '').toLowerCase().includes(query.toLowerCase()));
  const handleSearch = (query) => {
    if (!query || !query.trim()) return;
    openResults(query.trim(), searchProducts(query.trim()));
  };

  const showMore = () => setVisibleCount(prev => Math.min(prev + 10, products.length));

  const renderCard = (product) => {
    const fav = isFavorite(product);
    const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;
    return (
      <div key={product._id || product.id} className="product-card" onClick={() => setSelectedProduct(product)}>
        <div className="product-card__img">
          <img src={product.img} alt={product.name} loading="lazy" />
          <button className={`product-card__fav ${fav ? 'is-active' : ''}`} onClick={(e) => { e.stopPropagation(); toggleFavorite(product); }} aria-label={tr('Избранное')} aria-pressed={fav}>
            <i className={`${fav ? 'fas' : 'far'} fa-heart`}></i>
          </button>
          {discount > 0 && <span className="product-card__badge">-{discount}%</span>}
        </div>
        <div className="product-card__body">
          <span className="product-card__cat">{tr(product.cat)}</span>
          <h3 className="product-card__name">{product.name}</h3>
          <div className="product-card__rating">
            <i className="fas fa-star"></i><span>{Math.min(5, Number(product.rating) || 0)}</span>
            <span className="product-card__reviews">({product.reviews || 0} {tr('отзывов')})</span>
          </div>
          <div className="product-card__price">
            {product.oldPrice && <span className="product-card__price-old">{formatPrice(product.oldPrice)}</span>}
            <span className="product-card__price-current">{formatPrice(product.price)}</span>
          </div>
          <button className="product-card__cart-btn" onClick={(e) => { e.stopPropagation(); addToCart(product); }}>
            <i className="fas fa-shopping-cart"></i> {tr('В корзину')}
          </button>
        </div>
      </div>
    );
  };

  const path = window.location.pathname;
  if (path === '/delivery') return <LanguageGate><Delivery /></LanguageGate>;
  if (path === '/about') return <LanguageGate><About /></LanguageGate>;
  if (path === '/contact') return <LanguageGate><Contact /></LanguageGate>;

  const openProfile = () => { if (user) setShowProfile(true); else setShowAuth(true); };
  const cartCount = cart.reduce((s, i) => s + (i.quantity || 1), 0);

  return (
    <ThemeProvider>
      <div className="App">
        <Header
          user={user} cartCount={cartCount}
          onOpenCatalog={() => setCatalogOpen(true)}
          onOpenWishlist={() => setShowWishlist(true)}
          onOpenAuth={() => setShowAuth(true)}
          onOpenCart={openCart}
          onSearch={handleSearch} onSearchSelect={handleSearch}
          products={products}
          onOpenFavorites={() => setShowFavorites(true)}
          onOpenOrders={() => { if (!user) { setShowAuth(true); return; } setShowOrders(true); }}
          setShowPhotoSearch={setShowPhotoSearch}
          onSelectCategory={handleSelectCategory} onSelectBlock={handleSelectBlock} onSelectItem={handleSelectItem}
          onOpenProfile={openProfile}
        />
        <Hero />

        <section className="products">
          <div className="container">
            <div className="products__header">
              <h2 className="products__title">{tr('Популярные товары')}</h2>
              <a href="#" className="products__all" onClick={(e) => { e.preventDefault(); handleViewAll(); }}>{tr('Смотреть все')} <i className="fas fa-arrow-right"></i></a>
            </div>

            {productsState === 'loading' && (
              <>
                <div className="products__grid">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className="product-card product-card--skeleton"><div className="skeleton skeleton--img"></div><div className="skeleton skeleton--line"></div><div className="skeleton skeleton--line skeleton--short"></div><div className="skeleton skeleton--btn"></div></div>
                  ))}
                </div>
                {slowServer && <p className="products__hint"><i className="fa-solid fa-hourglass-half"></i> {tr('Сервер просыпается, подождите немного…')}</p>}
              </>
            )}

            {productsState === 'error' && (
              <div className="products__empty">
                <span><i className="fa-solid fa-wifi"></i></span>
                <h3>{tr('Не удалось загрузить товары')}</h3>
                <p>{tr('Проверьте интернет и попробуйте ещё раз')}</p>
                <button type="button" onClick={loadProducts}>{tr('Повторить')}</button>
              </div>
            )}

            {productsState === 'ready' && products.length === 0 && (
              <div className="products__empty">
                <span><i className="fa-solid fa-bag-shopping"></i></span>
                <h3>{tr('Пока нет товаров')}</h3>
                <p>{tr('Скоро здесь появятся новые товары')}</p>
              </div>
            )}

            {productsState === 'ready' && products.length > 0 && (
              <>
                <div className="products__grid">{products.slice(0, visibleCount).map(renderCard)}</div>
                {visibleCount < products.length && (
                  <div className="products__more">
                    <button type="button" onClick={showMore}>{tr('Показать ещё')} ({products.length - visibleCount} {tr('товаров')})</button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>

        {catalogOpen && <CatalogPage onClose={() => setCatalogOpen(false)} onPickBlock={handleSelectBlock} onPickItem={handleSelectItem} />}
        {results && <ResultsPage title={results.title} list={results.list} renderCard={renderCard} onClose={() => setResults(null)} />}
        {selectedProduct && <Quickview product={selectedProduct} user={user} onClose={() => setSelectedProduct(null)} onAddToCart={addToCart} isFavorite={isFavorite(selectedProduct)} onToggleFavorite={toggleFavorite} onUpdateProduct={updateProduct} />}
        {showFavorites && <Favorites favorites={favorites} onRemove={(id) => setFavorites(prev => prev.filter(i => i._id !== id))} onAddToCart={addToCart} onClose={() => setShowFavorites(false)} />}
        {showCart && <Cart cart={cart} onRemove={removeFromCart} onCheckout={handleCheckout} onClose={() => setShowCart(false)} onUpdateQuantity={updateCartQuantity} />}
        {showCheckout && <Checkout cart={cart} user={user} onPlaceOrder={placeOrder} onClose={() => setShowCheckout(false)} />}
        {showAuth && <Auth onLogin={handleLogin} onClose={() => setShowAuth(false)} />}
        {showOrders && <Orders orders={orders} onClose={() => setShowOrders(false)} onDelete={deleteOrder} onCancel={cancelOrder} />}
        {showPhotoSearch && <PhotoSearch products={products} onProductSelect={(p) => setSelectedProduct(p)} onClose={() => setShowPhotoSearch(false)} />}
        {showWishlist && <Wishlist onClose={() => setShowWishlist(false)} onAddToCart={addToCart} />}
        {showProfile && user && (
          <Profile
            user={user} orders={orders} favoritesCount={favorites.length} cartCount={cartCount}
            onClose={() => setShowProfile(false)} onLogout={() => setShowLogout(true)} onUpdateUser={setUser}
            onOpenOrders={() => setShowOrders(true)} onOpenFavorites={() => setShowFavorites(true)}
            onOpenWishlist={() => setShowWishlist(true)} onOpenCart={openCart}
          />
        )}

        <PwaInstall /><TelegramButton /><Footer />
        <Assistant products={products} onOpenProduct={setSelectedProduct} />
        <BottomNav
          onOpenCatalog={() => setCatalogOpen(true)} onOpenCart={openCart}
          onOpenFavorites={() => setShowFavorites(true)}
          onOpenOrders={() => { if (!user) { setShowAuth(true); return; } setShowOrders(true); }}
          cartCount={cartCount} user={user} onOpenProfile={openProfile}
        />

        {showLogout && (
          <div className="logout-modal active">
            <div className="logout-modal__overlay" onClick={() => setShowLogout(false)}></div>
            <div className="logout-modal__content">
              <div className="logout-modal__icon"><i className="fas fa-sign-out-alt"></i></div>
              <h3>{tr('Вы точно хотите выйти?')}</h3>
              <p>{tr('Ваши корзина и избранное сохранятся')}</p>
              <div className="logout-modal__actions">
                <button className="logout-modal__btn logout-modal__btn--cancel" onClick={() => setShowLogout(false)}>{tr('Отмена')}</button>
                <button className="logout-modal__btn logout-modal__btn--confirm" onClick={handleLogout}><i className="fas fa-check"></i> {tr('Выйти')}</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ThemeProvider>
  );
}

// Страницы «Доставка», «О нас», «Контакты» тоже получают темы и язык
function LanguageGate({ children }) {
  return <ThemeProvider>{children}</ThemeProvider>;
}

// Внешний компонент с провайдерами
function App() {
  return (
    <LanguageProvider>
      <CurrencyProvider>
        <AppContent />
      </CurrencyProvider>
    </LanguageProvider>
  );
}

export default App;
