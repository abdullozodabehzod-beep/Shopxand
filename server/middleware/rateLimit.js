// Простое ограничение числа запросов с одного адреса (без внешних библиотек)
function rateLimit({ windowMs, max, message }) {
    const hits = new Map();
    setInterval(() => {
        const now = Date.now();
        for (const [key, list] of hits) {
            const fresh = list.filter(t => now - t < windowMs);
            if (fresh.length) hits.set(key, fresh); else hits.delete(key);
        }
    }, Math.max(windowMs, 60 * 1000)).unref();

    return function (req, res, next) {
        const key = req.ip || 'unknown';
        const now = Date.now();
        const list = (hits.get(key) || []).filter(t => now - t < windowMs);
        if (list.length >= max) {
            return res.status(429).json({ error: message || 'Слишком много запросов. Попробуйте позже.' });
        }
        list.push(now);
        hits.set(key, list);
        next();
    };
}

module.exports = rateLimit;
