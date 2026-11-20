const express = require('express');
const mongoose = require('mongoose');
const router = express.Router();
const Review = require('../models/Review');
const Product = require('../models/Product');
const { optionalAuth, adminOnly } = require('../middleware/auth');
const rateLimit = require('../middleware/rateLimit');

const reviewLimit = rateLimit({ windowMs: 10 * 60 * 1000, max: 12, message: 'Слишком много отзывов. Попробуйте позже.' });

const publicReview = (r) => ({
    id: String(r._id), name: r.name, rating: r.rating, text: r.text, photo: r.photo || '', date: r.date
});

// Пересчитать оценку и число отзывов товара
async function recalc(productId) {
    const all = await Review.find({ productId: String(productId) });
    const visible = all.filter(r => r.status !== 'hidden');
    const n = visible.length;
    const avg = n ? visible.reduce((s, r) => s + r.rating, 0) / n : 0;
    const rating = Math.round(avg * 10) / 10;
    await Product.findByIdAndUpdate(productId, { rating, reviews: n });
    return { rating, reviews: n };
}

// Отзывы одного товара: GET /api/reviews?productId=...
router.get('/', async (req, res) => {
    try {
        const productId = req.query.productId;
        if (productId) {
            const list = await Review.find({ productId: String(productId) }).sort({ date: -1 });
            return res.json({ reviews: list.filter(r => r.status !== 'hidden').slice(0, 100).map(publicReview) });
        }
        // Без productId: сгруппировано по товарам, без фото (для совместимости)
        const all = await Review.find().sort({ date: -1 });
        const grouped = {};
        all.filter(r => r.status !== 'hidden').forEach(r => {
            (grouped[r.productId] = grouped[r.productId] || []).push({ ...publicReview(r), photo: '' });
        });
        res.json({ reviews: grouped });
    } catch (err) {
        res.status(500).json({ error: 'Не удалось загрузить отзывы' });
    }
});

// Добавить отзыв
router.post('/', reviewLimit, optionalAuth, async (req, res) => {
    try {
        const { productId, review } = req.body || {};
        const r = review || {};
        if (!productId || !mongoose.Types.ObjectId.isValid(String(productId))) return res.status(400).json({ error: 'Товар не найден' });

        const rating = Math.round(Number(r.rating));
        if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ error: 'Поставьте оценку от 1 до 5' });
        const text = String(r.text || '').trim().slice(0, 1000);
        if (!text) return res.status(400).json({ error: 'Напишите отзыв' });

        let photo = '';
        if (r.photo) {
            const ok = typeof r.photo === 'string' && /^data:image\/(jpeg|png|webp|gif);base64,/.test(r.photo) && r.photo.length <= 900000;
            if (!ok) return res.status(400).json({ error: 'Фото слишком большое или неверный формат' });
            photo = r.photo;
        }

        const product = await Product.findById(productId);
        if (!product) return res.status(404).json({ error: 'Товар не найден' });

        const name = String(r.name || '').trim().slice(0, 60) || 'Гость';
        const doc = await Review.create({
            productId: String(productId), userId: req.user ? String(req.user.id) : '',
            name, rating, text, photo, status: 'approved'
        });
        const stats = await recalc(productId);
        res.json({ success: true, review: publicReview(doc), stats });
    } catch (err) {
        console.error('POST /reviews:', err.message);
        res.status(500).json({ error: 'Не удалось сохранить отзыв' });
    }
});

// Все отзывы для админки
router.get('/admin', adminOnly, async (req, res) => {
    try {
        const all = await Review.find().sort({ date: -1 });
        res.json({ reviews: all.slice(0, 500).map(r => ({
            id: String(r._id), productId: r.productId, name: r.name, rating: r.rating, text: r.text,
            hasPhoto: !!r.photo, status: r.status || 'approved', date: r.date
        })) });
    } catch (err) {
        res.status(500).json({ error: 'Не удалось загрузить отзывы' });
    }
});

// Удалить отзыв (админ)
router.delete('/:id', adminOnly, async (req, res) => {
    try {
        const removed = await Review.findByIdAndDelete(req.params.id);
        if (removed) await recalc(removed.productId);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Не удалось удалить отзыв' });
    }
});

module.exports = router;
