// routes/groupRoutes.js
const Router = require('@koa/router');
const groupService = require('../services/groupService');
const groupController = require('../controllers/groupController');

module.exports = (db) => {
    const router = new Router({ prefix: '/api/groups' });
    const service = groupService(db);
    const ctrl = groupController(service);

    router.get('/', ctrl.list);
    router.post('/', ctrl.create);
    router.get('/:id/students', ctrl.students);

    return router;
};