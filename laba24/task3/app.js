// app.js
require('dotenv').config();
const Koa = require('koa');
const bodyParser = require('koa-bodyparser');

const { connect } = require('./db');
const errorMiddleware = require('./middleware/error');
const loggerMiddleware = require('./middleware/logger');
const dbMiddleware = require('./middleware/db');
const usersRoutes = require('./routes/users');

const PORT = Number(process.env.PORT) || 3000;

(async () => {
    console.log(`Лабораторная работа №24 — группа ${process.env.GROUP || '401'}`);
    console.log(`Студент: Максим Мазан Борисович\n`);

    const db = await connect();
    // Текстовый индекс для поиска
    await db.collection('users').createIndex({ name: 'text', email: 'text' });
    console.log('[INFO] Текстовый индекс создан: name_text_email_text');

    const app = new Koa();
    app.use(errorMiddleware);
    app.use(loggerMiddleware);
    app.use(bodyParser({ jsonLimit: '1mb' }));
    app.use(dbMiddleware);

    app.use(usersRoutes.routes()).use(usersRoutes.allowedMethods());

    app.use(async (ctx) => {
        ctx.status = 404;
        ctx.body = { error: 'Not Found', status: 404 };
    });

    app.listen(PORT, () => {
        console.log(`[INFO] Koa-сервер на порту ${PORT}`);
    });
})().catch(err => {
    console.error('Ошибка запуска:', err.message);
    process.exit(1);
});