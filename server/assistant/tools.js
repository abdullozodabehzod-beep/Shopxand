const Product = require('../models/Product');
const Order = require('../models/Order');
const Unanswered = require('../models/Unanswered');
const categories = require('./categories.json');

// ---------- Описание инструментов для модели ----------
const SEARCH_TOOL = {
    name: 'search_products',
    description: 'Поиск товаров в каталоге магазина. Используй всегда перед тем, как рекомендовать товар. Можно вызывать несколько раз с разными словами. Возвращает до 8 товаров с id, названием, ценой в сомони, наличием.',
    input_schema: {
        type: 'object',
        properties: {
            query: { type: 'string', description: 'Что ищем, 1–4 слова по-русски, например «кроссовки», «наушники», «сумка»' },
            category: { type: 'string', description: 'Раздел каталога (необязательно), например «Обувь» или «Электроника и гаджеты»' },
            min_price: { type: 'number', description: 'Минимальная цена в сомони' },
            max_price: { type: 'number', description: 'Максимальная цена в сомони' },
            sort: { type: 'string', enum: ['relevance', 'price_asc', 'price_desc', 'rating'], description: 'Сортировка' },
            limit: { type: 'integer', description: 'Сколько товаров вернуть (1–8)' }
        }
    }
};

const GET_PRODUCT_TOOL = {
    name: 'get_product',
    description: 'Подробная информация об одном товаре: описание, материал, размеры, цвета, характеристики.',
    input_schema: {
        type: 'object',
        properties: { id: { type: 'string', description: 'id товара из результатов поиска' } },
        required: ['id']
    }
};

const MY_ORDERS_TOOL = {
    name: 'my_orders',
    description: 'Последние заказы текущего покупателя (только если он вошёл в аккаунт): номер, статус, сумма, товары.',
    input_schema: { type: 'object', properties: {} }
};

const UNANSWERED_TOOL = {
    name: 'report_unanswered',
    description: 'Сообщить владельцу магазина о вопросе покупателя, на который нет ответа в базе знаний. Вызывай, когда не можешь ответить по существу.',
    input_schema: {
        type: 'object',
        properties: { question: { type: 'string', description: 'Вопрос покупателя своими словами' } },
        required: ['question']
    }
};

function toolsFor(user) {
    const list = [SEARCH_TOOL, GET_PRODUCT_TOOL, UNANSWERED_TOOL];
    if (user) list.push(MY_ORDERS_TOOL);
    return list;
}

// ---------- Каталог в памяти (обновляется раз в минуту) ----------
let cache = { at: 0, list: [] };
async function allProducts() {
    if (Date.now() - cache.at > 60 * 1000) {
        const list = await Product.find();
        cache = { at: Date.now(), list: Array.from(list) };
    }
    return cache.list;
}
function resetCache() { cache = { at: 0, list: [] }; }

const GENDER = ['женск', 'мужск', 'детск'];
const stemOf = (w) => w.slice(0, Math.max(4, w.length - 2));
const words = (text) => String(text || '').toLowerCase().replace(/[^a-zа-яё0-9\s-]/gi, ' ').split(/\s+/).filter(w => w.length >= 3);

function brief(p) {
    return {
        id: String(p._id), name: p.name, category: p.cat, price: p.price,
        oldPrice: p.oldPrice || null, rating: p.rating || 0, reviews: p.reviews || 0,
        inStock: p.inStock !== false, colors: (p.colors || []).slice(0, 8), sizes: (p.sizes || p.shoeSizes || []).slice(0, 12),
        about: String(p.desc || '').slice(0, 160)
    };
}

function categoryCats(name) {
    const q = String(name || '').toLowerCase().trim();
    if (!q) return null;
    const found = new Set();
    categories.blocks.forEach(b => {
        const titles = [b.title, ...b.cats].map(x => x.toLowerCase());
        if (titles.some(t => t.includes(q) || q.includes(t))) b.cats.forEach(c => found.add(c.toLowerCase()));
    });
    if (found.size === 0) found.add(q);
    return found;
}

