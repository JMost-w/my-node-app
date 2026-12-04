// middleware/dbMiddleware.js — внедрение пула в ctx.db
const pool = require('../config/db');

module.exports = async (ctx, next) => {
    ctx.db = pool;
    await next();
};