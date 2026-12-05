// middleware/errors.js
const { recordError } = require('./metrics');
module.exports = async (ctx, next) => {
    try { await next(); }
    catch (err) {
        recordError();
        const status = err.status || 500;
        ctx.status = status;
        ctx.body = {
            error: status === 500 ? 'Внутренняя ошибка сервера' : err.message,
            status,
            details: err.details || undefined
        };
        if (status >= 500) console.error(err.stack);
    }
};