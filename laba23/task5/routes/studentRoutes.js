// routes/studentRoutes.js
const Router = require('@koa/router');
const StudentDAO = require('../dao/studentDAO');
const studentService = require('../services/studentService');
const studentController = require('../controllers/studentController');

module.exports = (db) => {
    const router = new Router({ prefix: '/api/students' });
    const service = studentService(new StudentDAO(db));
    const ctrl = studentController(service);

    router.get('/', ctrl.list);
    router.get('/stats', ctrl.stats);
    router.get('/search', ctrl.search);
    router.get('/:id', ctrl.get);
    router.post('/', ctrl.create);
    router.post('/batch', ctrl.batch);
    router.put('/:id', ctrl.update);
    router.delete('/:id', ctrl.remove);

    return router;
};