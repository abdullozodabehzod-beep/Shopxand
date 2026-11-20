const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Order = require('../models/Order');
const Product = require('../models/Product');
const { verifyToken, optionalAuth, adminOnly, isAdmin, readUser } = require('../middleware/auth');
const rateLimit = require('../middleware/rateLimit');
const notify = require('../notify');

const orderLimit = rateLimit({ windowMs: 10 * 60 * 1000, max: 15, message: 'Слишком много заказов. Попробуйте позже.' });
const clean = (v, n) => String(v == null ? '' : v).trim().slice(0, n);
const STATUSES = ['processing', 'completed', 'cancelled'];

// Создать заказ (цены берём из базы, а не от клиента)
router.post('/', orderLimit, optionalAuth, async (req, res) => {
    try {
        const b = req.body || {};
        const c = b.customer || {};
        const name = clean(c.name, 100);
        const phone = clean(c.phone, 30);
        const address = clean(c.address, 300);
        if (!name || !phone || !address) return res.status(400).json({ error: 'Заполните имя, телефон и адрес' });

        const rawItems = Array.isArray(b.items) ? b.items.slice(0, 50) : [];
        if (!rawItems.length) return res.status(400).json({ error: 'Корзина пуста' });

        const ids = rawItems.map(i => String(i._id || i.id || '')).filter(id => mongoose.Types.ObjectId.isValid(id));
        const found = ids.length ? await Product.find({ _id: { $in: ids } }) : [];
        const byId = new Map(found.map(p => [String(p._id), p]));

        const items = [];
        const missing = [];
        for (const raw of rawItems) {
            const p = byId.get(String(raw._id || raw.id));
            if (!p) { missing.push(clean(raw.name, 60) || 'товар'); continue; }
            // Цена зависит от выбранного цвета (если у товара есть цены по цветам)
            let price = p.price;
            const color = clean(raw.selectedColor, 30);
            if (color && Array.isArray(p.colors) && Array.isArray(p.thumbPrices)) {
                const idx = p.colors.indexOf(color);
                if (idx >= 0 && p.thumbPrices[idx]) price = p.thumbPrices[idx];
            }
            items.push({
                id: String(p._id), name: p.name, price, img: p.img,
                quantity: Math.max(1, Math.min(99, parseInt(raw.quantity, 10) || 1)),
                selectedSize: clean(raw.selectedSize, 30), selectedColor: clean(raw.selectedColor, 30),
                material: p.material || '', season: p.season || '', style: p.style || ''
            });
        }
        if (missing.length) return res.status(400).json({ error: 'Некоторые товары больше недоступны: ' + missing.join(', ') });

        const delivery = b.delivery === 'pickup' ? 'pickup' : 'courier';
        const deliveryFee = delivery === 'courier' ? 30 : 0;
        const total = items.reduce((s, i) => s + i.price * i.quantity, 0) + deliveryFee;

        const base = {
            userId: req.user ? String(req.user.id) : '',
            customer: { name, phone, city: clean(c.city, 60) || 'Душанбе', address, comment: clean(c.comment, 300) },
            items, total, deliveryFee, status: 'processing',
            payment: clean(b.payment, 20), delivery, date: new Date()
        };

        let id = clean(b.id, 20).replace(/[^A-Za-z0-9-]/g, '') || 'SX-' + Date.now().toString().slice(-8);
        let order;
        try {
            order = await Order.create({ ...base, id });
        } catch (err) {
            if (err && err.code === 11000) order = await Order.create({ ...base, id: 'SX-' + Date.now().toString().slice(-8) + Math.floor(Math.random() * 90 + 10) });
            else throw err;
        }

        notify.newOrder(order);
        res.json({ success: true, order });
    } catch (err) {
        console.error('POST /orders:', err.message);
        res.status(500).json({ error: 'Не удалось оформить заказ' });
    }
});

// Мои заказы (только заказы текущего пользователя)
router.get('/', verifyToken, async (req, res) => {
    try {
        const orders = await Order.find({ userId: String(req.user.id) }).sort({ date: -1 });
        res.json({ orders });
    } catch (err) {
        res.status(500).json({ error: 'Не удалось загрузить заказы' });
    }
});

// Все заказы — только администратор
router.get('/admin/all', adminOnly, async (req, res) => {
    try {
        const orders = await Order.find().sort({ date: -1 });
        res.json({ orders });
    } catch (err) {
        res.status(500).json({ error: 'Не удалось загрузить заказы' });
    }
});

// Статус заказа — только администратор
router.put('/:id', adminOnly, async (req, res) => {
    try {
        const status = String((req.body || {}).status || '');
        if (!STATUSES.includes(status)) return res.status(400).json({ error: 'Неверный статус' });
        const order = await Order.findOne({ id: req.params.id });
        if (!order) return res.status(404).json({ error: 'Заказ не найден' });
        order.status = status;
        await order.save();
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Не удалось обновить заказ' });
    }
});

// Клиент отменяет свой заказ
router.put('/:id/cancel', verifyToken, async (req, res) => {
    try {
        const order = await Order.findOne({ id: req.params.id, userId: String(req.user.id) });
        if (!order) return res.status(404).json({ error: 'Заказ не найден' });
        if (order.status === 'completed') return res.status(400).json({ error: 'Доставленный заказ нельзя отменить' });
        order.status = 'cancelled';
        await order.save();
        notify.cancelRequest(order);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Не удалось отменить заказ' });
    }
});

// Удалить заказ: клиент — свой, администратор — любой
router.delete('/:id', async (req, res) => {
    try {
        if (isAdmin(req)) {
            await Order.deleteOne({ id: req.params.id });
            return res.json({ success: true });
        }
        const user = readUser(req);
        if (!user) return res.status(401).json({ error: 'Требуется авторизация' });
        await Order.deleteOne({ id: req.params.id, userId: String(user.id) });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Не удалось удалить заказ' });
    }
});

module.exports = router;
