const mongoose = require('mongoose');

// Простые настройки магазина (например, база знаний помощника)
const settingSchema = new mongoose.Schema({
    key: { type: String, unique: true },
    value: String,
    updatedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Setting', settingSchema);
