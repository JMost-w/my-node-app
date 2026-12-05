// middleware/logger.js — логирование SQL-запросов
const { recordQuery } = require('./metrics');
const GROUP = '401';

async function loggedQuery(db, sql, params = []) {
    const start = Date.now();
    try {
        const result = await db.query(sql, params);
        const ms = Date.now() - start;
        recordQuery(ms);
        const shortSql = sql.replace(/\s+/g, ' ').trim().slice(0, 80);
        console.log(`[${new Date().toISOString().slice(0, 19).replace('T', ' ')}] [${GROUP}] ${shortSql} (${ms}ms)`);
        return result;
    } catch (e) {
        recordQuery(Date.now() - start);
        console.error(`[SQL ERROR] ${e.code}: ${sql.slice(0, 80)}`);
        throw e;
    }
}

module.exports = { loggedQuery };