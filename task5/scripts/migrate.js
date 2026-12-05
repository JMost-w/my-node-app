// scripts/migrate.js — миграции
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const MIGRATIONS_DIR = path.join(__dirname, '..', 'migrations');

const config = {
    host: process.env.DB_HOST, port: Number(process.env.DB_PORT),
    user: process.env.DB_USER, password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME, multipleStatements: true,
    allowPublicKeyRetrieval: true
};

async function up() {
    const conn = await mysql.createConnection(config);
    try {
        await conn.query(`
            CREATE TABLE IF NOT EXISTS migrations (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) UNIQUE NOT NULL,
                applied_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);
        const [applied] = await conn.query('SELECT name FROM migrations');
        const appliedNames = new Set(applied.map(r => r.name));
        const files = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql')).sort();

        let count = 0;
        for (const file of files) {
            if (appliedNames.has(file)) continue;
            const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
            await conn.query(sql);
            await conn.query('INSERT INTO migrations (name) VALUES (?)', [file]);
            console.log(`✔ Применена: ${file}`);
            count++;
        }
        console.log(`[INFO] Миграции применены: ${count}`);
    } finally { await conn.end(); }
}

async function down() {
    const conn = await mysql.createConnection(config);
    try {
        const [rows] = await conn.query('SELECT name FROM migrations ORDER BY id DESC LIMIT 1');
        if (!rows.length) { console.log('Нет миграций для отката'); return; }
        const last = rows[0].name;
        console.log(`Откат: ${last} (удаление таблиц students, groups)`);
        await conn.query('DROP TABLE IF EXISTS students');
        // Экранируем имя таблицы обратными кавычками
        await conn.query('DROP TABLE IF EXISTS `groups`');
        await conn.query('DELETE FROM migrations WHERE name = ?', [last]);
        console.log('✔ Откат выполнен');
    } finally { await conn.end(); }
}

const cmd = process.argv[2] || 'up';
(cmd === 'up' ? up() : down()).catch(e => { console.error(e); process.exit(1); });