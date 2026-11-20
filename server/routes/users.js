const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { adminOnly } = require('../middleware/auth');

// GET /api/users — список пользователей (только администратор, без паролей)
router.get('/', adminOnly, async (req, res) => {
    try {
        const users = await User.find().select('-password -cart -favorites').sort({ registeredAt: -1 });
        res.json({ users });
    } catch (err) {
        res.status(500).json({ error: 'Не удалось загрузить пользователей' });
    }
});

module.exports = router;
