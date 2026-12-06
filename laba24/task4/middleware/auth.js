const jwt = require('jsonwebtoken');
// Секрет по умолчанию совпадает с тем, что в authService.js
const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'access_secret_change_me';

module.exports = {
    // Проверка JWT
    authMiddleware: async (ctx, next) => {
        const header = ctx.headers.authorization;
        if (!header || !header.startsWith('Bearer ')) {
            const e = new Error('Unauthorized'); 
            e.status = 401; 
            throw e;
        }
        
        const token = header.slice(7);
        try {
            const payload = jwt.verify(token, ACCESS_SECRET);
            ctx.user = payload;
            await next();
        } catch (err) {
            // Временный лог для отладки в консоли сервера
            console.error('JWT Verification Error:', err.message);
            
            const e = new Error(err.name === 'TokenExpiredError' ? 'Token expired, please refresh' : 'Invalid token');
            e.status = 401;
            throw e;
        }
    },

    // Проверка роли (выдаст 403, если роль не совпадает)
    requireRole: (role) => async (ctx, next) => {
        if (!ctx.user || ctx.user.role !== role) {
            const e = new Error(`Forbidden: ${role} role required`);
            e.status = 403;
            throw e;
        }
        await next();
    },

    // Проверка владельца или админа
    requireOwnerOrAdmin: async (ctx, next) => {
        if (ctx.user.role === 'admin' || ctx.user.userId === ctx.params.id) {
            await next();
        } else {
            const e = new Error('Forbidden: owner or admin required');
            e.status = 403;
            throw e;
        }
    }
};