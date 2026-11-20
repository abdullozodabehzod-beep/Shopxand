import React, { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';

const fmtDate = (d) => {
  try { return new Date(d).toLocaleDateString(); } catch (e) { return ''; }
};

// Список отзывов с оценкой и фото (нажатие на фото открывает его крупно)
function Reviews({ reviews }) {
  const { tr } = useLanguage();
  const [zoom, setZoom] = useState(null);

  if (!reviews || reviews.length === 0) {
    return (
      <div className="reviews-empty">
        <span><i className="fa-solid fa-comment-dots"></i></span>
        <p>{tr('Отзывов пока нет. Будьте первым!')}</p>
      </div>
    );
  }

  return (
    <div className="reviews-list">
      {reviews.map((r, i) => (
        <div key={r.id || i} className="review-item">
          <div className="review-item__head">
            <span className="review-item__avatar">{(r.name || '?').trim().charAt(0).toUpperCase()}</span>
            <div className="review-item__who">
              <b>{r.name || tr('Гость')}</b>
              <span>{fmtDate(r.date)}</span>
            </div>
            <div className="review-item__stars">
              {[1, 2, 3, 4, 5].map(s => <i key={s} className={`${s <= r.rating ? 'fas' : 'far'} fa-star`}></i>)}
            </div>
          </div>
          <p className="review-item__text">{r.text}</p>
          {r.photo && (
            <button type="button" className="review-item__photo" onClick={() => setZoom(r.photo)}>
              <img src={r.photo} alt={tr('Фото отзыва')} />
            </button>
          )}
        </div>
      ))}

      {zoom && (
        <div className="review-zoom" onClick={() => setZoom(null)}>
          <button type="button" aria-label={tr('Закрыть')}><i className="fa-solid fa-xmark"></i></button>
          <img src={zoom} alt={tr('Фото отзыва')} />
        </div>
      )}
    </div>
  );
}

export default Reviews;
