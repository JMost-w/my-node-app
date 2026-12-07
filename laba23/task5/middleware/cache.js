// middleware/cache.js
const { recordCacheHit, recordCacheMiss } = require('./metrics');
const TTL = 60_000;
const store = new Map();

function get(key) {
    const e = store.get(key);
    if (!e) return null;
    if (e.expiresAt < Date.now()) { store.delete(key); return null; }
    return e.data;
}
function set(key, data) { store.set(key, { data, expiresAt: Date.now() + TTL }); }
function invalidate(prefix = '') {
    for (const key of [...store.keys()]) if (key.startsWith(prefix)) store.delete(key);
}
function stats() { return { size: store.size, keys: [...store.keys()] }; }

function cacheMiddleware() {
    return async (ctx, next) => {
        if (ctx.method !== 'GET') return next();
        const key = ctx.originalUrl;
        const cached = get(key);
        if (cached) {
            recordCacheHit();
            ctx.set('X-Cache', 'HIT');
            ctx.body = cached;
            return;
        }
        recordCacheMiss();
        ctx.set('X-Cache', 'MISS');
        await next();
        if (ctx.status === 200 && ctx.body) set(key, ctx.body);
    };
}

module.exports = { cacheMiddleware, invalidate, stats };