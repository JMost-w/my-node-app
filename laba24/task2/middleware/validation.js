// middleware/validation.js
const Joi = require('joi');

const createSchema = Joi.object({
    name: Joi.string().min(2).max(100).required(),
    email: Joi.string().email().required(),
    group_name: Joi.string().pattern(/^ББМО-\d{2}-\d{2}$/).required(),
    age: Joi.number().integer().min(16).max(100).required(),
    course: Joi.number().integer().min(1).max(4).optional()
});

const updateSchema = Joi.object({
    name: Joi.string().min(2).max(100),
    email: Joi.string().email(),
    group_name: Joi.string().pattern(/^ББМО-\d{2}-\d{2}$/),
    age: Joi.number().integer().min(16).max(100),
    course: Joi.number().integer().min(1).max(4)
}).min(1);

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

module.exports = {
    validateCreate: validateBody(createSchema),
    validateUpdate: validateBody(updateSchema)
};