const mongoose = require('mongoose');

// Вопросы покупателей, на которые помощник не нашёл ответа в базе знаний
const unansweredSchema = new mongoose.Schema({
    norm: { type: String, unique: true },
    question: String,
    lang: String,
    count: { type: Number, default: 1 },
    lastAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Unanswered', unansweredSchema);
