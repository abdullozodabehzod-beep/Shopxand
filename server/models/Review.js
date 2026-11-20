const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
    productId: { type: String, index: true },
    userId: String,
    name: { type: String, default: 'Гость' },
    rating: { type: Number, min: 1, max: 5 },
    text: { type: String, default: '' },
    photo: { type: String, default: '' },
    status: { type: String, default: 'approved' },
    date: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Review', reviewSchema);
