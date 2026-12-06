require('dotenv').config();
const Koa = require('koa');
const bodyParser = require('koa-bodyparser');
const helmet = require('koa-helmet');
const cors = require('@koa/cors');
const { koaSwagger } = require('koa2-swagger-ui');
const serve = require('koa-static');
const swaggerUiAssetPath = require('swagger-ui-dist').getAbsoluteFSPath();
const WebSocket = require('ws'); // <-- ДОБАВЛЕНО

const swaggerSpec = require('./swagger');
const { connect } = require('./db');
const errorMiddleware = require('./middleware/error');
const rateLimiter = require('./middleware/rateLimiter');
const { record, prometheusFormat } = require('./middleware/metrics');
const usersRoutes = require('./routes/users');

const PORT = Number(process.env.PORT) || 3000;
const WS_PORT = Number(process.env.WS_PORT) || 3001; // <-- ДОБАВЛЕНО

(async () => {
    await connect();
    const app = new Koa();

    // ==========================================
    // ЗАПУСК WEBSOCKET-СЕРВЕРА
    // ==========================================
    const wss = new WebSocket.Server({ port: WS_PORT });
    wss.on('connection', (ws) => {
        console.log('[WS] Клиент подключен');
        ws.send(JSON.stringify({ type: 'connected', message: 'Добро пожаловать в WebSocket!' }));
    });

    // Функция для рассылки уведомлений (можно вызывать из контроллеров)
    global.wsBroadcast = (data) => {
        const msg = JSON.stringify(data);
        wss.clients.forEach((client) => {
            if (client.readyState === WebSocket.OPEN) {
                client.send(msg);
            }
        });
    };
    // ==========================================

    app.use(helmet({ contentSecurityPolicy: false }));
    app.use(cors({ origin: ['http://localhost:3000'], credentials: true }));
    app.use(bodyParser());
    app.use(errorMiddleware);

    // Swagger JSON
    app.use(async (ctx, next) => {
        if (ctx.path === '/swagger.json') {
            ctx.body = swaggerSpec;
            return;
        }
        await next();
    });

    // Health & Metrics
    app.use(async (ctx, next) => {
        if (ctx.path === '/health') {
            ctx.body = { status: 'ok', uptime: Math.floor(process.uptime()), db: 'connected' };
            return;
        }
        if (ctx.path === '/ready') {
            ctx.body = { status: 'ready' };
            return;
        }
        if (ctx.path === '/metrics') {
            ctx.set('Content-Type', 'text/plain; version=0.0.4');
            ctx.body = prometheusFormat();
            return;
        }
        await next();
    });

    // Swagger UI
    app.use(serve(swaggerUiAssetPath));
    app.use(
        koaSwagger({
            routePrefix: '/api-docs',
            swaggerOptions: { url: '/swagger.json' },
        })
    );

    // Маршруты API
    app.use(usersRoutes.routes()).use(usersRoutes.allowedMethods());

    // Metrics
    app.use(async (ctx, next) => {
        await next();
        record(ctx.method, ctx.path, ctx.status);
    });

    app.use(rateLimiter);

    app.listen(PORT, () => {
        console.log(`[INFO] Сервер на порту ${PORT}`);
        console.log(`[INFO] Swagger: http://localhost:${PORT}/api-docs`);
        console.log(`[INFO] WebSocket: ws://localhost:${WS_PORT}`);
    });
})().catch(err => {
    console.error('Ошибка запуска:', err);
    process.exit(1);
});