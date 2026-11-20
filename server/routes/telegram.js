const express = require('express');
const router = express.Router();
const Order = require('../models/Order');
const notify = require('../notify');
const rateLimit = require('../middleware/rateLimit');
const { TELEGRAM_CHANNEL_ID, TELEGRAM_WEBHOOK_SECRET } = require('../config');

const notifyLimit = rateLimit({ windowMs: 10 * 60 * 1000, max: 10, message: 'Слишком много запросов. Попробуйте позже.' });
const clean = (v, n) => String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').trim().slice(0, n);

// Вебхук Telegram: нажатия кнопок «Доставлен» / «Отменить» под заказом
router.post('/webhook', async (req, res) => {
    // Если задан секрет, принимаем только запросы от Telegram с этим секретом
    if (TELEGRAM_WEBHOOK_SECRET && req.headers['x-telegram-bot-api-secret-token'] !== TELEGRAM_WEBHOOK_SECRET) {
        return res.sendStatus(403);
    }
    try {
        const cb = (req.body || {}).callback_query;
        if (cb && cb.data) {
            const chatId = cb.message && cb.message.chat && cb.message.chat.id;
            const messageId = cb.message && cb.message.message_id;
            const data = String(cb.data);
            let answer = '';

            if (data.startsWith('delivered_')) {
                const orderId = data.replace('delivered_', '');
                await Order.updateOne({ id: orderId }, { status: 'completed' });
                if (TELEGRAM_CHANNEL_ID) notify.telegram('sendMessage', { chat_id: TELEGRAM_CHANNEL_ID, text: '✅ ЗАКАЗ ДОСТАВЛЕН!\n📦 ' + orderId });
                answer = '✅ Доставка подтверждена!';
            } else if (data.startsWith('cancel_') || data.startsWith('approve_cancel_')) {
                const orderId = data.replace('approve_cancel_', '').replace('cancel_', '');
                await Order.updateOne({ id: orderId }, { status: 'cancelled' });
                if (TELEGRAM_CHANNEL_ID) notify.telegram('sendMessage', { chat_id: TELEGRAM_CHANNEL_ID, text: '❌ ЗАКАЗ ОТМЕНЁН!\n📦 ' + orderId });
                answer = '❌ Заказ отменён!';
            } else if (data.startsWith('reject_cancel_')) {
                answer = '❌ Отмена отклонена';
            }

            if (chatId && messageId) notify.telegram('deleteMessage', { chat_id: chatId, message_id: messageId });
            notify.telegram('answerCallbackQuery', { callback_query_id: cb.id, text: answer || 'Готово' });
        }
    } catch (err) {
        console.error('telegram webhook:', err.message);
    }
    res.sendStatus(200);
});

// Заявки с сайта владельцу: «сообщить о наличии», «сообщить о снижении цены»
router.post('/notify', notifyLimit, (req, res) => {
    const b = req.body || {};
    const type = { stock: 'Сообщить о наличии', price: 'Сообщить о снижении цены', subscribe: 'Подписка' }[b.type];
    if (!type) return res.status(400).json({ error: 'Неверный тип заявки' });
    const phone = clean(b.phone, 30);
    if (phone.replace(/\D/g, '').length < 9) return res.status(400).json({ error: 'Введите корректный номер телефона' });
    notify.info('🔔 ' + type + '\n📦 ' + clean(b.product, 120) + '\n📞 ' + phone + (b.price ? '\n💰 Желаемая цена: ' + clean(b.price, 20) : ''));
    res.json({ success: true });
});

module.exports = router;
