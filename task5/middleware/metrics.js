// middleware/metrics.js — счётчики запросов
const metrics = {
    queries: 0,
    totalTime: 0,
    errors: 0,
    cacheHits: 0,
    cacheMisses: 0
};

function recordQuery(ms) {
    metrics.queries++;
    metrics.totalTime += ms;
}
function recordError() { metrics.errors++; }
function recordCacheHit() { metrics.cacheHits++; }
function recordCacheMiss() { metrics.cacheMisses++; }

function snapshot() {
    const cacheTotal = metrics.cacheHits + metrics.cacheMisses;
    return {
        queries: metrics.queries,
        avgTime: metrics.queries ? +(metrics.totalTime / metrics.queries).toFixed(2) : 0,
        errors: metrics.errors,
        cacheHitRate: cacheTotal ? +(metrics.cacheHits / cacheTotal).toFixed(2) : 0
    };
}

module.exports = { recordQuery, recordError, recordCacheHit, recordCacheMiss, snapshot };