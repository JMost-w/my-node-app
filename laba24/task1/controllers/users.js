// controllers/users.js
const { ObjectId } = require('mongodb');
const { validate } = require('../models/user');

const collection = (ctx) => ctx.db.collection('users');

module.exports = {
    // GET /api/users
    async list(ctx) {
        const data = await collection(ctx).find({}).toArray();
        ctx.body = { data };
    },

    // GET /api/users/:id
    async getById(ctx) {
        const { id } = ctx.params;
        if (!ObjectId.isValid(id)) {
            const e = new Error('Invalid ID'); e.status = 400; throw e;
        }
        const user = await collection(ctx).findOne({ _id: new ObjectId(id) });
        if (!user) {
            const e = new Error('User not found'); e.status = 404; throw e;
        }
        ctx.body = { data: user };
    },

    // POST /api/users
    async create(ctx) {
        const data = ctx.request.body || {};
        const details = validate(data);
        if (details.length) {
            const e = new Error('Validation failed');
            e.status = 400;
            e.details = details;
            throw e;
        }
        const doc = {
            name: data.name.trim(),
            email: data.email.toLowerCase().trim(),
            group_name: data.group_name,
            age: data.age,
            created_at: new Date()
        };
        const result = await collection(ctx).insertOne(doc);
        ctx.status = 201;
        ctx.body = { data: { _id: result.insertedId, ...doc } };
    },

    // PUT /api/users/:id
    async update(ctx) {
        const { id } = ctx.params;
        if (!ObjectId.isValid(id)) {
            const e = new Error('Invalid ID'); e.status = 400; throw e;
        }
        const data = ctx.request.body || {};
        const details = validate(data, { partial: true });
        if (details.length) {
            const e = new Error('Validation failed');
            e.status = 400;
            e.details = details;
            throw e;
        }
        const update = { ...data, updated_at: new Date() };
        if (update.email) update.email = update.email.toLowerCase().trim();
        if (update.name) update.name = update.name.trim();

        const result = await collection(ctx).updateOne(
            { _id: new ObjectId(id) },
            { $set: update }
        );
        if (result.matchedCount === 0) {
            const e = new Error('User not found'); e.status = 404; throw e;
        }
        const user = await collection(ctx).findOne({ _id: new ObjectId(id) });
        ctx.body = { data: user };
    },

    // DELETE /api/users/:id
    async remove(ctx) {
        const { id } = ctx.params;
        if (!ObjectId.isValid(id)) {
            const e = new Error('Invalid ID'); e.status = 400; throw e;
        }
        const result = await collection(ctx).deleteOne({ _id: new ObjectId(id) });
        if (result.deletedCount === 0) {
            const e = new Error('User not found'); e.status = 404; throw e;
        }
        ctx.body = { data: { deleted: true, id } };
    }
};