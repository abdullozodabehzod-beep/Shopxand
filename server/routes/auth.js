const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { JWT_SECRET } = require('../config');
const { verifyToken } = require('../middleware/auth');
const rateLimit = require('../middleware/rateLimit');

const authLimit = rateLimit({ windowMs: 10 * 60 * 1000, max: 20, message: 'Слишком много попыток. Подождите несколько минут.' });

const cleanPhone = (p) => String(p || '').replace(/[\+\s\-\(\)]/g, '');
const publicUser = (u) => ({ id: u._id, name: u.name, phone: u.phone, email: u.email });
const sign = (u) => jwt.sign({ id: u._id, phone: u.phone }, JWT_SECRET, { expiresIn: '30d' });

// Регистрация
router.post('/register', authLimit, async (req, res) => {
    try {
        const { name, phone, email, password } = req.body || {};
        const phoneClean = cleanPhone(phone);
        if (!String(name || '').trim()) return res.status(400).json({ error: 'Введите имя' });
        if (phoneClean.length < 9 || phoneClean.length > 15) return res.status(400).json({ error: 'Введите корректный номер телефона' });
        if (String(password || '').length < 6) return res.status(400).json({ error: 'Пароль должен быть не короче 6 символов' });

        const exists = await User.findOne({ phone: phoneClean });
        if (exists) return res.status(400).json({ error: 'Этот номер уже зарегистрирован' });

        const hashed = await bcrypt.hash(String(password), 10);
        const user = await User.create({ name: String(name).trim().slice(0, 80), phone: phoneClean, email: String(email || '').trim().slice(0, 120), password: hashed });
        res.json({ token: sign(user), user: publicUser(user) });
    } catch (err) {
        console.error('register:', err.message);
        res.status(500).json({ error: 'Не удалось зарегистрироваться' });
    }
});

// Вход
router.post('/login', authLimit, async (req, res) => {
    try {
        const { phone, password } = req.body || {};
        const user = await User.findOne({ phone: cleanPhone(phone) });
        if (!user) return res.status(404).json({ error: 'Пользователь не найден' });

        const valid = await bcrypt.compare(String(password || ''), user.password);
        if (!valid) return res.status(401).json({ error: 'Неверный пароль' });

        res.json({ token: sign(user), user: publicUser(user) });
    } catch (err) {
        console.error('login:', err.message);
        res.status(500).json({ error: 'Не удалось войти' });
    }
});

// Проверка токена
router.get('/me', verifyToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
        res.json({ user: publicUser(user) });
    } catch (err) {
        res.status(401).json({ error: 'Неверный токен' });
    }
});

router.put('/update', verifyToken, async (req, res) => {
    try {
        const name = String((req.body || {}).name || '').trim().slice(0, 80);
        const email = String((req.body || {}).email || '').trim().slice(0, 120);
        if (!name) return res.status(400).json({ error: 'Введите имя' });
        await User.findByIdAndUpdate(req.user.id, { name, email });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Не удалось сохранить' });
    }
});

router.put('/change-password', authLimit, verifyToken, async (req, res) => {
    try {
        const { current, new: next } = req.body || {};
        if (String(next || '').length < 6) return res.status(400).json({ error: 'Новый пароль должен быть не короче 6 символов' });
        const user = await User.findById(req.user.id);
        if (!user) return res.status(404).json({ error: 'Пользователь не найден' });
        const valid = await bcrypt.compare(String(current || ''), user.password);
        if (!valid) return res.status(400).json({ error: 'Неверный текущий пароль' });
        user.password = await bcrypt.hash(String(next), 10);
        await user.save();
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Не удалось изменить пароль' });
    }
});

module.exports = router;