async function searchProducts(input, seen) {
    const list = await allProducts();
    const cats = categoryCats(input.category);
    const min = Number.isFinite(Number(input.min_price)) && input.min_price !== undefined ? Number(input.min_price) : null;
    const max = Number.isFinite(Number(input.max_price)) && input.max_price !== undefined ? Number(input.max_price) : null;
    const tokens = words(input.query);
    const stems = tokens.map(stemOf);
    const mainStems = stems.filter(s => !GENDER.some(g => s.startsWith(g)));
    const need = mainStems.length ? mainStems : stems;

    const scored = [];
    for (const p of list) {
        if (cats && !cats.has(String(p.cat || '').toLowerCase())) continue;
        if (min !== null && p.price < min) continue;
        if (max !== null && p.price > max) continue;
        let score = 1;
        if (need.length) {
            const name = String(p.name || '').toLowerCase();
            const cat = String(p.cat || '').toLowerCase();
            const rest = (String(p.desc || '') + ' ' + (p.material || '') + ' ' + (p.style || '') + ' ' + (p.season || '')).toLowerCase();
            score = 0;
            let matched = 0;
            for (const s of need) {
                if (name.includes(s)) { score += 3; matched++; }
                else if (cat.includes(s)) { score += 2; matched++; }
                else if (rest.includes(s)) { score += 1; matched++; }
            }
            if (matched === 0) continue;
            score += matched === need.length ? 2 : 0;
        }
        scored.push({ p, score });
    }

    const sort = input.sort || 'relevance';
    if (sort === 'price_asc') scored.sort((a, b) => a.p.price - b.p.price);
    else if (sort === 'price_desc') scored.sort((a, b) => b.p.price - a.p.price);
    else if (sort === 'rating') scored.sort((a, b) => (b.p.rating || 0) - (a.p.rating || 0));
    else scored.sort((a, b) => b.score - a.score);

    const limit = Math.max(1, Math.min(8, parseInt(input.limit, 10) || 5));
    const results = scored.slice(0, limit).map(x => x.p);
    results.forEach(p => seen.set(String(p._id), p));
    return { count: scored.length, products: results.map(brief) };
}

async function getProduct(input, seen) {
    const list = await allProducts();
    const p = list.find(x => String(x._id) === String(input.id));
    if (!p) return { error: 'Товар не найден' };
    seen.set(String(p._id), p);
    return {
        ...brief(p), description: String(p.desc || '').slice(0, 600), material: p.material || '',
        season: p.season || '', style: p.style || '', shoeSizes: (p.shoeSizes || []).slice(0, 20),
        specs: (p.specs || []).slice(0, 12)
    };
}

async function myOrders(user) {
    const orders = await Order.find({ userId: String(user.id) }).sort({ date: -1 });
    return {
        orders: Array.from(orders).slice(0, 5).map(o => ({
            id: o.id, status: o.status, total: o.total, date: o.date,
            items: (o.items || []).map(i => i.name + ' x' + i.quantity)
        }))
    };
}

async function reportUnanswered(input, lang) {
    const question = String(input.question || '').trim().slice(0, 300);
    if (!question) return { ok: false };
    const norm = question.toLowerCase().replace(/\s+/g, ' ');
    const existing = await Unanswered.findOne({ norm });
    if (existing) {
        existing.count = (existing.count || 1) + 1;
        existing.lastAt = new Date();
        await existing.save();
    } else {
        await Unanswered.create({ norm, question, lang: lang || '', count: 1, lastAt: new Date() });
    }
    return { ok: true };
}

async function runTool(name, input, ctx) {
    try {
        if (name === 'search_products') return await searchProducts(input || {}, ctx.seen);
        if (name === 'get_product') return await getProduct(input || {}, ctx.seen);
        if (name === 'my_orders') return ctx.user ? await myOrders(ctx.user) : { error: 'Покупатель не вошёл в аккаунт' };
        if (name === 'report_unanswered') return await reportUnanswered(input || {}, ctx.lang);
        return { error: 'Неизвестный инструмент' };
    } catch (err) {
        console.error('assistant tool', name, err.message);
        return { error: 'Не удалось выполнить действие' };
    }
}

module.exports = { toolsFor, runTool, resetCache, categories };
