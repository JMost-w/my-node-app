// middleware/validation.js
const Joi = require('joi');

const SORT_FIELDS = ['name', 'email', 'age', 'created_at', 'group_name', 'course'];

const querySchema = Joi.object({
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(100).default(10),
    sort: Joi.string().custom((v, h) => {
        const field = v.startsWith('-') ? v.slice(1) : v;
        if (!SORT_FIELDS.includes(field)) {
            return h.error('any.invalid');
        }
        return v;
    }).default('name'),
    order: Joi.string().valid('asc', 'desc').default('asc'),
    group_name: Joi.string().pattern(/^ББМО-\d{2}-\d{2}$/),
    course: Joi.number().integer().min(1).max(4),
    age_min: Joi.number().integer().min(16).max(100),
    age_max: Joi.number().integer().min(16).max(100),
    search: Joi.string().min(2).max(100)
}).unknown(false);

const searchSchema = Joi.object({
    q: Joi.string().min(2).max(100).required()
});

function validateQuery(schema) {
    return async (ctx, next) => {
        const { error, value } = schema.validate(ctx.query || {}, {
            abortEarly: false,
            stripUnknown: true
        });
        if (error) {
            const e = new Error('Validation failed');
            e.status = 400;
            e.details = error.details.map(d => ({
                field: d.path.join('.') || d.context.key,
                message: d.message
            }));
            throw e;
        }
        // В Koa ctx.query — это getter, его нельзя перезаписать.
        // Сохраняем результат в ctx.state.
        ctx.state.validatedQuery = value;
        await next();
    };
}

function validateBody(schema) {
    return async (ctx, next) => {
        const { error, value } = schema.validate(ctx.request.body || {}, {
            abortEarly: false,
            stripUnknown: true
        });
        if (error) {
            const e = new Error('Validation failed');
            e.status = 400;
            e.details = error.details.map(d => ({
                field: d.path.join('.'),
                message: d.message
            }));
            throw e;
        }
        ctx.request.body = value;
        await next();
    };
}

const createSchema = Joi.object({
    name: Joi.string().min(2).max(100).required(),
    email: Joi.string().email().required(),
    group_name: Joi.string().pattern(/^ББМО-\d{2}-\d{2}$/).required(),
    age: Joi.number().integer().min(16).max(100).required(),
    course: Joi.number().integer().min(1).max(4).optional()
});

module.exports = {
    validateListQuery: validateQuery(querySchema),
    validateSearchQuery: validateQuery(searchSchema),
    validateCreate: validateBody(createSchema)
};