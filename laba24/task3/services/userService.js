const User = require('../models/user');

module.exports = {
    async list(opts) {
        return User.findAll(opts);
    },
    async getById(id) {
        const user = await User.findById(id);
        if (!user) { const e = new Error('User not found'); e.status = 404; throw e; }
        return user;
    },
    async create(data) {
        const existing = await User.findByEmail(data.email);
        if (existing) { const e = new Error('Email already exists'); e.status = 409; throw e; }
        return User.create(data);
    },
    async update(id, data) {
        if (data.email) {
            const existing = await User.findByEmail(data.email);
            if (existing && existing._id.toString() !== id) {
                const e = new Error('Email already exists'); e.status = 409; throw e;
            }
        }
        const user = await User.update(id, data);
        if (!user) { const e = new Error('User not found'); e.status = 404; throw e; }
        return user;
    },
    async delete(id) {
        const ok = await User.delete(id);
        if (!ok) { const e = new Error('User not found'); e.status = 404; throw e; }
        return { deleted: true, id };
    },
    async search(query) {
        if (!query || query.trim().length < 2) {
            const e = new Error('Query минимум 2 символа'); e.status = 400; throw e;
        }
        const data = await User.search(query);
        return { found: data.length, data };
    },
    async stats() {
        return User.getStats();
    }
};