const Router = require('@koa/router');
const ctrl = require('../controllers/userController');
const { authMiddleware } = require('../middleware/auth');

const router = new Router({ prefix: '/api/users' });

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: Список пользователей
 *     tags: [Users]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 10 }
 *     responses:
 *       200:
 *         description: OK
 */
router.get('/', ctrl.list);

/**
 * @swagger
 * /api/users:
 *   post:
 *     summary: Создать пользователя
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               email: { type: string }
 *     responses:
 *       201:
 *         description: Создан
 */
router.post('/', authMiddleware, ctrl.create);

module.exports = router;