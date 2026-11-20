// Все настройки и секреты читаются из переменных окружения (Render → Environment).
// ВНИМАНИЕ: MONGO_URI и JWT_SECRET пока имеют временные значения «по умолчанию»,
// чтобы сайт не остановился. После смены пароля базы и установки переменных на Render
// эти значения нужно удалить из кода (см. инструкцию).

module.exports = {
    MONGO_URI: process.env.MONGO_URI ||
        'mongodb+srv://abdullozodabehzod_db_user:shopxand2024@cluster0.kbl37oo.mongodb.net/shopxand?retryWrites=true&w=majority&appName=Cluster0',
    JWT_SECRET: process.env.JWT_SECRET || 'shopxand_secret_key_2024',

    // Ключ администратора: без него админка и личные данные закрыты
    ADMIN_KEY: process.env.ADMIN_KEY || '',

    // Telegram: без токена уведомления просто не отправляются
    TELEGRAM_BOT_TOKEN: process.env.TELEGRAM_BOT_TOKEN || '',
    TELEGRAM_CHAT_ID: process.env.TELEGRAM_CHAT_ID || '',
    TELEGRAM_CHANNEL_ID: process.env.TELEGRAM_CHANNEL_ID || '',
    TELEGRAM_WEBHOOK_SECRET: process.env.TELEGRAM_WEBHOOK_SECRET || '',

    // Почта (Gmail, пароль приложения)
    EMAIL_USER: process.env.EMAIL_USER || '',
    EMAIL_PASS: process.env.EMAIL_PASS || '',
};
