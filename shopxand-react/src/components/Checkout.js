import React, { useState } from 'react';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { showToast } from '../utils/toast';

// Адрес по умолчанию из профиля подставляется сам
const loadSavedAddress = () => { try { return JSON.parse(localStorage.getItem('shopxand_address') || '{}') || {}; } catch (e) { return {}; } };

function Checkout({ cart, user, onPlaceOrder, onClose }) {
  const { tr } = useLanguage();
  const { formatPrice } = useCurrency();
  const saved = loadSavedAddress();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    city: saved.city || 'Душанбе',
    address: saved.address || ''
  });
  const [delivery] = useState('courier');
  const [payment, setPayment] = useState('dc');
  const [orderId, setOrderId] = useState('');
  const [sending, setSending] = useState(false);
  const [doneTotal, setDoneTotal] = useState(0);

  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0) + (delivery === 'courier' ? 30 : 0);

  const handleSubmit = async () => {
    if (!form.name || !form.phone || !form.address) {
      showToast(tr('Заполните все поля'), 'error');
      return;
    }
    if (sending) return;
    setSending(true);
    const result = await onPlaceOrder({ ...form, delivery, payment });
    setSending(false);
    if (result && result.ok) {
      setOrderId(result.order.id);
      setDoneTotal(result.order.total);
      setStep(3);
    } else {
      showToast((result && result.error) || tr('Ошибка сервера'), 'error');
    }
  };
  return (
    <div className="checkout-modal active">
      <div className="checkout-modal__overlay" onClick={onClose}></div>
      <div className="checkout-modal__container">
        <div className="checkout-modal__header">
          <h2>{tr('Оформление заказа')}</h2>
          <button className="checkout-modal__close" onClick={onClose}>
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="checkout-modal__steps">
          <div className={`checkout-step ${step >= 1 ? 'active' : ''}`}>
            <span className="checkout-step__num">1</span>
            <span className="checkout-step__label">{tr('Доставка')}</span>
          </div>
          <div className="checkout-step__line"></div>
          <div className={`checkout-step ${step >= 2 ? 'active' : ''}`}>
            <span className="checkout-step__num">2</span>
            <span className="checkout-step__label">{tr('Оплата')}</span>
          </div>
          <div className="checkout-step__line"></div>
          <div className={`checkout-step ${step >= 3 ? 'active' : ''}`}>
            <span className="checkout-step__num">3</span>
            <span className="checkout-step__label">{tr('Готово')}</span>
          </div>
        </div>

        <div className="checkout-modal__body">
          {step === 1 && (
            <div className="checkout-step-content active">
              <h3 className="checkout-section__title">{tr('Контактные данные')}</h3>
              <div className="checkout-form__group">
                <label>{tr('Имя *')}</label>
                <input type="text" value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
              </div>
              <div className="checkout-form__group">
                <label>{tr('Телефон *')}</label>
                <input type="tel" value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
              </div>
              <div className="checkout-form__group">
                <label>{tr('Адрес *')}</label>
                <input type="text" value={form.address} onChange={e => setForm({...form, address: e.target.value})} />
              </div>
              <div className="checkout-form__group">
                <label>{tr('Город')}</label>
                <select value={form.city} onChange={e => setForm({...form, city: e.target.value})}>
                  <option value="Душанбе">{tr('Душанбе')}</option>
                  <option value="Худжанд">{tr('Худжанд')}</option>
                  <option value="Куляб">{tr('Куляб')}</option>
                </select>
              </div>
              <button className="checkout-btn" onClick={() => setStep(2)}>
                {tr('Далее: Оплата')} <i className="fas fa-arrow-right"></i>
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="checkout-step-content active">
              <h3 className="checkout-section__title">{tr('Ваш заказ')}</h3>
              <div className="checkout-order__items">
                {cart.map(item => (
                  <div key={item._id} className="checkout-order__item">
                    <img 
                      src={item.img} 
                      alt={item.name} 
                      style={{width:40,height:40,objectFit:'contain',borderRadius:6}}
                      onError={(e) => { e.target.style.display = 'none'; }}
                    />
                    <span className="checkout-order__item-name">{item.name}</span>
                    <span className="checkout-order__item-qty">×{item.quantity}</span>
                    <span className="checkout-order__item-price">{formatPrice(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="checkout-order__summary">
                <div className="checkout-order__row">
                  <span>{tr('Товары')}</span>
                  <span>{formatPrice(cart.reduce((s,i) => s + i.price * i.quantity, 0))}</span>
                </div>
                <div className="checkout-order__row">
                  <span>{tr('Доставка')}</span>
                  <span>{delivery === 'courier' ? formatPrice(30) : tr('Бесплатно')}</span>
                </div>
                <div className="checkout-order__row checkout-order__row--total">
                  <span>{tr('Итого')}</span>
                  <span>{formatPrice(total)}</span>
                </div>
              </div>

                            <h3 className="checkout-section__title">{tr('Способ оплаты')}</h3>
              <div className="checkout-payment__options">
                <label className={`checkout-payment__option ${payment === 'dc' ? 'active' : ''}`}>
                  <input type="radio" name="payment" checked={payment === 'dc'} onChange={() => setPayment('dc')} />
                  <div className="checkout-payment__info">
                    <span className="checkout-payment__name">
                      <i className="fas fa-mobile-alt"></i> D/C (Душанбе Сити)
                    </span>
                    <span className="checkout-payment__desc">{tr('Оплата через D/C')}</span>
                  </div>
                </label>
                <label className={`checkout-payment__option ${payment === 'cash' ? 'active' : ''}`}>
                  <input type="radio" name="payment" checked={payment === 'cash'} onChange={() => setPayment('cash')} />
                  <div className="checkout-payment__info">
                    <span className="checkout-payment__name">
                      <i className="fas fa-money-bill-wave"></i> {tr('Наличные')}
                    </span>
                    <span className="checkout-payment__desc">{tr('Оплата при получении')}</span>
                  </div>
                </label>
                <label className={`checkout-payment__option ${payment === 'card' ? 'active' : ''}`}>
                  <input type="radio" name="payment" checked={payment === 'card'} onChange={() => setPayment('card')} />
                  <div className="checkout-payment__info">
                    <span className="checkout-payment__name">
                      <i className="fas fa-credit-card"></i> {tr('Карта')}
                    </span>
                    <span className="checkout-payment__desc">Visa, Mastercard</span>
                  </div>
                </label>
              </div>

              {payment === 'dc' && (
                <div className="checkout-dc-block" style={{marginBottom:16}}>
                  <div className="checkout-dc-number">
                    <span>{tr('Номер D/C:')}</span>
                    <strong>+992300003230</strong>
                    <button onClick={() => { navigator.clipboard.writeText('+992300003230'); alert(tr('Номер скопирован!')); }}>
                      <i className="fas fa-copy"></i>
                    </button>
                  </div>
                  <p style={{fontSize:12,color:'#999',margin:'8px 0'}}>{tr('Переведите сумму на этот номер и нажмите "Подтвердить заказ"')}</p>
                </div>
              )}

              <div style={{display: 'flex', gap: 10}}>
                <button className="checkout-btn checkout-btn--outline" onClick={() => setStep(1)}>
                  {tr('Назад')}
                </button>
                <button className="checkout-btn checkout-btn--success" onClick={handleSubmit} disabled={sending}>
                  {tr('Подтвердить заказ')} <i className="fas fa-check"></i>
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="checkout-step-content active">
              <div className="checkout-success">
                <div className="checkout-success__icon"><i className="fas fa-check-circle"></i></div>
                <h2>{tr('Заказ оформлен!')}</h2>
                <p>{tr('Номер заказа:')} <strong>{orderId}</strong></p>
                <div className="checkout-success__details">
                  <div className="checkout-success__row"><span>{tr('Имя:')}</span><span>{form.name}</span></div>
                  <div className="checkout-success__row"><span>{tr('Телефон:')}</span><span>{form.phone}</span></div>
                  <div className="checkout-success__row"><span>{tr('Адрес:')}</span><span>{form.address}</span></div>
                  <div className="checkout-success__row"><span>{tr('Сумма:')}</span><span>{formatPrice(doneTotal)}</span></div>
                </div>
                <button className="checkout-btn" onClick={onClose}>{tr('Вернуться в магазин')}</button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Checkout;