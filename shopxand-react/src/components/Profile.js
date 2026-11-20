import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useCurrency } from '../context/CurrencyContext';
import { useTheme } from '../context/ThemeContext';
import { apiFetch } from '../utils/api';
import { showToast } from '../utils/toast';

const CITIES = ['Душанбе', 'Худжанд', 'Куляб', 'Бохтар', 'Истаравшан', 'Пенджикент', 'Исфара', 'Канибадам'];

function loadAddress() {
  try { return JSON.parse(localStorage.getItem('shopxand_address') || '{}') || {}; } catch (e) { return {}; }
}

// Личный кабинет: все функции профиля, «Выйти» — самой нижней кнопкой
function Profile({ user, orders = [], favoritesCount = 0, cartCount = 0, onClose, onLogout, onUpdateUser,
                   onOpenOrders, onOpenFavorites, onOpenWishlist, onOpenCart }) {
  const { tr, lang, switchLanguage } = useLanguage();
  const { currency, switchCurrency, rates } = useCurrency();
  const { darkMode, toggleTheme } = useTheme();

  const [view, setView] = useState('main'); // main | edit | password | address
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: user?.name || '', email: user?.email || '' });
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [addr, setAddr] = useState({ city: 'Душанбе', address: '', ...loadAddress() });

  const initial = (user?.name || '?').trim().charAt(0).toUpperCase();
  const back = () => setView('main');
  const closeAnd = (fn) => () => { onClose(); fn && fn(); };

  const saveProfile = async () => {
    if (!form.name.trim()) { showToast(tr('Введите имя'), 'error'); return; }
    setSaving(true);
    const res = await apiFetch('/auth/update', { method: 'PUT', body: JSON.stringify(form) });
    setSaving(false);
    if (res.ok && res.data && res.data.success) {
      const updated = { ...user, name: form.name.trim(), email: form.email.trim() };
      localStorage.setItem('shopxand_user', JSON.stringify(updated));
      onUpdateUser(updated);
      showToast(tr('Профиль обновлён!'));
      back();
    } else {
      showToast((res.data && res.data.error) || tr('Ошибка сервера'), 'error');
    }
  };

  const savePassword = async () => {
    if (pw.next.length < 6) { showToast(tr('Пароль должен быть не короче 6 символов'), 'error'); return; }
    if (pw.next !== pw.confirm) { showToast(tr('Пароли не совпадают'), 'error'); return; }
    setSaving(true);
    const res = await apiFetch('/auth/change-password', { method: 'PUT', body: JSON.stringify({ current: pw.current, new: pw.next }) });
    setSaving(false);
    if (res.ok && res.data && res.data.success) {
      showToast(tr('Пароль изменён!'));
      setPw({ current: '', next: '', confirm: '' });
      back();
    } else {
      showToast((res.data && res.data.error) || tr('Ошибка сервера'), 'error');
    }
  };

  const saveAddress = () => {
    localStorage.setItem('shopxand_address', JSON.stringify({ city: addr.city, address: addr.address.trim() }));
    showToast(tr('Адрес сохранён'));
    back();
  };

  const Row = ({ icon, color, title, value, onClick, danger }) => (
    <button type="button" className={`prf-row ${danger ? 'prf-row--danger' : ''}`} onClick={onClick}>
      <span className="prf-row__icon" style={{ '--ic': color }}><i className={'fa-solid ' + icon}></i></span>
      <span className="prf-row__title">{title}</span>
      {value !== undefined && value !== null && <span className="prf-row__value">{value}</span>}
      <i className="fa-solid fa-chevron-right prf-row__chev"></i>
    </button>
  );

  const Segment = ({ options, value, onChange }) => (
    <div className="prf-segment">
      {options.map(o => (
        <button key={o.value} type="button" className={value === o.value ? 'is-active' : ''} onClick={() => onChange(o.value)}>{o.label}</button>
      ))}
    </div>
  );

  const subTitle = { edit: tr('Личные данные'), password: tr('Сменить пароль'), address: tr('Адрес доставки') }[view];

  return (
    <div className="prf-page">
      <div className="prf-bar">
        <button type="button" className="cat-page__back" onClick={view === 'main' ? onClose : back} aria-label={tr('Назад')}>
          <i className="fa-solid fa-arrow-left"></i>
        </button>
        <div className="cat-page__bar-text"><h2>{view === 'main' ? tr('Профиль') : subTitle}</h2></div>
      </div>

      <div className="prf-body">
        <div className="prf-wrap">
          {view === 'main' && (
            <>
              <div className="prf-card">
                <div className="prf-avatar">{initial}</div>
                <div className="prf-card__info">
                  <h3>{user?.name}</h3>
                  <p><i className="fa-solid fa-phone"></i> {user?.phone ? '+' + String(user.phone).replace(/^\+/, '') : ''}</p>
                  {user?.email && <p><i className="fa-solid fa-envelope"></i> {user.email}</p>}
                </div>
                <button type="button" className="prf-card__edit" onClick={() => setView('edit')} aria-label={tr('Редактировать')}>
                  <i className="fa-solid fa-pen"></i>
                </button>
              </div>

              <div className="prf-stats">
                <button type="button" onClick={closeAnd(onOpenOrders)}><b>{orders.length}</b><span>{tr('Заказы')}</span></button>
                <button type="button" onClick={closeAnd(onOpenFavorites)}><b>{favoritesCount}</b><span>{tr('Избранное')}</span></button>
                <button type="button" onClick={closeAnd(onOpenCart)}><b>{cartCount}</b><span>{tr('Корзина')}</span></button>
              </div>

              <div className="prf-group">
                <h4>{tr('Мои покупки')}</h4>
                <Row icon="fa-box" color="#0066ff" title={tr('Мои заказы')} value={orders.length} onClick={closeAnd(onOpenOrders)} />
                <Row icon="fa-heart" color="#ef4444" title={tr('Избранное')} value={favoritesCount} onClick={closeAnd(onOpenFavorites)} />
                <Row icon="fa-gift" color="#a855f7" title={tr('Список желаний')} onClick={closeAnd(onOpenWishlist)} />
                <Row icon="fa-cart-shopping" color="#f59e0b" title={tr('Корзина')} value={cartCount} onClick={closeAnd(onOpenCart)} />
              </div>

              <div className="prf-group">
                <h4>{tr('Аккаунт')}</h4>
                <Row icon="fa-user-pen" color="#0ea5e9" title={tr('Личные данные')} onClick={() => setView('edit')} />
                <Row icon="fa-location-dot" color="#22c55e" title={tr('Адрес доставки')} value={addr.address ? tr(addr.city) : ''} onClick={() => setView('address')} />
                <Row icon="fa-lock" color="#64748b" title={tr('Сменить пароль')} onClick={() => setView('password')} />
              </div>

              <div className="prf-group">
                <h4>{tr('Настройки')}</h4>
                <div className="prf-setting">
                  <span className="prf-row__icon" style={{ '--ic': '#14b8a6' }}><i className="fa-solid fa-language"></i></span>
                  <span className="prf-row__title">{tr('Язык')}</span>
                  <Segment value={lang} onChange={switchLanguage} options={[{ value: 'ru', label: 'RU' }, { value: 'tg', label: 'TJ' }, { value: 'en', label: 'EN' }]} />
                </div>
                <div className="prf-setting">
                  <span className="prf-row__icon" style={{ '--ic': '#f97316' }}><i className="fa-solid fa-coins"></i></span>
                  <span className="prf-row__title">{tr('Валюта')}</span>
                  <Segment value={currency} onChange={switchCurrency} options={Object.keys(rates).map(code => ({ value: code, label: code }))} />
                </div>
                <div className="prf-setting">
                  <span className="prf-row__icon" style={{ '--ic': '#6366f1' }}><i className="fa-solid fa-moon"></i></span>
                  <span className="prf-row__title">{tr('Тёмная тема')}</span>
                  <button type="button" role="switch" aria-checked={darkMode} className={`prf-switch ${darkMode ? 'is-on' : ''}`} onClick={toggleTheme}><span></span></button>
                </div>
              </div>

              <div className="prf-group">
                <h4>{tr('Помощь')}</h4>
                <Row icon="fa-truck-fast" color="#0066ff" title={tr('Доставка и оплата')} onClick={() => { window.location.href = '/delivery'; }} />
                <Row icon="fa-circle-info" color="#0ea5e9" title={tr('О нас')} onClick={() => { window.location.href = '/about'; }} />
                <Row icon="fa-headset" color="#22c55e" title={tr('Контакты')} onClick={() => { window.location.href = '/contact'; }} />
                <a className="prf-row" href="https://wa.me/992300003230" target="_blank" rel="noopener noreferrer">
                  <span className="prf-row__icon" style={{ '--ic': '#25d366' }}><i className="fa-brands fa-whatsapp"></i></span>
                  <span className="prf-row__title">{tr('Написать в WhatsApp')}</span>
                  <i className="fa-solid fa-chevron-right prf-row__chev"></i>
                </a>
              </div>

              <button type="button" className="prf-logout" onClick={onLogout}>
                <i className="fa-solid fa-right-from-bracket"></i> {tr('Выйти из аккаунта')}
              </button>
            </>
          )}

          {view === 'edit' && (
            <div className="prf-form">
              <label>{tr('Имя')}</label>
              <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} maxLength={80} />
              <label>{tr('Телефон')}</label>
              <input value={user?.phone ? '+' + String(user.phone).replace(/^\+/, '') : ''} disabled />
              <label>{tr('Эл. почта')}</label>
              <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="name@mail.com" maxLength={120} />
              <button type="button" className="prf-primary" onClick={saveProfile} disabled={saving}>{tr('Сохранить')}</button>
            </div>
          )}

          {view === 'password' && (
            <div className="prf-form">
              <label>{tr('Текущий пароль')}</label>
              <input type="password" value={pw.current} onChange={e => setPw({ ...pw, current: e.target.value })} autoComplete="current-password" />
              <label>{tr('Новый пароль')}</label>
              <input type="password" value={pw.next} onChange={e => setPw({ ...pw, next: e.target.value })} autoComplete="new-password" />
              <label>{tr('Подтвердите пароль')}</label>
              <input type="password" value={pw.confirm} onChange={e => setPw({ ...pw, confirm: e.target.value })} autoComplete="new-password" />
              <button type="button" className="prf-primary" onClick={savePassword} disabled={saving}>{tr('Сменить пароль')}</button>
            </div>
          )}

          {view === 'address' && (
            <div className="prf-form">
              <label>{tr('Город')}</label>
              <select value={addr.city} onChange={e => setAddr({ ...addr, city: e.target.value })}>
                {CITIES.map(c => <option key={c} value={c}>{tr(c)}</option>)}
              </select>
              <label>{tr('Адрес')}</label>
              <textarea rows="3" value={addr.address} onChange={e => setAddr({ ...addr, address: e.target.value })} placeholder={tr('Улица, дом, квартира')} maxLength={300} />
              <p className="prf-hint">{tr('Этот адрес подставится при оформлении заказа')}</p>
              <button type="button" className="prf-primary" onClick={saveAddress}>{tr('Сохранить')}</button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Profile;
