// controllers/userController.js
const userService = require('../services/userService');

module.exports = {
    async list(ctx) {
        const query = ctx.state.validatedQuery || ctx.query;
        const result = await userService.list(query);
        ctx.body = result;
    },
    async getById(ctx) {
        const data = await userService.getById(ctx.params.id);
        ctx.body = { data };
    },
    async create(ctx) {
        const data = await userService.create(ctx.request.body);
        
        // --- ОТПРАВЛЯЕМ WEBSOCKET-УВЕДОМЛЕНИЕ ---
        if (global.wsBroadcast) {
            global.wsBroadcast({
                type: 'user_created',
                message: `Создан новый пользователь: ${data.name}`,
                data: data
            });
        }
        // ----------------------------------------

        ctx.status = 201;
        ctx.body = { data };
    },
    async update(ctx) {
        const data = await userService.update(ctx.params.id, ctx.request.body);
        ctx.body = { data };
    },
    async delete(ctx) {
        const data = await userService.delete(ctx.params.id);
        ctx.body = { data };
    }
};