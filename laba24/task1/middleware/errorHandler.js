// middleware/errorHandler.js
async function errorHandler(ctx, next) {
    // Заголовок группы — на всех ответах
    ctx.set('X-Group', process.env.GROUP || '401');

    try {
        await next();
    } catch (err) {
        const status = err.status || 500;

        // Дубликат email из MongoDB
        if (err.code === 11000) {
            ctx.status = 409;
            ctx.body = { error: 'Email already exists', status: 409 };
            return;
        }

        ctx.status = status;
        ctx.body = {
            error: status === 500 ? 'Internal Server Error' : err.message,
            ...(err.details ? { details: err.details } : {}),
            ...(status === 500 ? {} : { status })
        };

        if (status >= 500) console.error(err.stack);
    }
}

module.exports = errorHandler;