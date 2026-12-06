// routes/users.js
const Router = require('@koa/router');
const ctrl = require('../controllers/userController');
const { validateCreate, validateUpdate } = require('../middleware/validation');

const router = new Router({ prefix: '/api/users' });

router.get('/', ctrl.list);
router.get('/:id', ctrl.getById);
router.post('/', validateCreate, ctrl.create);
router.put('/:id', validateUpdate, ctrl.update);
router.delete('/:id', ctrl.delete);

module.exports = router;