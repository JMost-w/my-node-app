const Router = require('@koa/router');
const ctrl = require('../controllers/userController');
const { authMiddleware, requireOwnerOrAdmin } = require('../middleware/auth');

const router = new Router({ prefix: '/api/users' });

// Публичный (по заданию)
router.get('/', ctrl.list);

// Защищённые
router.post('/', authMiddleware, ctrl.create);
router.put('/:id', authMiddleware, requireOwnerOrAdmin, ctrl.update);
router.delete('/:id', authMiddleware, requireOwnerOrAdmin, ctrl.delete);

module.exports = router;