// middleware/error.js
module.exports = async (ctx, next) => {
    ctx.set('X-Group', process.env.GROUP || '401');
    try {
        await next();
    } catch (err) {
        const status = err.status || (err.code === 11000 ? 409 : 500);
        ctx.status = status;
        ctx.body = {
            error: status === 500 ? 'Internal Server Error' : err.message,
            ...(err.details ? { details: err.details } : {}),
            ...(status !== 500 ? { status } : {})
        };
        if (status >= 500) console.error(err.stack);
    }
};