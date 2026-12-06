const { ObjectId } = require('mongodb');
const { getDB } = require('../db');

class User {
    static get collection() { return getDB().collection('users'); }

    static async findById(id) {
        if (!ObjectId.isValid(id)) return null;
        return this.collection.findOne({ _id: new ObjectId(id) });
    }

    static async findByEmail(email) {
        return this.collection.findOne({ email: email.toLowerCase() });
    }

    static async create(data) {
        const doc = {
            name: data.name,
            email: data.email.toLowerCase(),
            passwordHash: data.passwordHash,
            role: data.role || 'user',
            group_name: data.group_name || 'ББМО-01-23',
            age: data.age || null,
            course: data.course || null,
            refreshToken: null,
            created_at: new Date()
        };
        const result = await this.collection.insertOne(doc);
        return { _id: result.insertedId, ...doc };
    }

    static async update(id, data) {
        if (!ObjectId.isValid(id)) return null;
        const result = await this.collection.updateOne(
            { _id: new ObjectId(id) },
            { $set: { ...data, updated_at: new Date() } }
        );
        if (result.matchedCount === 0) return null;
        return this.findById(id);
    }

    static async delete(id) {
        if (!ObjectId.isValid(id)) return false;
        const result = await this.collection.deleteOne({ _id: new ObjectId(id) });
        return result.deletedCount > 0;
    }

    static async findAll({ page = 1, limit = 10, ...filters } = {}) {
        const filter = {};
        if (filters.group_name) filter.group_name = filters.group_name;
        if (filters.course) filter.course = Number(filters.course);

        const p = Number(page);
        const l = Number(limit);
        const total = await this.collection.countDocuments(filter);
        const data = await this.collection.find(filter, { projection: { passwordHash: 0, refreshToken: 0 } })
            .skip((p - 1) * l).limit(l).toArray();

        return { data, pagination: { total, page: p, limit: l, pages: Math.ceil(total / l) } };
    }
}

module.exports = User;