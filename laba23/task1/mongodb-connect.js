// mongodb-connect.js — подключение к MongoDB, информация о сервере, heartbeat
require('dotenv').config();
const { MongoClient } = require('mongodb');

const GROUP = '401';
const STUDENT = 'Максим Мазан Борисович';

const MONGO_URI = process.env.MONGO_URI;
const DB_NAME = process.env.MONGO_DB || 'bbmo_01_23';
const HEARTBEAT_INTERVAL = Number(process.env.HEARTBEAT_INTERVAL) || 3000;

function section(title) { console.log(`\n=== ${title} ===`); }

// ---------- Объяснение ошибок подключения ----------
function explainError(err) {
    if (err.name === 'MongoServerSelectionError') {
        return 'Не удалось выбрать сервер. Проверьте, что mongod запущен и URI верный.';
    }
    if (err.name === 'MongoParseError') {
        return 'Ошибка парсинга URI. Проверьте формат: mongodb://user:pass@host:port/db';
    }
    if (err.name === 'MongoAuthenticationError' || err.code === 18) {
        return 'Неверный логин/пароль. Проверьте пользователя в MongoDB.';
    }
    if (err.message && err.message.includes('ECONNREFUSED')) {
        return `MongoDB не запущен на ${MONGO_URI}. Запустите: brew services start mongodb-community`;
    }
    return err.message;
}

// ============================================================
//  1. ПОДКЛЮЧЕНИЕ
// ============================================================
async function connectDemo() {
    section('Подключение к MongoDB');

    const client = new MongoClient(MONGO_URI, {
        serverSelectionTimeoutMS: 3000,
        // heartbeatFrequencyMS: 2000,   // по умолчанию 10 сек
    });

    try {
        await client.connect();
        console.log('✔ Подключение установлено');

        const db = client.db(DB_NAME);

        // Проверка соединения
        const pong = await db.command({ ping: 1 });
        console.log(`✔ ping: ${pong.ok === 1 ? 'OK' : 'FAIL'}`);

        // ---------- Информация о сервере ----------
        section('Информация о сервере');

        const buildInfo = await db.admin().command({ buildInfo: 1 });
        console.log(`Версия MongoDB: ${buildInfo.version}`);
        console.log(`База данных: ${DB_NAME}`);
        console.log(`Пользователь: ${MONGO_URI.match(/\/\/([^:]+):/)?.[1] || 'unknown'}`);

        // Список БД
        const dbsList = await db.admin().listDatabases();
        console.log('\nСписок БД:');
        for (const d of dbsList.databases) {
            console.log(`  - ${d.name} (${(d.sizeOnDisk / 1024).toFixed(1)} КБ)`);
        }

        // Список коллекций
        const collections = await db.listCollections().toArray();
        console.log(`\nКоллекции в ${DB_NAME}:`);
        if (collections.length === 0) {
            console.log('  (пусто — БД создана лениво)');
        } else {
            for (const c of collections) console.log(`  - ${c.name} (${c.type})`);
        }

        // ---------- HEARTBEAT ----------
        section('Heartbeat');

        let successCount = 0;
        let failCount = 0;

        // Слушаем события топологии
        client.on('serverHeartbeatSucceeded', (event) => {
            successCount++;
            console.log(`[HEARTBEAT] Успешно: ${new Date().toISOString()} (${event.duration}ms)`);
        });

        client.on('serverHeartbeatFailed', (event) => {
            failCount++;
            console.error(`[HEARTBEAT] Ошибка: ${event.failure?.message || 'unknown'}`);
        });

        // Ждём 2-3 heartbeat-цикла
        console.log(`Ожидание heartbeat (${HEARTBEAT_INTERVAL * 3}ms)...`);
        await new Promise(r => setTimeout(r, HEARTBEAT_INTERVAL * 3));

        console.log(`\n✔ Успешных heartbeat: ${successCount}`);
        console.log(`✖ Ошибок heartbeat: ${failCount}`);

        if (successCount > 0 && failCount === 0) {
            console.log('✔ Соединение стабильно');
        }

    } catch (err) {
        console.error(`✖ Ошибка подключения: ${explainError(err)}`);
        process.exitCode = 1;
    } finally {
        await client.close();
        console.log('✖ Соединение закрыто');
    }
}

// ============================================================
//  2. ДЕМОНСТРАЦИЯ ОШИБКИ (неверный URI)
// ============================================================
async function errorDemo() {
    section('Демонстрация ошибки (неверный пароль)');

    const badUri = MONGO_URI.replace(/:\/\/([^:]+):[^@]+@/, '://$1:wrong_password@');
    const client = new MongoClient(badUri, { serverSelectionTimeoutMS: 3000 });

    try {
        await client.connect();
        // Принудительно проверяем — ping
        await client.db(DB_NAME).command({ ping: 1 });
        console.log('✔ Подключение с неверным паролем (не должно случиться)');
    } catch (err) {
        console.error(`✖ Ожидаемая ошибка: ${explainError(err)}`);
    } finally {
        await client.close().catch(() => {});
    }
}

// ============================================================
//  MAIN
// ============================================================
(async () => {
    console.log(`Лабораторная работа №23 — группа ${GROUP}`);
    console.log(`Студент: ${STUDENT}`);

    if (!MONGO_URI) {
        console.error('✖ MONGO_URI не задан в .env');
        process.exit(1);
    }

    await connectDemo();
    await errorDemo();

    console.log('\n✅ Демонстрация завершена');
})();