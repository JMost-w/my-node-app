// middleware/error.js
const pino = require('pino');
const logger = pino({ level: process.env.LOG_LEVEL || 'info' });

module.exports = async (ctx, next) => {
    const start = Date.now();
    try {
        await next();
    } catch (err) {
        const status = err.status || 500;
        ctx.status = status;
        ctx.body = { error: status === 500 ? 'Internal Server Error' : err.message, status };
        if (status >= 500) logger.error({ err }, 'Unhandled error');
    } finally {
        logger.info({
            method: ctx.method,
            url: ctx.originalUrl,
            status: ctx.status,
            ms: Date.now() - start
        });
    }
};