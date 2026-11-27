import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useCurrency } from '../context/CurrencyContext';
import { apiFetch } from '../utils/api';
import { useBackClose } from '../utils/backClose';

const STORAGE_KEY = 'sx_assistant';
const WHATSAPP = 'https://wa.me/992300003230';

function loadChat() {
  try {
    const list = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch (e) { return []; }
}

// ИИ-помощник магазина: помогает найти товар и отвечает на вопросы о магазине
function Assistant({ products = [], onOpenProduct }) {
  const { tr, lang } = useLanguage();
  const { formatPrice } = useCurrency();

  const [enabled, setEnabled] = useState(false);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(loadChat);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  const listRef = useRef(null);

  useBackClose(open, () => setOpen(false));

  // Помощник виден только если на сервере включён
  useEffect(() => {
    apiFetch('/assistant/status').then(res => setEnabled(!!(res.ok && res.data && res.data.enabled)));
  }, []);

  useEffect(() => {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-20))); } catch (e) { /* ignore */ }
  }, [messages]);

  useEffect(() => {
    document.body.classList.toggle('sx-assistant-open', open);
    return () => document.body.classList.remove('sx-assistant-open');
  }, [open]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, sending, error, open]);

  const ask = async (history) => {
    setSending(true);
    setError(null);
    const res = await apiFetch('/assistant', {
      method: 'POST',
      body: JSON.stringify({ messages: history.map(m => ({ role: m.role, content: m.content })), lang })
    });
    setSending(false);
    if (res.ok && res.data && res.data.reply) {
      setMessages([...history, { role: 'assistant', content: res.data.reply, products: res.data.products || [] }]);
    } else if (res.status === 429) {
      setError('limit');
    } else if (res.status === 503 && res.data && res.data.error === 'busy') {
      setError('busy');
    } else {
      setError('unavailable');
    }
  };

  const send = (text) => {
    const msg = String(text !== undefined ? text : input).trim();
    if (!msg || sending) return;
    const next = [...messages, { role: 'user', content: msg }];
    setMessages(next);
    setInput('');
    ask(next);
  };

  const retry = () => { if (messages.length && messages[messages.length - 1].role === 'user') ask(messages); };
  const clear = () => { setMessages([]); setError(null); setInput(''); };

  const openProduct = (p) => {
    const full = products.find(x => x._id === p.id);
    onOpenProduct(full || { _id: p.id, name: p.name, price: p.price, oldPrice: p.oldPrice, img: p.img, cat: p.cat, inStock: p.inStock, rating: p.rating, reviews: p.reviews });
  };

  if (!enabled) return null;

  const errorText = {
    limit: tr('Слишком много сообщений. Попробуйте позже.'),
    busy: tr('Помощник занят, попробуйте через минуту.'),
    unavailable: tr('Помощник сейчас недоступен. Напишите менеджеру в WhatsApp.')
  }[error];

  const suggestions = [
    tr('Подберите подарок до 100 сомони'),
    tr('Сколько идёт доставка?'),
    tr('Как оплатить заказ?'),
    tr('Где мой заказ?')
  ];

  return (
    <>
      {!open && (
        <button type="button" className="asst-fab" onClick={() => setOpen(true)} aria-label={tr('Помощник')}>
          <i className="fa-solid fa-wand-magic-sparkles"></i>
          <span>{tr('Помощник')}</span>
        </button>
      )}

      {open && (
        <div className="asst-panel" role="dialog" aria-label={tr('Помощник ShopXand')}>
          <div className="asst-head">
            <span className="asst-head__icon"><i className="fa-solid fa-wand-magic-sparkles"></i></span>
            <div className="asst-head__text">
              <b>{tr('Помощник ShopXand')}</b>
              <span><i className="asst-dot"></i> {tr('Отвечает на вопросы о магазине')}</span>
            </div>
            {messages.length > 0 && (
              <button type="button" className="asst-head__btn" onClick={clear} aria-label={tr('Новый чат')} title={tr('Новый чат')}>
                <i className="fa-solid fa-rotate-right"></i>
              </button>
            )}
            <button type="button" className="asst-head__btn" onClick={() => setOpen(false)} aria-label={tr('Закрыть')}>
              <i className="fa-solid fa-xmark"></i>
            </button>
          </div>

          <div className="asst-list" ref={listRef}>
            <div className="asst-msg asst-msg--bot">
              {tr('Здравствуйте! Я помощник ShopXand. Помогу найти товар и отвечу на вопросы о магазине.')}
            </div>

            {messages.length === 0 && (
              <div className="asst-chips">
                {suggestions.map(s => <button key={s} type="button" onClick={() => send(s)}>{s}</button>)}
              </div>
            )}

            {messages.map((m, i) => (
              <React.Fragment key={i}>
                <div className={`asst-msg ${m.role === 'user' ? 'asst-msg--me' : 'asst-msg--bot'}`}>{m.content}</div>
                {m.products && m.products.length > 0 && (
                  <div className="asst-cards">
                    {m.products.map(p => (
                      <button type="button" key={p.id} className="asst-card" onClick={() => openProduct(p)}>
                        <img src={p.img} alt="" loading="lazy" />
                        <span className="asst-card__body">
                          <span className="asst-card__name">{p.name}</span>
                          <span className="asst-card__price">
                            {formatPrice(p.price)}
                            {p.oldPrice && <s>{formatPrice(p.oldPrice)}</s>}
                          </span>
                          {p.inStock === false && <span className="asst-card__out">{tr('Нет в наличии')}</span>}
                        </span>
                        <i className="fa-solid fa-chevron-right"></i>
                      </button>
                    ))}
                  </div>
                )}
              </React.Fragment>
            ))}

            {sending && (
              <div className="asst-msg asst-msg--bot asst-typing" aria-label={tr('Помощник печатает')}><span></span><span></span><span></span></div>
            )}

            {error && (
              <div className="asst-error">
                <p>{errorText}</p>
                <div>
                  {error !== 'limit' && <button type="button" onClick={retry}><i className="fa-solid fa-rotate-right"></i> {tr('Повторить')}</button>}
                  <a href={WHATSAPP} target="_blank" rel="noopener noreferrer"><i className="fa-brands fa-whatsapp"></i> {tr('Написать менеджеру')}</a>
                </div>
              </div>
            )}
          </div>

          <form className="asst-form" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder={tr('Напишите вопрос…')}
              maxLength={500}
              aria-label={tr('Напишите вопрос…')}
            />
            <button type="submit" disabled={sending || !input.trim()} aria-label={tr('Отправить')}>
              <i className="fa-solid fa-paper-plane"></i>
            </button>
          </form>
          <p className="asst-note">{tr('Помощник — ИИ и может ошибаться. Важное уточняйте у менеджера.')}</p>
        </div>
      )}
    </>
  );
}

export default Assistant;
