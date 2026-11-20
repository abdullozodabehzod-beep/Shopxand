import React, { useState, useEffect } from 'react';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';

function Cart({ cart, onRemove, onCheckout, onClose, onUpdateQuantity }) {
  const total = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const [addedItem, setAddedItem] = useState(null);
  const { formatPrice } = useCurrency();
  const { tr } = useLanguage();
  useEffect(() => {
  if (addedItem) {
    setTimeout(() => setAddedItem(null), 1500);
  }
}, [addedItem]);
  return (
    <div className="cart-panel active">
      <div className="cart-panel__overlay" onClick={onClose}></div>
      <div className="cart-panel__content">
        <div className="cart-panel__header">
          <h3 className="cart-panel__title">
            <i className="fas fa-shopping-cart"></i> {tr('Корзина')}
            <span className="cart-panel__count">{cart.length} {tr('товаров')}</span>
          </h3>
          <button className="cart-panel__close" onClick={onClose}>
            <i className="fas fa-times"></i>
          </button>
        </div>

        <div className="cart-panel__items">
          {addedItem && <div className="cart-added-popup"><i className="fa-solid fa-circle-check"></i> {addedItem} {tr('добавлен!')}</div>}
          {cart.length === 0 ? (
            <div className="cart-panel__empty">
              <span className="cart-panel__empty-icon"><i className="fa-solid fa-cart-shopping"></i></span>
              <h4>{tr('Корзина пуста')}</h4>
            </div>
          ) : (
            cart.map(item => (
              <div key={item.lineId || item._id} className="cart-item">
                  <div className="cart-item__img">
                    {item.img ? 
                      <img src={item.img} alt="" style={{width:'100%',height:'100%',objectFit:'contain',borderRadius:10}} /> : 
                      <span><i className="fa-solid fa-box"></i></span>
                    }
                  </div>                
                  <div className="cart-item__info">
                  <h4 className="cart-item__name">{item.name}</h4>
                  <span className="cart-item__price">{formatPrice(item.price * item.quantity)}</span>
                </div>
                <div className="cart-item__quantity">
              <button className="cart-item__qty-btn" onClick={() => onUpdateQuantity(item.lineId || item._id, item.quantity - 1)}>−</button>
              <span className="cart-item__qty-num">{item.quantity}</span>
              <button className="cart-item__qty-btn" onClick={() => onUpdateQuantity(item.lineId || item._id, item.quantity + 1)}>+</button>
            </div>
                <button className="cart-item__remove" onClick={() => onRemove(item.lineId || item._id)}>
                  <i className="fas fa-trash-alt"></i>
                </button>
              </div>
            ))
          )}
        </div>

        <div className="cart-panel__footer">
          <div className="cart-panel__total">
            <span>{tr('Итого:')}</span>
            <span className="cart-panel__total-price">{formatPrice(total)}</span>
          </div>
          <button className="cart-panel__checkout-btn" onClick={onCheckout} disabled={cart.length === 0}>
            {tr('Оформить заказ')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default Cart;