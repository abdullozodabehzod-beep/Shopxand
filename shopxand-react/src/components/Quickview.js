import React, { useState, useEffect } from 'react';
import Reviews from './Reviews';
import StockNotify from './StockNotify';
import { useCurrency } from '../context/CurrencyContext';
import { useLanguage } from '../context/LanguageContext';
import { apiFetch } from '../utils/api';
import { showToast } from '../utils/toast';

// Уменьшаем фото отзыва в браузере, чтобы оно быстро отправлялось и не упиралось в лимит
function compressImage(file, maxSize = 900, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        let w = img.width, h = img.height;
        if (w > maxSize || h > maxSize) {
          const k = maxSize / Math.max(w, h);
          w = Math.round(w * k); h = Math.round(h * k);
        }
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        canvas.getContext('2d').drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function Quickview({ product, onClose, onAddToCart, onUpdateProduct, user, isFavorite, onToggleFavorite }) {
  const { formatPrice } = useCurrency();
  const { tr } = useLanguage();

  const [quantity, setQuantity] = useState(1);
  const [mainImg, setMainImg] = useState(product.img);
  const [currentPrice, setCurrentPrice] = useState(product.price);
  const [selectedSize, setSelectedSize] = useState(null);
  const [selectedColor, setSelectedColor] = useState(null);

  const [reviews, setReviews] = useState([]);
  const [reviewsCount, setReviewsCount] = useState(product.reviews || 0);
  const [avgRating, setAvgRating] = useState(Math.min(5, Number(product.rating) || 0));
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewPhoto, setReviewPhoto] = useState(null);
  const [sending, setSending] = useState(false);

  // Загружаем отзывы именно этого товара
  useEffect(() => {
    if (!product || !product._id) return;
    let cancelled = false;
    apiFetch('/reviews?productId=' + encodeURIComponent(product._id)).then(res => {
      if (cancelled || !res.ok || !res.data) return;
      const list = res.data.reviews || [];
      setReviews(list);
      if (list.length > 0) {
        setReviewsCount(list.length);
        setAvgRating(Math.round(list.reduce((s, r) => s + r.rating, 0) / list.length * 10) / 10);
      }
    });
    return () => { cancelled = true; };
  }, [product._id]); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePhoto = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!/^image\//.test(file.type)) { showToast(tr('Выберите изображение'), 'error'); return; }
    try {
      setReviewPhoto(await compressImage(file));
    } catch (err) {
      showToast(tr('Не удалось загрузить фото'), 'error');
    }
  };

  const handleSubmitReview = async () => {
    if (reviewRating === 0) { showToast(tr('Поставьте оценку'), 'error'); return; }
    if (!reviewText.trim()) { showToast(tr('Напишите отзыв'), 'error'); return; }
    if (sending) return;
    setSending(true);

    const res = await apiFetch('/reviews', {
      method: 'POST',
      body: JSON.stringify({
        productId: product._id,
        review: { name: user?.name || tr('Гость'), rating: reviewRating, text: reviewText.trim(), photo: reviewPhoto || '' }
      })
    });
    setSending(false);

    if (res.ok && res.data && res.data.success) {
      // Показываем отзыв сразу и обновляем число отзывов и оценку на карточке
      setReviews(prev => [res.data.review, ...prev]);
      setReviewsCount(res.data.stats.reviews);
      setAvgRating(res.data.stats.rating);
      if (onUpdateProduct) onUpdateProduct({ ...product, rating: res.data.stats.rating, reviews: res.data.stats.reviews });
      setShowReviewForm(false);
      setReviewText(''); setReviewRating(0); setReviewPhoto(null);
      showToast(tr('Отзыв отправлен!'));
    } else {
      showToast((res.data && res.data.error) || tr('Ошибка сохранения'), 'error');
    }
  };

  const handleShare = async () => {
    const url = window.location.origin + '/product/' + product._id;
    try {
      if (navigator.share) { await navigator.share({ title: product.name, text: formatPrice(product.price), url }); return; }
      await navigator.clipboard.writeText(url);
      showToast(tr('Ссылка скопирована'));
    } catch (e) { /* пользователь закрыл окно отправки */ }
  };

  const addToCart = () => {
    onAddToCart({
      ...product, img: mainImg || product.img, price: currentPrice, quantity,
      selectedSize, selectedColor, material: product.material, season: product.season, style: product.style
    });
    onClose();
  };

  if (!product) return null;
  const discount = product.oldPrice ? Math.round((1 - product.price / product.oldPrice) * 100) : 0;

  return (
    <div className="quickview active">
      <div className="quickview__overlay" onClick={onClose}></div>
      <div className="quickview__modal">
        <button className="quickview__back" onClick={onClose} aria-label={tr('Закрыть')}><i className="fas fa-arrow-left"></i></button>
        <div className="quickview__content">
          <div className="quickview__gallery">
            <div className="quickview__main-img">
              <img src={mainImg || product.img} alt={product.name} onError={(e) => { e.target.src = '/img/placeholder.png'; }} />
            </div>
            {(product.thumbs || []).length > 0 && (
              <div className="quickview__thumbs">
                {[product.img, ...(product.thumbs || [])].map((thumb, i) => (
                  <button key={i} className={`quickview__thumb ${mainImg === thumb ? 'active' : ''}`}
                    onClick={() => {
                      setMainImg(thumb);
                      // фото и цвет связаны: выбираем и цвет, чтобы цена в заказе совпала
                      if (i > 0) {
                        if (product.colors?.[i - 1]) setSelectedColor(product.colors[i - 1]);
                        setCurrentPrice(product.thumbPrices?.[i - 1] || product.price);
                      } else {
                        setSelectedColor(null);
                        setCurrentPrice(product.price);
                      }
                    }}><img src={thumb} alt="" /></button>
                ))}
              </div>
            )}
          </div>

          <div className="quickview__info">
            <span className="quickview__cat">{tr(product.cat)}</span>
            <h2 className="quickview__name">{product.name}</h2>

            <div className="quickview__rating">
              <div className="quickview__stars">
                {[1, 2, 3, 4, 5].map(i => (<i key={i} className={`${i <= Math.round(avgRating) ? 'fas' : 'far'} fa-star`}></i>))}
              </div>
              <span className="quickview__rating-num">{avgRating || 0}</span>
              <span className="quickview__reviews">({reviewsCount} {tr('отзывов')})</span>
            </div>

            <div className="quickview__prices">
              {product.oldPrice && <span className="quickview__price-old">{formatPrice(product.oldPrice)}</span>}
              <span className="quickview__price-current">{formatPrice(currentPrice)}</span>
              {discount > 0 && <span className="quickview__discount">-{discount}%</span>}
            </div>

            <p className="quickview__desc">{product.desc || tr('Нет описания')}</p>

            <div className="quickview__specs">
              {product.material && <div className="quickview__spec"><span>{tr('Материал')}</span><span>{product.material}</span></div>}
              {product.season && <div className="quickview__spec"><span>{tr('Сезон')}</span><span>{product.season}</span></div>}
              {product.style && <div className="quickview__spec"><span>{tr('Стиль')}</span><span>{product.style}</span></div>}
              {product.specs && product.specs.map((spec, i) => (<div key={i} className="quickview__spec"><span>{spec[0]}</span><span>{spec[1]}</span></div>))}
            </div>

            {product.sizes && product.sizes.length > 0 && (
              <div className="quickview__size"><span>{tr('Размер:')}</span><div className="quickview__size-options">{product.sizes.map(size => (<button key={size} className={`quickview__size-btn ${selectedSize === size ? 'active' : ''}`} onClick={() => setSelectedSize(size)}>{size}</button>))}</div></div>
            )}
            {product.shoeSizes && product.shoeSizes.length > 0 && (
              <div className="quickview__size"><span>{tr('Размер обуви:')}</span><div className="quickview__size-options">{product.shoeSizes.map(size => (<button key={size} className={`quickview__size-btn ${selectedSize === size ? 'active' : ''}`} onClick={() => setSelectedSize(size)}>{size}</button>))}</div></div>
            )}
            {product.colors && product.colors.length > 0 && (
              <div className="quickview__colors"><span>{tr('Цвет:')}</span><div className="quickview__color-options">{product.colors.map((color, i) => (<button key={i} className={`quickview__color-btn ${selectedColor === color ? 'active' : ''}`} onClick={() => { setSelectedColor(color); setCurrentPrice(product.thumbPrices?.[i] || product.price); if (product.thumbs?.[i]) setMainImg(product.thumbs[i]); }}>{color}</button>))}</div></div>
            )}

            <div className="quickview__quantity">
              <span>{tr('Количество:')}</span>
              <div className="quickview__qty-controls">
                <button className="quickview__qty-btn" onClick={() => quantity > 1 && setQuantity(quantity - 1)} aria-label="-"><i className="fa-solid fa-minus"></i></button>
                <span className="quickview__qty-num">{quantity}</span>
                <button className="quickview__qty-btn" onClick={() => setQuantity(Math.min(99, quantity + 1))} aria-label="+"><i className="fa-solid fa-plus"></i></button>
              </div>
            </div>

            <div className="quickview__actions">
              <button className="quickview__cart-btn" onClick={addToCart}><i className="fas fa-shopping-cart"></i> {tr('В корзину')}</button>
              <button className={`quickview__fav-btn ${isFavorite ? 'is-active' : ''}`} onClick={() => onToggleFavorite(product)} aria-label={tr('Избранное')} aria-pressed={!!isFavorite}>
                <i className={`${isFavorite ? 'fas' : 'far'} fa-heart`}></i>
              </button>
              <button className="quickview__share-btn" onClick={handleShare} aria-label={tr('Поделиться')}><i className="fas fa-share-alt"></i></button>
            </div>

            {product.inStock === false && <StockNotify product={product} user={user} onClose={() => {}} />}

            <div className="quickview__delivery">
              <div className="quickview__delivery-item"><i className="fa-solid fa-truck-fast"></i><div><strong>{tr('Курьерская доставка')}</strong><span>{tr('от 1 до 3 дней, 30 сомони')}</span></div></div>
              <div className="quickview__delivery-item"><i className="fa-solid fa-store"></i><div><strong>{tr('Самовывоз')}</strong><span>{tr('сегодня, бесплатно')}</span></div></div>
            </div>

            <a href={`https://wa.me/992300003230?text=${encodeURIComponent('Здравствуйте! Интересует товар: ' + product.name + ' — ' + product.price + ' сомони')}`} target="_blank" className="quickview__whatsapp-btn" rel="noopener noreferrer"><i className="fab fa-whatsapp"></i><span>{tr('Написать в WhatsApp')}</span></a>

            <div className="quickview__reviews-section">
              <div className="quickview__reviews-header">
                <h4>{tr('Отзывы о товаре')}</h4>
                <button className="quickview__add-review-btn" onClick={() => setShowReviewForm(!showReviewForm)}><i className="fas fa-pen"></i> {tr('Написать отзыв')}</button>
              </div>

              {showReviewForm && (
                <div className="quickview__review-form">
                  <div className="quickview__review-stars">
                    {[1, 2, 3, 4, 5].map(star => (
                      <span key={star} onClick={() => setReviewRating(star)}><i className={`${star <= reviewRating ? 'fas' : 'far'} fa-star`}></i></span>
                    ))}
                  </div>

                  <div className="quickview__review-photo">
                    <label htmlFor="reviewPhotoInput"><i className="fas fa-camera"></i> {tr('Добавить фото')}</label>
                    <input type="file" id="reviewPhotoInput" accept="image/*" style={{ display: 'none' }} onChange={handlePhoto} />
                    {reviewPhoto && (
                      <div className="quickview__review-photo-preview">
                        <img src={reviewPhoto} alt="" />
                        <button type="button" onClick={() => setReviewPhoto(null)} aria-label={tr('Удалить')}><i className="fa-solid fa-xmark"></i></button>
                      </div>
                    )}
                  </div>

                  <textarea placeholder={tr('Напишите ваш отзыв...')} rows="3" value={reviewText} maxLength={1000} onChange={e => setReviewText(e.target.value)} />
                  <div className="quickview__review-actions">
                    <button className="quickview__review-cancel" onClick={() => { setShowReviewForm(false); setReviewPhoto(null); }}>{tr('Отмена')}</button>
                    <button className="quickview__review-submit" onClick={handleSubmitReview} disabled={sending}>{tr('Отправить отзыв')}</button>
                  </div>
                </div>
              )}
              <Reviews reviews={reviews} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Quickview;
