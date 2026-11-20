import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { showToast } from '../utils/toast';

// «Сообщить, когда товар появится»: заявка уходит владельцу магазина
function StockNotify({ product, user, onClose }) {
  const { tr } = useLanguage();
  const [phone, setPhone] = useState(user?.phone || '');
  const [subscribed, setSubscribed] = useState(false);
  const [sending, setSending] = useState(false);

  const handleSubscribe = async () => {
    if (phone.replace(/\D/g, '').length < 9) {
      showToast(tr('Введите корректный номер телефона'), 'error');
      return;
    }
    setSending(true);
    try {
      const res = await fetch('/api/telegram/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type: 'stock', product: product.name, phone })
      });
      if (!res.ok) throw new Error('fail');
      setSubscribed(true);
    } catch (e) {
      showToast(tr('Ошибка сервера'), 'error');
    }
    setSending(false);
  };

  if (subscribed) {
    return (
      <div className="stock-notify">
        <div className="stock-notify__success">
          <span><i className="fa-solid fa-circle-check"></i></span>
          <p>{tr('Вы подписались на уведомление!')}</p>
          <p style={{ fontSize: '12px', color: '#999' }}>{tr('Мы сообщим когда товар появится')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="stock-notify">
      <div className="stock-notify__icon"><i className="fa-solid fa-box-open"></i></div>
      <h4>{tr('Товара нет в наличии')}</h4>
      <p>{tr('Оставьте телефон, мы сообщим когда товар появится')}</p>
      <div className="stock-notify__form">
        <input
          type="tel"
          placeholder="+992 XXX XXX XXX"
          value={phone}
          onChange={e => setPhone(e.target.value)}
        />
        <button onClick={handleSubscribe} disabled={sending}>
          <i className="fa-solid fa-bell"></i> {tr('Уведомить')}
        </button>
      </div>
      <button className="stock-notify__close" onClick={onClose}>{tr('Закрыть')}</button>
    </div>
  );
}

export default StockNotify;
