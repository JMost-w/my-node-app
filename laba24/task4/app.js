require('dotenv').config();
const Koa = require('koa');
const bodyParser = require('koa-bodyparser');
const helmet = require('koa-helmet');
const cors = require('@koa/cors');

const { connect } = require('./db');
const errorMiddleware = require('./middleware/error');
const loggerMiddleware = require('./middleware/logger');
const dbMiddleware = require('./middleware/db');
const rateLimiter = require('./middleware/rateLimiter');

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const userRoutes = require('./routes/users');

const PORT = Number(process.env.PORT) || 3000;

(async () => {
    await connect();
    const app = new Koa();

    app.use(helmet());
    app.use(cors({ origin: ['http://localhost:3000', 'http://localhost:3001'], credentials: true }));
    app.use(rateLimiter);
    app.use(errorMiddleware);
    app.use(loggerMiddleware);
    app.use(bodyParser());
    app.use(dbMiddleware);

    app.use(authRoutes.routes()).use(authRoutes.allowedMethods());
    app.use(adminRoutes.routes()).use(adminRoutes.allowedMethods());
    app.use(userRoutes.routes()).use(userRoutes.allowedMethods());

    app.listen(PORT, () => {
        console.log(`[INFO] Koa-сервер на порту ${PORT}`);
    });
})().catch(console.error);