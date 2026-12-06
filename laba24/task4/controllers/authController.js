const authService = require('../services/authService');

module.exports = {
    async register(ctx) {
        const data = await authService.register(ctx.request.body);
        ctx.status = 201;
        ctx.body = { data: data.user, accessToken: data.accessToken, refreshToken: data.refreshToken };
    },
    async login(ctx) {
        const data = await authService.login(ctx.request.body);
        ctx.body = data;
    },
    async refresh(ctx) {
        const data = await authService.refresh(ctx.request.body.refreshToken);
        ctx.body = data;
    },
    async logout(ctx) {
        await authService.logout(ctx.user.userId);
        ctx.body = { message: 'Logged out' };
    }
};