// controllers/studentController.js
const { invalidate } = require('../middleware/cache');
const { getClient } = require('../config/db');

module.exports = (service) => ({
    async list(ctx) {
        ctx.body = await service.list({
            limit: Number(ctx.query.limit) || 10,
            offset: Number(ctx.query.offset) || 0,
            group_name: ctx.query.group_name,
            course: ctx.query.course,
            grade_min: ctx.query.grade_min,
            grade_max: ctx.query.grade_max,
            sort: ctx.query.sort,
            order: ctx.query.order
        });
    },
    async get(ctx) { ctx.body = await service.get(ctx.params.id); },
    async create(ctx) {
        const r = await service.create(ctx.request.body);
        invalidate('/api/students');
        ctx.status = 201;
        ctx.body = r;
    },
    async update(ctx) {
        const r = await service.update(ctx.params.id, ctx.request.body);
        invalidate('/api/students');
        ctx.body = r;
    },
    async remove(ctx) {
        const r = await service.remove(ctx.params.id);
        invalidate('/api/students');
        ctx.body = r;
    },
    async stats(ctx) { ctx.body = await service.stats(); },
    async search(ctx) { ctx.body = await service.search(ctx.query.q); },
    async batch(ctx) {
        const r = await service.batch(ctx.request.body, getClient());
        invalidate('/api/students');
        ctx.status = 201;
        ctx.body = r;
    }
});