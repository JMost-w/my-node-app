// server.js
require('dotenv').config();
const Koa = require('koa');
const bodyParser = require('koa-bodyparser');

const { connect, ensureIndexes, setValidator, getDB, getClient } = require('./config/db');
const errors = require('./middleware/errors');
const { cacheMiddleware, stats: cacheStats } = require('./middleware/cache');
const { snapshot } = require('./middleware/metrics');
const dbMiddleware = require('./middleware/db');
const studentRoutes = require('./routes/studentRoutes');
const { startChangeStream } = require('./streams/changeStream');

const PORT = Number(process.env.PORT) || 3000;
const WS_PORT = Number(process.env.WS_PORT) || 3001;

(async () => {
    console.log(`Лабораторная работа №23 — группа 401`);
    console.log(`Студент: Максим Мазан Борисович\n`);

    await connect();
    await ensureIndexes();
    await setValidator();

    const db = getDB();
    startChangeStream(db, WS_PORT);

    const app = new Koa();
    app.use(errors);
    app.use(bodyParser({ jsonLimit: '2mb' }));
    app.use(cacheMiddleware());
    app.use(dbMiddleware);

    const router = new (require('@koa/router'))();
    router.use(studentRoutes(db).routes());
    router.get('/api/metrics', (ctx) => { ctx.body = snapshot(); });
    router.get('/api/cache/stats', (ctx) => { ctx.body = cacheStats(); });
    app.use(router.routes()).use(router.allowedMethods());

    app.listen(PORT, () => {
        console.log(`[INFO] Koa-сервер на порту ${PORT}`);
    });
})().catch(e => { console.error(e); process.exit(1); });