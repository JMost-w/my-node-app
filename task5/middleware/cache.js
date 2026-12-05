// middleware/cache.js — in-memory кэш на 60 секунд
const { recordCacheHit, recordCacheMiss } = require('./metrics');
const TTL_MS = 60_000;
const store = new Map();

function get(key) {
    const entry = store.get(key);
    if (!entry) return null;
    if (entry.expiresAt < Date.now()) { store.delete(key); return null; }
    return entry.data;
}

function set(key, data) {
    store.set(key, { data, expiresAt: Date.now() + TTL_MS });
}

function invalidate(prefix = '') {
    for (const key of [...store.keys()]) {
        if (key.startsWith(prefix)) store.delete(key);
    }
}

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

function stats() {
    return {
        size: store.size,
        keys: [...store.keys()]
    };
}

module.exports = { cacheMiddleware, invalidate, stats };