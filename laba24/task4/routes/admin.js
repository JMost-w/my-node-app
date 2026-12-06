const Router = require('@koa/router');
const { authMiddleware, requireRole } = require('../middleware/auth');
const User = require('../models/user');

const router = new Router({ prefix: '/api/admin' });

router.get('/users', authMiddleware, requireRole('admin'), async (ctx) => {
    const users = await User.findAll({ limit: 1000 });
    ctx.body = { data: users.data };
});

module.exports = router;