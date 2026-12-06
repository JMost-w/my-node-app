const { ObjectId } = require('mongodb');
const { getDB } = require('../db');

class User {
    static get collection() {
        return getDB().collection('users');
    }

    static buildFilter({ group_name, course, age_min, age_max } = {}) {
        const filter = {};
        if (group_name) filter.group_name = group_name;
        if (course !== undefined) filter.course = Number(course);
        if (age_min !== undefined || age_max !== undefined) {
            filter.age = {};
            if (age_min !== undefined) filter.age.$gte = Number(age_min);
            if (age_max !== undefined) filter.age.$lte = Number(age_max);
        }
        return filter;
    }

    static async findAll({ page = 1, limit = 10, sort = 'name', ...filters } = {}) {
        const filter = this.buildFilter(filters);
        const p = Number(page);
        const l = Number(limit);
        const skip = (p - 1) * l;
        
        const sortField = sort.startsWith('-') ? sort.slice(1) : sort;
        const sortOrder = sort.startsWith('-') ? -1 : 1;

        const total = await this.collection.countDocuments(filter);
        const data = await this.collection.find(filter)
            .sort({ [sortField]: sortOrder })
            .skip(skip)
            .limit(l)
            .toArray();

        return {
            data,
            pagination: {
                total,
                page: p,
                limit: l,
                pages: Math.ceil(total / l)
            }
        };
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
        if (!ObjectId.isValid(id)) return null;
        const result = await this.collection.deleteOne({ _id: new ObjectId(id) });
        return result.deletedCount > 0;
    }

    static async search(query, { limit = 20 } = {}) {
        return this.collection.find(
            { $text: { $search: query } },
            { projection: { score: { $meta: 'textScore' }, name: 1, email: 1, age: 1, group_name: 1 } }
        ).sort({ score: { $meta: 'textScore' } }).limit(limit).toArray();
    }

    static async getStats() {
        const [totalAgg] = await this.collection.aggregate([
            { $group: { _id: null, total: { $sum: 1 }, avgAge: { $avg: '$age' } } }
        ]).toArray();

        const byGroup = await this.collection.aggregate([
            { $group: { _id: '$group_name', count: { $sum: 1 } } },
            { $sort: { _id: 1 } }
        ]).toArray();

        const byCourse = await this.collection.aggregate([
            { $group: { _id: '$course', count: { $sum: 1 } } },
            { $sort: { _id: 1 } }
        ]).toArray();

        return {
            total: totalAgg?.total || 0,
            averageAge: totalAgg?.avgAge ? +totalAgg.avgAge.toFixed(1) : 0,
            byGroup: Object.fromEntries(byGroup.map(g => [g._id, g.count])),
            byCourse: Object.fromEntries(byCourse.map(c => [String(c._id), c.count]))
        };
    }
}

module.exports = User;