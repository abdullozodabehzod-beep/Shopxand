import React from 'react';
import { useLanguage } from '../context/LanguageContext';

function BottomNav({ onOpenCart, onOpenFavorites, onOpenOrders, cartCount, user, onOpenProfile, onOpenCatalog }) {
  const { tr } = useLanguage();
  return (
    <nav className="bottom-nav">
      <div className="bottom-nav__scroll">
        <button className="bottom-nav__item" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
          <div className="bottom-nav__icon"><i className="fa-solid fa-house"></i></div>
          <span>{tr('Главная')}</span>
        </button>
        <button className="bottom-nav__item" onClick={onOpenCatalog}>
          <div className="bottom-nav__icon"><i className="fa-solid fa-table-cells-large"></i></div>
          <span>{tr('Каталог')}</span>
        </button>
        <button className="bottom-nav__item" onClick={onOpenCart}>
          <div className="bottom-nav__icon"><i className="fa-solid fa-cart-shopping"></i></div>
          {cartCount > 0 && <span className="bottom-nav__badge">{cartCount}</span>}
          <span>{tr('Корзина')}</span>
        </button>
        <button className="bottom-nav__item" onClick={onOpenOrders}>
          <div className="bottom-nav__icon"><i className="fa-solid fa-box"></i></div>
          <span>{tr('Заказы')}</span>
        </button>
        <button className="bottom-nav__item" onClick={onOpenProfile}>
          <div className="bottom-nav__icon"><i className="fa-solid fa-user"></i></div>
          <span>{user ? tr('Профиль') : tr('Войти')}</span>
        </button>
      </div>
    </nav>
  );
}

export default BottomNav;