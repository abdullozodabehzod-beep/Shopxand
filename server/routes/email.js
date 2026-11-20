const express = require('express');
const router = express.Router();
const { sendOrderConfirmation } = require('../email');
const { adminOnly } = require('../middleware/auth');

// Письмо клиенту — только от имени администратора (чтобы никто не рассылал письма с вашей почты)
router.post('/order-confirmation', adminOnly, async (req, res) => {
    try {
        const { email, order } = req.body || {};
        if (!email) return res.status(400).json({ error: 'Email не указан' });
        await sendOrderConfirmation(email, order);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: 'Не удалось отправить письмо' });
    }
});

module.exports = router;
