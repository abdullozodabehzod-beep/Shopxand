const mongoose = require('mongoose');

// Загруженные фото товаров хранятся в базе, чтобы не пропадали при перезапуске сервера
const uploadSchema = new mongoose.Schema({
    name: { type: String, unique: true },
    mime: String,
    data: Buffer,
    date: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Upload', uploadSchema);
