import React, { useState, useMemo } from 'react';
import { useLanguage } from '../context/LanguageContext';

// Отдельное окно с товарами выбранной категории, позиции или поиска
function ResultsPage({ title, list, renderCard, onClose }) {
  const { tr } = useLanguage();
  const [sort, setSort] = useState('default');

  const sorted = useMemo(() => {
    const items = [...list];
    const discount = (p) => (p.oldPrice ? 1 - p.price / p.oldPrice : 0);
    if (sort === 'cheap') items.sort((a, b) => a.price - b.price);
    if (sort === 'expensive') items.sort((a, b) => b.price - a.price);
    if (sort === 'rating') items.sort((a, b) => (Number(b.rating) || 0) - (Number(a.rating) || 0) || (b.reviews || 0) - (a.reviews || 0));
    if (sort === 'discount') items.sort((a, b) => discount(b) - discount(a));
    return items;
  }, [list, sort]);

  return (
    <div className="res-page">
      <div className="res-page__bar">
        <button type="button" className="cat-page__back" onClick={onClose} aria-label={tr('Назад')}>
          <i className="fas fa-arrow-left"></i>
        </button>
        <div className="cat-page__bar-text">
          <h2>{title}</h2>
          <span>{list.length} {tr('товаров')}</span>
        </div>
        {list.length > 1 && (
          <label className="res-page__sort">
            <i className="fa-solid fa-arrow-down-wide-short"></i>
            <select value={sort} onChange={e => setSort(e.target.value)} aria-label={tr('Сортировка')}>
              <option value="default">{tr('По умолчанию')}</option>
              <option value="cheap">{tr('Сначала дешевле')}</option>
              <option value="expensive">{tr('Сначала дороже')}</option>
              <option value="rating">{tr('По рейтингу')}</option>
              <option value="discount">{tr('По скидке')}</option>
            </select>
          </label>
        )}
      </div>

      <div className="res-page__body">
        <div className="container">
          {list.length === 0 ? (
            <div className="products__empty">
              <span><i className="fa-solid fa-bag-shopping"></i></span>
              <h3>{tr('Пока нет товаров в этом разделе')}</h3>
              <p>{tr('Скоро здесь появятся новые товары')}</p>
              <button type="button" onClick={onClose}>{tr('Назад')}</button>
            </div>
          ) : (
            <div className="products__grid">{sorted.map(renderCard)}</div>
          )}
        </div>
      </div>
    </div>
  );
}

export default ResultsPage;
