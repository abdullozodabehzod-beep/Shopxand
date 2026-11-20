const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { verifyToken } = require('../middleware/auth');

const MAX_ITEMS = 100;
const MAX_BYTES = 400 * 1024;

function cleanList(list) {
    if (!Array.isArray(list)) return [];
    return list.slice(0, MAX_ITEMS).filter(x => x && typeof x === 'object');
}

// Сохранить корзину и избранное в аккаунт
router.post('/sync', verifyToken, async (req, res) => {
    try {
        const cart = cleanList((req.body || {}).cart);
        const favorites = cleanList((req.body || {}).favorites);
        if (JSON.stringify({ cart, favorites }).length > MAX_BYTES) return res.status(413).json({ error: 'Слишком много данных' });
        await User.findByIdAndUpdate(req.user.id, { cart, favorites });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Не удалось сохранить данные' });
    }
});

// Загрузить корзину и избранное
router.get('/data', verifyToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        res.json({ cart: (user && user.cart) || [], favorites: (user && user.favorites) || [] });
    } catch (err) {
        res.status(500).json({ error: 'Не удалось загрузить данные' });
    }
});

module.exports = router;
