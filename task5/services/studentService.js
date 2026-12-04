// services/studentService.js — бизнес-логика
const { loggedQuery } = require('../middleware/logger');
const { validate } = require('../models/student');

module.exports = (db) => ({
    async list({ limit = 10, offset = 0 } = {}) {
        const [countRows] = await loggedQuery(db, 'SELECT COUNT(*) AS total FROM students');
        const total = countRows[0].total;
        const [rows] = await loggedQuery(db,
            'SELECT * FROM students ORDER BY id LIMIT ? OFFSET ?',
            [Number(limit), Number(offset)]
        );
        return {
            data: rows,
            pagination: {
                total, limit: Number(limit), offset: Number(offset),
                pages: Math.ceil(total / limit)
            }
        };
    },

    async findById(id) {
        const [rows] = await loggedQuery(db, 'SELECT * FROM students WHERE id = ?', [id]);
        if (!rows.length) {
            const e = new Error(`Студент с ID=${id} не найден`);
            e.status = 404;
            throw e;
        }
        return rows[0];
    },

    async create(data) {
        const errors = validate(data);
        if (errors.length) {
            const e = new Error(errors.join('; '));
            e.status = 400;
            throw e;
        }
        const [result] = await loggedQuery(db,
            'INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)',
            [data.name.trim(), data.group_name, data.course, data.grade ?? null]
        );
        return { id: result.insertId, ...data };
    },

    async update(id, data) {
        const errors = validate(data, { partial: true });
        if (errors.length) {
            const e = new Error(errors.join('; '));
            e.status = 400;
            throw e;
        }
        const fields = [];
        const params = [];
        for (const key of ['name', 'group_name', 'course', 'grade']) {
            if (data[key] !== undefined) { fields.push(`${key} = ?`); params.push(data[key]); }
        }
        if (!fields.length) { const e = new Error('Нет полей для обновления'); e.status = 400; throw e; }
        params.push(id);
        const [result] = await loggedQuery(db, `UPDATE students SET ${fields.join(', ')} WHERE id = ?`, params);
        if (result.affectedRows === 0) { const e = new Error('Студент не найден'); e.status = 404; throw e; }
        return this.findById(id);
    },

    async remove(id) {
        const [result] = await loggedQuery(db, 'DELETE FROM students WHERE id = ?', [id]);
        if (result.affectedRows === 0) { const e = new Error('Студент не найден'); e.status = 404; throw e; }
        return { deleted: true, id };
    },

    async stats() {
        const [[total]] = await loggedQuery(db, 'SELECT COUNT(*) AS total FROM students');
        const [[agg]] = await loggedQuery(db, 'SELECT AVG(grade) AS avg, MIN(grade) AS min, MAX(grade) AS max FROM students');
        const [byGroup] = await loggedQuery(db, 'SELECT group_name, COUNT(*) AS count FROM students GROUP BY group_name');
        const [byCourse] = await loggedQuery(db, 'SELECT course, COUNT(*) AS count FROM students GROUP BY course');
        return {
            total: total.total,
            averageGrade: agg.avg ? +Number(agg.avg).toFixed(2) : null,
            minGrade: agg.min !== null ? Number(agg.min) : null,
            maxGrade: agg.max !== null ? Number(agg.max) : null,
            byGroup: Object.fromEntries(byGroup.map(r => [r.group_name, r.count])),
            byCourse: Object.fromEntries(byCourse.map(r => [r.course, r.count]))
        };
    },

    // ---------- ТРАНЗАКЦИЯ ----------
    async batchCreate(students) {
        if (!Array.isArray(students) || students.length === 0) {
            const e = new Error('Массив студентов пуст'); e.status = 400; throw e;
        }
        const conn = await db.getConnection();
        try {
            await conn.beginTransaction();
            console.log('[SQL] BEGIN TRANSACTION');

            const ids = [];
            for (const s of students) {
                const errors = validate(s);
                if (errors.length) {
                    const e = new Error(errors.join('; '));
                    e.status = 400;
                    throw e;
                }
                const [r] = await conn.query(
                    'INSERT INTO students (name, group_name, course, grade) VALUES (?, ?, ?, ?)',
                    [s.name.trim(), s.group_name, s.course, s.grade ?? null]
                );
                ids.push(r.insertId);
            }
            await conn.commit();
            console.log('[SQL] COMMIT');
            return { created: ids.length, ids, transaction: 'committed' };
        } catch (e) {
            await conn.rollback();
            console.log('[SQL] ROLLBACK');
            throw e;
        } finally {
            conn.release();
        }
    }
});