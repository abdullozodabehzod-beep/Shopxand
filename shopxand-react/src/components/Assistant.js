import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useCurrency } from '../context/CurrencyContext';
import { useBackClose } from '../utils/backClose';
import { knowledge, smallTalk, OFF_TOPIC_ANSWER, NO_PRODUCTS_ANSWER } from '../data/assistantKnowledge';

const STORAGE_KEY = 'sx_assistant';
const WHATSAPP = 'https://wa.me/992300003230';

function loadChat() {
  try {
    const list = JSON.parse(sessionStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch (e) { return []; }
}

const norm = (s) => String(s || '').toLowerCase().replace(/[?!.,«»()"']/g, ' ').replace(/\s+/g, ' ').trim();

// =====================================================================
//  МОЗГ ПОМОЩНИКА — работает полностью локально, без сервера и API-ключей.
//  Ответ ищется в три шага:
//   1) база знаний (data/assistantKnowledge.js) — вопросы о магазине;
//   2) поиск товара по словам в каталоге магазина;
//   3) если ничего не подошло — честный «не знаю».
// =====================================================================

function matchBase(text, base) {
  const t = norm(text);
  let best = null, bestScore = 0;
  for (const item of base) {
    let score = 0;
    for (const key of item.keys) {
      if (t.includes(key.toLowerCase())) score += key.length > 4 ? 2 : 1;
    }
    if (score > bestScore) { bestScore = score; best = item; }
  }
  return best ? best.answer : null;
}

function findProducts(text, products, limit = 4) {
  const t = norm(text);
  const words = t.split(' ').filter(w => w.length > 2);
  if (!words.length) return [];
  return products
    .map(p => {
      const name = norm(p.name);
      const cat = norm(p.cat);
      let s = 0;
      for (const w of words) {
        if (name.includes(w)) s += 2;
        else if (cat.includes(w)) s += 1;
      }
      return { p, s };
    })
    .filter(x => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map(x => x.p);
}

// =====================================================================
//  ВАШ БУДУЩИЙ ИИ — вставьте сюда позже свой запрос к вашему ИИ.
//  Пока функция возвращает null, и помощник работает на базе знаний.
//
//  async function askYourAI(text) {
//    try {
//      const res = await fetch('https://АДРЕС-ВАШЕГО-СЕРВЕРА/ask', {
//        method: 'POST',
//        headers: { 'Content-Type': 'application/json' },
//        body: JSON.stringify({ question: text })
//      });
//      const data = await res.json();
//      return data.answer || null;
//    } catch (e) {
//      return null; // при ошибке ИИ — помощник ответит сам из базы знаний
//    }
//  }
// =====================================================================

async function getReply(text, products) {
  // const aiAnswer = await askYourAI(text);   // <- раскомментировать, когда подключите свой ИИ
  // if (aiAnswer) return { text: aiAnswer, products: [] };

  const fromBase = matchBase(text, knowledge) || matchBase(text, smallTalk);
  if (fromBase) return { text: fromBase, products: [] };

  const found = findProducts(text, products);
  if (found.length) return { text: 'Вот что нашлось в нашем магазине:', products: found };

  // Если человек явно искал товар, но ничего не нашлось — скажем об этом.
  const t = norm(text);
  const searchWords = ['есть', 'покажи', 'покажите', 'ищу', 'хочу', 'купить', 'подобрать', 'подарок', 'каталог', 'найди'];
  if (searchWords.some(w => t.includes(w))) return { text: NO_PRODUCTS_ANSWER, products: [] };

  // Тема не про магазин — честно говорим, что не знаем.
  return { text: OFF_TOPIC_ANSWER, products: [] };
}

// Помощник магазина: находит товары и отвечает на вопросы о ShopXand.
// Всё работает на устройстве покупателя — сервер и API-ключи не нужны.
function Assistant({ products = [], onOpenProduct }) {
  const { tr } = useLanguage();
  const { formatPrice } = useCurrency();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(loadChat);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const listRef = useRef(null);

  useBackClose(open, () => setOpen(false));

  useEffect(() => {
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-20))); } catch (e) { /* ignore */ }
  }, [messages]);

  useEffect(() => {
    document.body.classList.toggle('sx-assistant-open', open);
    return () => document.body.classList.remove('sx-assistant-open');
  }, [open]);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, sending, open]);

  const send = (text) => {
    const msg = String(text !== undefined ? text : input).trim();
    if (!msg || sending) return;
    setMessages(prev => [...prev, { role: 'user', content: msg }]);
    setInput('');
    setSending(true);
    // Небольшая пауза — чтобы диалог выглядел естественно
    setTimeout(async () => {
      const reply = await getReply(msg, products);
      setSending(false);
      setMessages(prev => [...prev, { role: 'assistant', content: reply.text, products: reply.products || [] }]);
    }, 400 + Math.random() * 600);
  };

  const clear = () => { setMessages([]); setInput(''); };

  const openProduct = (p) => {
    const full = products.find(x => x._id === p._id) || p;
    onOpenProduct(full);
  };

  const suggestions = [
    tr('Покажите часы'),
    tr('Сколько стоит доставка?'),
    tr('Как оплатить заказ?'),
    tr('Как оформить заказ?')
  ];

  return (
    <>
      {!open && (
        <button type="button" className="asst-fab" onClick={() => setOpen(true)} aria-label={tr('Помощник')}>
          <i className="fa-solid fa-robot"></i>
          <span>{tr('Помощник')}</span>
        </button>
      )}

      {open && (
        <div className="asst-panel" role="dialog" aria-label={tr('Помощник ShopXand')}>
          <div className="asst-head">
            <span className="asst-head__icon"><i className="fa-solid fa-robot"></i></span>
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
              {tr('Здравствуйте! Я помощник ShopXand. Помогу найти товар и отвечу на вопросы о магазине: доставка, оплата, возврат, заказы.')}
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
                      <button type="button" key={p._id} className="asst-card" onClick={() => openProduct(p)}>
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
          <p className="asst-note">{tr('Я чат-бот и знаю только о магазине ShopXand. По другим темам не отвечаю. Сложные вопросы — менеджеру в WhatsApp.')}</p>
        </div>
      )}
    </>
  );
}

export default Assistant;