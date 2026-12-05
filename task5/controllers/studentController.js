// controllers/studentController.js
const { invalidate } = require('../middleware/cache');

module.exports = (service) => ({
    async list(ctx) {
        const limit = Number(ctx.query.limit) || 10;
        const offset = Number(ctx.query.offset) || 0;
        ctx.body = await service.list({ limit, offset });
    },
    async get(ctx) {
        ctx.body = await service.findById(ctx.params.id);
    },
    async create(ctx) {
        const result = await service.create(ctx.request.body);
        invalidate('/api/students');
        ctx.status = 201;
        ctx.body = result;
    },
    async update(ctx) {
        const result = await service.update(ctx.params.id, ctx.request.body);
        invalidate('/api/students');
        ctx.body = result;
    },
    async remove(ctx) {
        const result = await service.remove(ctx.params.id);
        invalidate('/api/students');
        ctx.body = result;
    },
    async stats(ctx) {
        ctx.body = await service.stats();
    },
    async batch(ctx) {
        const result = await service.batchCreate(ctx.request.body);
        invalidate('/api/students');
        ctx.status = 201;
        ctx.body = result;
    }
});