const userService = require('../services/userService');

module.exports = {
    async list(ctx) {
        // Берем валидированные параметры из ctx.state (их туда положил Joi)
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
        ctx.status = 201;
        ctx.body = { data };
    },
    async search(ctx) {
        const query = ctx.state.validatedQuery || ctx.query;
        const result = await userService.search(query.q || query.search);
        ctx.body = result;
    },
    async stats(ctx) {
        const data = await userService.stats();
        ctx.body = data;
    },
    async exportCSV(ctx) {
        const query = ctx.state.validatedQuery || ctx.query;
        const result = await userService.list({ ...query, limit: 10000 });
        
        const headers = ['_id', 'name', 'email', 'group_name', 'age', 'course'];
        const escape = (v) => {
            const s = String(v ?? '');
            return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
        };
        
        const lines = [headers.join(',')];
        for (const row of result.data) {
            lines.push(headers.map(h => escape(row[h])).join(','));
        }
        
        ctx.set('Content-Type', 'text/csv; charset=utf-8');
        ctx.set('Content-Disposition', 'attachment; filename="users.csv"');
        ctx.body = lines.join('\n');
    }
};