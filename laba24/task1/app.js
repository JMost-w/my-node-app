// app.js — точка входа
require('dotenv').config();
const Koa = require('koa');
const bodyParser = require('koa-bodyparser');

const { connect } = require('./db');
const errorHandler = require('./middleware/errorHandler');
const usersRoutes = require('./routes/users');

const PORT = Number(process.env.PORT) || 3000;

(async () => {
    console.log(`Лабораторная работа №24 — группа ${process.env.GROUP || '401'}`);
    console.log(`Студент: Максим Мазан Борисович\n`);

    const db = await connect();

    const app = new Koa();

    // Глобальные middleware
    app.use(errorHandler);
    app.use(bodyParser({ jsonLimit: '1mb' }));

    // Внедрение БД в контекст
    app.use(async (ctx, next) => {
        ctx.db = db;
        await next();
    });

    // Маршруты
    app.use(usersRoutes.routes()).use(usersRoutes.allowedMethods());

    // 404
    app.use(async (ctx) => {
        ctx.status = 404;
        ctx.body = { error: 'Not Found', status: 404 };
    });

    app.listen(PORT, () => {
        console.log(`[INFO] Koa-сервер на порту ${PORT}`);
        console.log(`[INFO] Группа: ${process.env.GROUP || '401'}`);
        console.log(`[INFO] API: http://localhost:${PORT}/api/users`);
    });
})().catch(err => {
    console.error('Ошибка запуска:', err.message);
    process.exit(1);
});