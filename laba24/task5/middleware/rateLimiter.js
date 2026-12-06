const hits = new Map();
const WINDOW = 60_000;
const MAX = 100;

setInterval(() => {
    const now = Date.now();
    for (const [ip, entry] of hits) {
        if (entry.resetAt <= now) hits.delete(ip);
    }
}, WINDOW).unref();

module.exports = async (ctx, next) => {
    const ip = ctx.ip || 'unknown';
    const now = Date.now();
    let entry = hits.get(ip);
    if (!entry || entry.resetAt <= now) {
        entry = { count: 0, resetAt: now + WINDOW };
        hits.set(ip, entry);
    }
    entry.count++;

    if (entry.count > MAX) {
        ctx.status = 429;
        ctx.body = { error: 'Too Many Requests', status: 429 };
        return;
    }
    await next();
};