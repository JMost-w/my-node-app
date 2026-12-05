// middleware/db.js
const { getDB } = require('../config/db');
module.exports = async (ctx, next) => {
    ctx.db = getDB();
    await next();
};