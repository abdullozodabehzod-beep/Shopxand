import React from 'react';
import { useLanguage } from '../context/LanguageContext';

function Footer() {
  const { tr } = useLanguage();
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__grid">
          <div className="footer__col">
            <h4>ShopXand</h4>
            <p>{tr('Интернет-магазин с доставкой из Китая в Таджикистан')}</p>
          </div>
          <div className="footer__col">
            <h4>{tr('Информация')}</h4>
            <a href="/delivery"><i className="fa-solid fa-truck-fast"></i> {tr('Доставка и оплата')}</a>
            <a href="/about"><i className="fa-solid fa-circle-info"></i> {tr('О нас')}</a>
            <a href="/contact"><i className="fa-solid fa-headset"></i> {tr('Контакты')}</a>
          </div>
          <div className="footer__col">
            <h4>{tr('Контакты')}</h4>
            <a href="tel:+992300003230"><i className="fa-solid fa-phone"></i> +992 300 003 230</a>
            <a href="https://wa.me/992300003230" target="_blank" rel="noopener noreferrer"><i className="fa-brands fa-whatsapp"></i> WhatsApp</a>
            <a href="https://t.me/shopxand" target="_blank" rel="noopener noreferrer"><i className="fa-brands fa-telegram"></i> Telegram</a>
          </div>
        </div>
        <div className="footer__bottom">
          <p>© 2024 ShopXand. {tr('Все права защищены.')}</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;