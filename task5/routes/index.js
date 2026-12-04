// routes/index.js
const Router = require('@koa/router');
const { snapshot } = require('../middleware/metrics');
const cache = require('../middleware/cache');

module.exports = (db) => {
    const router = new Router();
    router.use(require('./studentRoutes')(db).routes());
    router.use(require('./groupRoutes')(db).routes());

    router.get('/api/metrics', (ctx) => { ctx.body = snapshot(); });
    router.get('/api/cache/stats', (ctx) => { ctx.body = cache.stats(); });

    return router;
};