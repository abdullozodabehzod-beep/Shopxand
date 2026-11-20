import React from 'react';
import { useLanguage } from '../context/LanguageContext';

// Верхняя панель страниц «Доставка», «О нас», «Контакты»: назад и закрыть
function PageTopBar() {
  const { tr } = useLanguage();

  const goHome = () => { window.location.href = '/'; };
  const goBack = () => {
    let sameSite = false;
    try { sameSite = !!document.referrer && new URL(document.referrer).origin === window.location.origin; } catch (e) { /* ignore */ }
    if (sameSite && window.history.length > 1) window.history.back();
    else goHome();
  };

  return (
    <div className="page-topbar">
      <button type="button" className="page-topbar__btn" onClick={goBack} aria-label={tr('Назад')}>
        <i className="fa-solid fa-arrow-left"></i>
      </button>
      <a className="page-topbar__logo" href="/">ShopXand</a>
      <button type="button" className="page-topbar__btn page-topbar__btn--close" onClick={goHome} aria-label={tr('Закрыть')}>
        <i className="fa-solid fa-xmark"></i>
      </button>
    </div>
  );
}

export default PageTopBar;
