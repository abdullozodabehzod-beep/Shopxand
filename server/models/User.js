const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: String,
    phone: String,
    email: String,
    password: String,
    registeredAt: { type: Date, default: Date.now },
    // Корзина и избранное хранятся в аккаунте, чтобы не пропадали
    cart: { type: [mongoose.Schema.Types.Mixed], default: [] },
    favorites: { type: [mongoose.Schema.Types.Mixed], default: [] }
});

module.exports = mongoose.model('User', userSchema);
