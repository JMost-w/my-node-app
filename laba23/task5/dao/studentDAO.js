// dao/studentDAO.js
const { ObjectId } = require('mongodb');
const { validate } = require('../models/student');
const { recordQuery } = require('../middleware/metrics');

class StudentDAO {
    constructor(db) { this.db = db; this.col = db.collection('students'); }

    async _timed(fn) {
        const t = Date.now();
        try { return await fn(); }
        finally { recordQuery(Date.now() - t); }
    }

    async create(data) {
        const errors = validate(data);
        if (errors.length) {
            const e = new Error('Невалидные данные'); e.status = 400; e.details = errors;
            throw e;
        }
        const doc = {
            ...data,
            grade: data.grade ?? null,
            created_at: new Date()
        };
        return this._timed(async () => {
            const r = await this.col.insertOne(doc);
            return { _id: r.insertedId, ...doc };
        });
    }

    async findById(id) {
        if (!ObjectId.isValid(id)) { const e = new Error('Неверный ID'); e.status = 400; throw e; }
        return this._timed(async () => {
            const doc = await this.col.findOne({ _id: new ObjectId(id) });
            if (!doc) { const e = new Error('Студент не найден'); e.status = 404; throw e; }
            return doc;
        });
    }

    async findAll(options = {}) {
        const { limit = 10, offset = 0, group_name, course, grade_min, grade_max, sort = 'name', order = 'asc' } = options;
        const filter = {};
        if (group_name) filter.group_name = group_name;
        if (course !== undefined) filter.course = Number(course);
        if (grade_min !== undefined || grade_max !== undefined) {
            filter.grade = {};
            if (grade_min !== undefined) filter.grade.$gte = Number(grade_min);
            if (grade_max !== undefined) filter.grade.$lte = Number(grade_max);
        }
        const allowedSort = ['name', 'grade', 'course', 'created_at', '_id'];
        const sortField = allowedSort.includes(sort) ? sort : 'name';
        const sortOrder = order === 'desc' ? -1 : 1;

        return this._timed(async () => {
            const total = await this.col.countDocuments(filter);
            const data = await this.col.find(filter)
                .sort({ [sortField]: sortOrder })
                .skip(Number(offset)).limit(Number(limit)).toArray();
            return {
                data,
                pagination: { total, limit: Number(limit), offset: Number(offset) }
            };
        });
    }

    async update(id, data) {
        if (!ObjectId.isValid(id)) { const e = new Error('Неверный ID'); e.status = 400; throw e; }
        const errors = validate(data, { partial: true });
        if (errors.length) {
            const e = new Error('Невалидные данные'); e.status = 400; e.details = errors; throw e;
        }
        return this._timed(async () => {
            const r = await this.col.updateOne(
                { _id: new ObjectId(id) },
                { $set: { ...data, updated_at: new Date() } }
            );
            if (r.matchedCount === 0) { const e = new Error('Не найден'); e.status = 404; throw e; }
            return this.findById(id);
        });
    }

    async delete(id) {
        if (!ObjectId.isValid(id)) { const e = new Error('Неверный ID'); e.status = 400; throw e; }
        return this._timed(async () => {
            const r = await this.col.deleteOne({ _id: new ObjectId(id) });
            if (r.deletedCount === 0) { const e = new Error('Не найден'); e.status = 404; throw e; }
            return { deleted: true, id };
        });
    }

    async search(query, { limit = 20 } = {}) {
        if (!query || query.trim().length < 2) {
            const e = new Error('Запрос минимум 2 символа'); e.status = 400; throw e;
        }
        return this._timed(async () => {
            const data = await this.col.find(
                { $text: { $search: query } },
                { projection: { score: { $meta: 'textScore' }, name: 1, group_name: 1, grade: 1 } }
            ).sort({ score: { $meta: 'textScore' } }).limit(limit).toArray();
            return { found: data.length, data };
        });
    }

    async getStats() {
        return this._timed(async () => {
            const [[total]] = await this.col.aggregate([
                { $group: { _id: null, count: { $sum: 1 }, avg: { $avg: '$grade' } } }
            ]).toArray().then(r => [r]);
            const byGroup = await this.col.aggregate([
                { $group: { _id: '$group_name', count: { $sum: 1 } } }
            ]).toArray();
            const byCourse = await this.col.aggregate([
                { $group: { _id: '$course', count: { $sum: 1 } } },
                { $sort: { _id: 1 } }
            ]).toArray();
            return {
                total: total?.count || 0,
                averageGrade: total?.avg ? +total.avg.toFixed(2) : null,
                byGroup: Object.fromEntries(byGroup.map(g => [g._id, g.count])),
                byCourse: Object.fromEntries(byCourse.map(c => [c._id, c.count]))
            };
        });
    }

    async batchCreate(docs, client) {
        if (!Array.isArray(docs) || docs.length === 0) {
            const e = new Error('Массив пуст'); e.status = 400; throw e;
        }
        for (let i = 0; i < docs.length; i++) {
            const errors = validate(docs[i]);
            if (errors.length) {
                const e = new Error(`Документ ${i + 1}: ${errors.join('; ')}`);
                e.status = 400; throw e;
            }
        }
        const session = client.startSession();
        try {
            session.startTransaction();
            const prepared = docs.map(d => ({ ...d, grade: d.grade ?? null, created_at: new Date() }));
            console.log('[SQL] BEGIN TRANSACTION');
            const r = await this.col.insertMany(prepared, { session });
            await session.commitTransaction();
            console.log('[SQL] COMMIT');
            return { inserted: Object.keys(r.insertedIds).length, ids: Object.values(r.insertedIds), transaction: 'committed' };
        } catch (e) {
            await session.abortTransaction();
            console.log('[SQL] ROLLBACK');
            throw e;
        } finally {
            await session.endSession();
        }
    }
}

module.exports = StudentDAO;