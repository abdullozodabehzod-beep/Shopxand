import React from 'react';
import { useLanguage } from '../context/LanguageContext';
import PageTopBar from '../components/PageTopBar';

function Delivery() {
  const { tr } = useLanguage();
  return (
    <div className="page-container">
      <PageTopBar />
      <div className="page-hero" style={{background: 'linear-gradient(135deg, #0066ff, #4d94ff)'}}>
        <h1><i className="fa-solid fa-truck-fast"></i> {tr('Доставка и оплата')}</h1>
        <p>{tr('Удобные способы получения вашего заказа')}</p>
      </div>

      <div className="page-content">
        <h2><i className="fa-solid fa-box"></i> {tr('Как мы доставляем')}</h2>
        
        <div className="info-cards">
          <div className="info-card">
            <div className="info-card__icon"><i className="fa-solid fa-industry"></i></div>
            <h3>{tr('Заказ из Китая')}</h3>
            <p>{tr('Мы заказываем товар напрямую от производителей в Китае')}</p>
            <span className="info-card__time">{tr('1-3 дня')}</span>
          </div>
          
          <div className="info-card">
            <div className="info-card__icon"><i className="fa-solid fa-plane"></i></div>
            <h3>{tr('Международная доставка')}</h3>
            <p>{tr('Товар отправляется в Таджикистан авиа или наземным транспортом')}</p>
            <span className="info-card__time">{tr('7-10 дней')}</span>
          </div>
          
          <div className="info-card">
            <div className="info-card__icon"><i className="fa-solid fa-box"></i></div>
            <h3>{tr('Прибытие в Душанбе')}</h3>
            <p>{tr('Товар проходит таможню и прибывает на наш склад')}</p>
            <span className="info-card__time">{tr('2-3 дня')}</span>
          </div>
          
          <div className="info-card">
            <div className="info-card__icon"><i className="fa-solid fa-house"></i></div>
            <h3>{tr('Доставка вам')}</h3>
            <p>{tr('Курьер доставляет заказ прямо к вашей двери')}</p>
            <span className="info-card__time">{tr('1-2 дня')}</span>
          </div>
        </div>

        <h2><i className="fa-solid fa-car-side"></i> {tr('Способы доставки по Душанбе')}</h2>
        
        <div className="delivery-options">
          <div className="delivery-option">
            <div className="delivery-option__header">
              <i className="fas fa-truck"></i>
              <div>
                <h3>{tr('Курьерская доставка')}</h3>
                <span>{tr('Доставка на дом или в офис')}</span>
              </div>
              <span className="delivery-option__price">{tr('30 сомони')}</span>
            </div>
            <ul>
              <li><i className="fa-solid fa-circle-check"></i> {tr('Доставка в удобное время')}</li>
              <li><i className="fa-solid fa-circle-check"></i> {tr('Предварительный звонок курьера')}</li>
              <li><i className="fa-solid fa-circle-check"></i> {tr('Возможность проверки товара')}</li>
            </ul>
          </div>

          <div className="delivery-option">
            <div className="delivery-option__header">
              <i className="fas fa-shipping-fast"></i>
              <div>
                <h3>{tr('Экспресс доставка')}</h3>
                <span>{tr('В течение 2-4 часов после прибытия')}</span>
              </div>
              <span className="delivery-option__price">{tr('50 сомони')}</span>
            </div>
            <ul>
              <li><i className="fa-solid fa-circle-check"></i> {tr('Самая быстрая доставка')}</li>
              <li><i className="fa-solid fa-circle-check"></i> {tr('Приоритетная обработка')}</li>
              <li><i className="fa-solid fa-circle-check"></i> {tr('Доставка день-в-день')}</li>
            </ul>
          </div>

          <div className="delivery-option">
            <div className="delivery-option__header">
              <i className="fas fa-store"></i>
              <div>
                <h3>{tr('Самовывоз')}</h3>
                <span>{tr('Заберите заказ самостоятельно')}</span>
              </div>
              <span className="delivery-option__price delivery-option__price--free">{tr('Бесплатно')}</span>
            </div>
            <ul>
              <li><i className="fa-solid fa-circle-check"></i> {tr('Адрес уточняется после заказа')}</li>
              <li><i className="fa-solid fa-circle-check"></i> {tr('Экономия на доставке')}</li>
              <li><i className="fa-solid fa-circle-check"></i> {tr('Гибкое время получения')}</li>
            </ul>
          </div>
        </div>

        <h2><i className="fa-solid fa-credit-card"></i> {tr('Способы оплаты')}</h2>
        
        <div className="payment-methods">
          <div className="payment-method">
            <i className="fas fa-money-bill-wave"></i>
            <div>
              <h3>{tr('Наличные при получении')}</h3>
              <p>{tr('Оплата курьеру при доставке заказа')}</p>
            </div>
          </div>
          
          <div className="payment-method">
            <i className="fas fa-mobile-alt"></i>
            <div>
              <h3>{tr('D/C (Душанбе Сити)')}</h3>
              <p>{tr('Перевод на номер')} <strong>300003230</strong></p>
            </div>
          </div>
          
          <div className="payment-method payment-method--coming">
            <i className="fas fa-credit-card"></i>
            <div>
              <h3>{tr('Банковская карта')}</h3>
              <p>{tr('Онлайн оплата (скоро)')}</p>
            </div>
          </div>
        </div>

        <div className="page-faq">
          <h2><i className="fa-solid fa-circle-question"></i> {tr('Частые вопросы')}</h2>
          
          <details className="faq-item">
            <summary>{tr('Сколько ждать заказ?')}</summary>
            <p>{tr('Общий срок доставки из Китая в Душанбе составляет 12-18 дней. Это включает заказ у производителя, международную доставку, таможню и доставку до вас.')}</p>
          </details>
          
          <details className="faq-item">
            <summary>{tr('Можно ли отменить заказ?')}</summary>
            <p>{tr('Да, вы можете отменить заказ в течение 24 часов после оформления. Для этого зайдите в раздел "Мои заказы" и нажмите "Отменить".')}</p>
          </details>
          
          <details className="faq-item">
            <summary>{tr('Что если товар не подошёл?')}</summary>
            <p>{tr('Вы можете вернуть товар в течение 7 дней после получения, если он не был в использовании и сохранены все ярлыки.')}</p>
          </details>
        </div>

        <div className="page-cta">
          <a href="/" className="cta-btn"><i className="fa-solid fa-bag-shopping"></i> {tr('Перейти к покупкам')}</a>
        </div>
      </div>
    </div>
  );
}

export default Delivery;