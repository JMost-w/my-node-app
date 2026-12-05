// server.js — точка входа
require('dotenv').config();
const Koa = require('koa');
const bodyParser = require('koa-bodyparser');

const dbMiddleware = require('./middleware/dbMiddleware');
const errorHandler = require('./middleware/errorHandler');
const { cacheMiddleware } = require('./middleware/cache');
const routes = require('./routes');

const app = new Koa();

app.use(errorHandler);
app.use(bodyParser({ jsonLimit: '1mb' }));
app.use(cacheMiddleware());
app.use(dbMiddleware);

const router = routes(require('./config/db'));
app.use(router.routes()).use(router.allowedMethods());

const PORT = Number(process.env.PORT) || 3000;
app.listen(PORT, () => {
    console.log(`[INFO] Koa-сервер запущен на порту ${PORT}`);
    console.log(`[INFO] Группа: 401`);
    console.log(`[INFO] Студент: Максим Мазан Борисович`);
});