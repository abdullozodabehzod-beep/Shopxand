// Отправка уведомлений владельцу в Telegram. Токен берётся из переменных окружения.
const { TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, TELEGRAM_CHANNEL_ID } = require('./config');

async function telegram(method, payload) {
    if (!TELEGRAM_BOT_TOKEN) return null;
    try {
        const res = await fetch('https://api.telegram.org/bot' + TELEGRAM_BOT_TOKEN + '/' + method, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        return await res.json();
    } catch (err) {
        console.log('Telegram:', err.message);
        return null;
    }
}

const money = (n) => Number(n || 0).toLocaleString('ru-RU');

function itemsText(order) {
    return (order.items || []).map((item, i) => {
        const details = [];
        if (item.selectedSize) details.push('Размер: ' + item.selectedSize);
        if (item.selectedColor) details.push('Цвет: ' + item.selectedColor);
        if (item.material) details.push('Материал: ' + item.material);
        if (item.season) details.push('Сезон: ' + item.season);
        if (item.style) details.push('Стиль: ' + item.style);
        const extra = details.length ? ' (' + details.join(', ') + ')' : '';
        return (i + 1) + '. ' + item.name + extra + ' ×' + item.quantity + ' — ' + money(item.price * item.quantity) + ' с.';
    }).join('\n');
}

// Новый заказ: владельцу — с кнопками, в канал — через 15 секунд
function newOrder(order) {
    if (!TELEGRAM_BOT_TOKEN) return;
    const c = order.customer || {};
    const text =
        '🛍 НОВЫЙ ЗАКАЗ!\n\n' +
        '📦 Заказ: ' + order.id + '\n' +
        '📅 Дата: ' + new Date(order.date || Date.now()).toLocaleString('ru-RU') + '\n\n' +
        '👤 Клиент: ' + (c.name || '—') + '\n' +
        '📞 Телефон: ' + (c.phone || '—') + '\n' +
        '📍 Город: ' + (c.city || '—') + '\n' +
        '🏠 Адрес: ' + (c.address || '—') + '\n\n' +
        '📋 Товары:\n' + itemsText(order) + '\n\n' +
        '💰 Итого: ' + money(order.total) + ' сомони';

    if (TELEGRAM_CHAT_ID) {
        telegram('sendMessage', {
            chat_id: TELEGRAM_CHAT_ID,
            text,
            reply_markup: { inline_keyboard: [[
                { text: '✅ Доставлен', callback_data: 'delivered_' + order.id },
                { text: '❌ Отменить', callback_data: 'cancel_' + order.id }
            ]] }
        });
    }
    if (TELEGRAM_CHANNEL_ID) {
        setTimeout(() => {
            telegram('sendMessage', {
                chat_id: TELEGRAM_CHANNEL_ID,
                text:
                    '🛍 Принять заказ:\n\n📦 Заказ: ' + order.id + '\n👤 Имя: ' + (c.name || '—') +
                    '\n📞 Телефон: ' + (c.phone || '—') + '\n📋 Товары:\n' + itemsText(order) +
                    '\n\n💰 Итого: ' + money(order.total) + ' с.\n\n✅ Ваш заказ принят!\n🚚 Доставка из Китая в Душанбе\n📦 12-18 дней\n🙏 Спасибо за заказ!'
            });
        }, 15000);
    }
}

function cancelRequest(order) {
    if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return;
    const c = order.customer || {};
    telegram('sendMessage', {
        chat_id: TELEGRAM_CHAT_ID,
        text: '❌ КЛИЕНТ ОТМЕНИЛ ЗАКАЗ\n📦 ' + order.id + '\n👤 ' + (c.name || '—') + '\n📞 ' + (c.phone || '—') + '\n💰 ' + money(order.total) + ' с.'
    });
}

function info(text) {
    if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) return;
    telegram('sendMessage', { chat_id: TELEGRAM_CHAT_ID, text });
}

module.exports = { telegram, newOrder, cancelRequest, info };
