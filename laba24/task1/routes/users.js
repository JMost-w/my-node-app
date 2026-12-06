// routes/users.js
const Router = require('@koa/router');
const ctrl = require('../controllers/users');

const router = new Router({ prefix: '/api/users' });

router.get('/', ctrl.list);
router.get('/:id', ctrl.getById);
router.post('/', ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);

module.exports = router;