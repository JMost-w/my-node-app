// controllers/groupController.js
module.exports = (service) => ({
    async list(ctx) { ctx.body = await service.list(); },
    async create(ctx) {
        ctx.status = 201;
        ctx.body = await service.create(ctx.request.body);
    },
    async students(ctx) { ctx.body = await service.students(ctx.params.id); }
});