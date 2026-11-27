const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const https = require('https');
const mongoose = require('mongoose');
const config = require('./config');

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = path.join(__dirname, '..');

app.set('trust proxy', 1);
app.use(cors());
app.use(express.json({ limit: '3mb' }));
app.use(express.urlencoded({ limit: '3mb', extended: true }));

// ============================================
// AUTOPING (чтобы бесплатный сервер не засыпал)
// ============================================
const SITE_URL = 'shopxand-3.onrender.com';

function keepAlive() {
    https.get('https://' + SITE_URL + '/ping', (res) => {
        console.log('Autoping:', res.statusCode);
    }).on('error', (err) => {
        console.log('Ping error:', err.message);
    });
}

setInterval(keepAlive, 14 * 60 * 1000);

app.get('/ping', (req, res) => {
    res.json({ status: 'alive', time: new Date().toISOString() });
});

// ============================================
// MongoDB
// ============================================
mongoose.connect(config.MONGO_URI)
    .then(() => console.log('MongoDB подключена'))
    .catch(err => console.error('Ошибка MongoDB:', err.message));

if (!process.env.MONGO_URI) console.warn('ВНИМАНИЕ: MONGO_URI не задан в переменных окружения, используется значение по умолчанию.');
if (!process.env.JWT_SECRET) console.warn('ВНИМАНИЕ: JWT_SECRET не задан в переменных окружения, используется значение по умолчанию.');
if (!config.ANTHROPIC_API_KEY) console.warn('ИИ-помощник выключен: не задан ANTHROPIC_API_KEY.');
if (!config.ADMIN_KEY) console.warn('ВНИМАНИЕ: ADMIN_KEY не задан — админка и заказы закрыты, пока вы его не добавите.');

// ============================================
// API
// ============================================
app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/users', require('./routes/users'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/user', require('./routes/userdata'));
app.use('/api/email', require('./routes/email'));
app.use('/api/telegram', require('./routes/telegram'));
app.use('/api/assistant', require('./routes/assistant'));

// ============================================
// Загруженные фото товаров: с диска, а если файла нет — из базы
// ============================================
const uploadsDir = path.join(__dirname, 'uploads');
app.get('/uploads/:name', async (req, res) => {
    try {
        const name = path.basename(req.params.name);
        const filePath = path.join(uploadsDir, name);
        if (fs.existsSync(filePath)) return res.sendFile(filePath);

        const Upload = require('./models/Upload');
        const file = await Upload.findOne({ name });
        if (!file) return res.sendStatus(404);
        res.set('Content-Type', file.mime || 'image/jpeg');
        res.set('Cache-Control', 'public, max-age=86400');
        res.send(file.data);
    } catch (err) {
        res.sendStatus(404);
    }
});

// ============================================
// Сайт (React) и только нужные статические файлы.
// Корень проекта больше НЕ раздаётся целиком: раньше через него можно было скачать код сервера и данные.
// ============================================
app.use(express.static(path.join(ROOT, 'shopxand-react', 'build')));
app.use('/admin', express.static(path.join(ROOT, 'admin')));
app.use('/img', express.static(path.join(ROOT, 'img')));

// Файлы подтверждения сайта для Google и Яндекса, лента товаров
app.get(/^\/(google[a-z0-9]+|yandex_[a-z0-9]+)\.html$/i, (req, res) => {
    const file = path.join(ROOT, path.basename(req.path));
    if (fs.existsSync(file)) return res.sendFile(file);
    res.sendStatus(404);
});
app.get('/feed.xml', (req, res) => {
    const file = path.join(ROOT, 'feed.xml');
    if (fs.existsSync(file)) return res.sendFile(file);
    res.sendStatus(404);
});

// ============================================
// robots.txt и sitemap
// ============================================
app.get('/robots.txt', (req, res) => {
    res.type('text/plain');
    res.send('User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /cart/\n\nSitemap: https://shopxand-3.onrender.com/sitemap.xml');
});

app.get('/sitemap.xml', (req, res) => {
    const file = path.join(ROOT, 'sitemap.xml');
    if (fs.existsSync(file)) return res.sendFile(file);
    res.sendStatus(404);
});

// ============================================
// SEO: страница товара для поисковиков
// ============================================
app.get('/product/:id', async (req, res) => {
    try {
        const Product = require('./models/Product');
        const product = await Product.findById(req.params.id);
        if (!product) return res.redirect('/');

        const userAgent = req.get('User-Agent') || '';
        const isBot = /bot|google|yandex|baidu|bing|facebook|twitter/i.test(userAgent);

        if (isBot) {
            const { renderProductPage } = require('./seo');
            const products = await Product.find().limit(20);
            res.send(renderProductPage(product, products));
        } else {
            res.sendFile(path.join(ROOT, 'shopxand-react', 'build', 'index.html'));
        }
    } catch (err) {
        res.redirect('/');
    }
});

// ============================================
// Все остальные адреса → React
// ============================================
app.get('*', (req, res) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Не найдено' });
    res.sendFile(path.join(ROOT, 'shopxand-react', 'build', 'index.html'));
});

app.listen(PORT, () => {
    console.log('ShopXand сервер на порту ' + PORT);
    setTimeout(keepAlive, 60 * 1000);
});
