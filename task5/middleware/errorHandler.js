// middleware/errorHandler.js — централизованная обработка
const { recordError } = require('./metrics');

const MYSQL_TO_HTTP = {
    ER_DUP_ENTRY: 409,
    ER_NO_REFERENCED_ROW: 400,
    ER_NO_REFERENCED_ROW_2: 400,
    ER_BAD_NULL_ERROR: 400,
    ER_PARSE_ERROR: 400,
    ECONNREFUSED: 503,
    PROTOCOL_CONNECTION_LOST: 503
};

module.exports = async (ctx, next) => {
    try {
        await next();
    } catch (err) {
        recordError();
        const status = err.status || MYSQL_TO_HTTP[err.code] || 500;
        ctx.status = status;
        ctx.body = {
            error: status === 500 ? 'Внутренняя ошибка сервера' : err.message,
            status,
            code: err.code || undefined
        };
        if (status >= 500) console.error(err.stack);
    }
};