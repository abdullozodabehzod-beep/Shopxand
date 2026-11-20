const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { JWT_SECRET, ADMIN_KEY } = require('../config');

function readUser(req) {
    const header = req.headers['authorization'];
    if (!header) return null;
    try { return jwt.verify(String(header).replace('Bearer ', ''), JWT_SECRET); }
    catch (e) { return null; }
}

// Нужен вход в аккаунт
function verifyToken(req, res, next) {
    const user = readUser(req);
    if (!user) return res.status(401).json({ error: 'Требуется авторизация' });
    req.user = user;
    next();
}

// Вход необязателен: если токен есть — узнаём пользователя
function optionalAuth(req, res, next) {
    req.user = readUser(req);
    next();
}

function sameKey(a, b) {
    const x = Buffer.from(String(a || ''));
    const y = Buffer.from(String(b || ''));
    return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// Только для администратора (ключ в заголовке x-admin-key)
function adminOnly(req, res, next) {
    if (!ADMIN_KEY) {
        return res.status(403).json({ error: 'На сервере не задан ADMIN_KEY. Добавьте его в Render → Environment.' });
    }
    if (!sameKey(req.headers['x-admin-key'], ADMIN_KEY)) {
        return res.status(403).json({ error: 'Неверный ключ администратора' });
    }
    next();
}

function isAdmin(req) {
    return !!ADMIN_KEY && sameKey(req.headers['x-admin-key'], ADMIN_KEY);
}

module.exports = { verifyToken, optionalAuth, adminOnly, isAdmin, readUser, SECRET: JWT_SECRET };
