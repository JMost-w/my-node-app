// services/groupService.js
const { loggedQuery } = require('../middleware/logger');

module.exports = (db) => ({
    async list() {
        const [rows] = await loggedQuery(db,
            'SELECT g.id, g.name, COUNT(s.id) AS students FROM `groups` g LEFT JOIN students s ON s.group_name = g.name GROUP BY g.id ORDER BY g.id'
        );
        return rows;
    },

    async create(data) {
        if (!data.name || data.name.trim().length < 2) {
            const e = new Error('name: минимум 2 символа'); 
            e.status = 400; 
            throw e;
        }
        const [r] = await loggedQuery(db, 'INSERT INTO `groups` (name) VALUES (?)', [data.name.trim()]);
        return { id: r.insertId, name: data.name.trim() };
    },

    async students(groupId) {
        const [rows] = await loggedQuery(db,
            'SELECT s.* FROM students s JOIN `groups` g ON g.name = s.group_name WHERE g.id = ?',
            [groupId]
        );
        return rows;
    }
});