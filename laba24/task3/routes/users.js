const Router = require('@koa/router');
const ctrl = require('../controllers/userController');
const {
    validateListQuery,
    validateSearchQuery,
    validateCreate
} = require('../middleware/validation');

const router = new Router({ prefix: '/api/users' });

// 1. Сначала конкретные пути (search, stats, export)
router.get('/search', validateSearchQuery, ctrl.search);
router.get('/stats', ctrl.stats);
router.get('/export', ctrl.exportCSV);

// 2. Потом корневой список
router.get('/', validateListQuery, ctrl.list);

// 3. В самом конце — динамический параметр
router.get('/:id', ctrl.getById);

// 4. Остальные методы
router.post('/', validateCreate, ctrl.create);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.delete);

module.exports = router;