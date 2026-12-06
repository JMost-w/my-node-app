// models/user.js — работа с MongoDB, никакой бизнес-логики
const { ObjectId } = require('mongodb');
const { getDB } = require('../db');

class User {
    static get collection() {
        return getDB().collection('users');
    }

    static async findAll() {
        return this.collection.find({}).toArray();
    }

    static async findById(id) {
        if (!ObjectId.isValid(id)) return null;
        return this.collection.findOne({ _id: new ObjectId(id) });
    }

    static async findByEmail(email) {
        return this.collection.findOne({ email: email.toLowerCase() });
    }

    static async create(data) {
        const doc = {
            name: data.name.trim(),
            email: data.email.toLowerCase().trim(),
            group_name: data.group_name,
            age: data.age,
            course: data.course || null,
            created_at: new Date()
        };
        const result = await this.collection.insertOne(doc);
        return { _id: result.insertedId, ...doc };
    }

    static async update(id, data) {
        if (!ObjectId.isValid(id)) return null;
        const update = { ...data, updated_at: new Date() };
        if (update.email) update.email = update.email.toLowerCase().trim();
        if (update.name) update.name = update.name.trim();
        const result = await this.collection.updateOne(
            { _id: new ObjectId(id) },
            { $set: update }
        );
        if (result.matchedCount === 0) return null;
        return this.findById(id);
    }

    static async delete(id) {
        if (!ObjectId.isValid(id)) return false;
        const result = await this.collection.deleteOne({ _id: new ObjectId(id) });
        return result.deletedCount > 0;
    }
}

module.exports = User;