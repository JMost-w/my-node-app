const Router = require('@koa/router');
const ctrl = require('../controllers/authController');
const { authMiddleware } = require('../middleware/auth');

const router = new Router({ prefix: '/api/auth' });

router.post('/register', ctrl.register);
router.post('/login', ctrl.login);
router.post('/refresh', ctrl.refresh);
router.post('/logout', authMiddleware, ctrl.logout);

module.exports = router;