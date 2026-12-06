// middleware/logger.js
module.exports = async (ctx, next) => {
    const start = Date.now();
    await next();
    const ms = Date.now() - start;
    const ts = new Date().toISOString().slice(0, 19).replace('T', ' ');
    console.log(`[${ts}] [HTTP] ${ctx.method} ${ctx.originalUrl} ${ctx.status} (${ms}ms)`);
};