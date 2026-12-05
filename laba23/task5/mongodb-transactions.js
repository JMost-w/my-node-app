// mongodb-transactions.js — транзакции, Change Streams, read preference
require('dotenv').config();
const { MongoClient } = require('mongodb');

const GROUP = '401';
const STUDENT = 'Максим Мазан Борисович';
const DB_GROUP = '401';

const MONGO_URI = process.env.MONGO_URI;
const DB_NAME = process.env.MONGO_DB || 'bbmo_01_23';

function section(t) { console.log(`\n=== ${t} ===`); }
function sub(t) { console.log(`\n--- ${t} ---`); }

// ============================================================
//  MAIN
// ============================================================
(async () => {
    console.log(`Лабораторная работа №23 — группа ${GROUP}`);
    console.log(`Студент: ${STUDENT}`);

    const client = new MongoClient(MONGO_URI);
    try {
        await client.connect();
        const db = client.db(DB_NAME);
        const students = db.collection('students');

        // ============================================================
        //  1. РЕПЛИКА-СЕТ
        // ============================================================
        section('Реплика-сет');

        const hello = await db.admin().command({ hello: 1 });
        if (!hello.setName) {
            console.error('✖ MongoDB запущен БЕЗ реплика-сета!');
            console.error('  Транзакции и Change Streams не будут работать.');
            console.error('  Добавьте в mongod.conf: replication: replSetName: rs0');
            process.exitCode = 1;
            return;
        }
        console.log(`✔ Реплика-сет: ${hello.setName}`);
        console.log(`✔ Primary: ${hello.primary}`);
        const secondaries = hello.hosts.filter(h => h !== hello.primary);
        console.log(`✔ Вторичные: ${secondaries.length ? secondaries.join(', ') : 'нет (один узел)'}`);

        // ---------- Очистка ----------
        await students.drop().catch(() => {});
        await students.createIndex({ email: 1 }, { unique: true });
        console.log('✔ Коллекция students очищена, уникальный индекс на email создан');

        // ============================================================
        //  2. ТРАНЗАКЦИЯ (УСПЕХ)
        // ============================================================
        section('Транзакция (успех)');

        const session = client.startSession();
        try {
            console.log('[SESSION] Начало');
            session.startTransaction();
            console.log('[BEGIN] Транзакция начата');

            await students.insertOne({
                name: 'Иван Иванов',
                group_name: DB_GROUP,
                course: 2,
                grade: 4.5,
                email: `ivan${Date.now()}@btk.by`
            }, { session });
            console.log('[INSERT] Студент 1: Иван');

            await students.insertOne({
                name: 'Мария Петрова',
                group_name: DB_GROUP,
                course: 2,
                grade: 3.8,
                email: `maria${Date.now()}@btk.by`
            }, { session });
            console.log('[INSERT] Студент 2: Мария');

            await students.updateOne(
                { name: 'Иван Иванов' },
                { $set: { grade: 4.8 } },
                { session }
            );
            console.log('[UPDATE] Студент 1: grade=4.8');

            await session.commitTransaction();
            console.log('[COMMIT] Транзакция зафиксирована');
            console.log('✔ Данные сохранены');
        } catch (e) {
            await session.abortTransaction();
            console.error('✖ Ошибка, транзакция отменена:', e.message);
        } finally {
            await session.endSession();
        }

        // ============================================================
        //  3. ТРАНЗАКЦИЯ (ОТКАТ)
        // ============================================================
        section('Транзакция (откат)');

        const session2 = client.startSession();
        try {
            session2.startTransaction();
            console.log('[BEGIN] Транзакция начата');

            const dupEmail = `dup${Date.now()}@btk.by`;

            await students.insertOne({
                name: 'Петр Сидоров',
                group_name: DB_GROUP,
                course: 3,
                grade: 4.2,
                email: dupEmail
            }, { session: session2 });
            console.log('[INSERT] Студент 3: Петр');

            // Специально дублируем email — сработает ER_DUP_ENTRY
            await students.insertOne({
                name: 'Петр (дубликат)',
                group_name: DB_GROUP,
                course: 3,
                grade: 3.0,
                email: dupEmail
            }, { session: session2 });
            console.log('[INSERT] Студент 3 (дубликат) — не должно случиться');

            await session2.commitTransaction();
        } catch (e) {
            console.log(`[INSERT] Студент 3 (дубликат): ✖ ${e.codeName || e.message}`);
            await session2.abortTransaction();
            console.log('[ABORT] Транзакция отменена');
            console.log('✔ Данные не сохранены');
        } finally {
            await session2.endSession();
        }

        // Проверка
        const countAfterAbort = await students.countDocuments({ name: 'Петр Сидоров' });
        console.log(`\nПроверка: студентов "Петр Сидоров" в БД = ${countAfterAbort}`);
        console.log(countAfterAbort === 0
            ? '✔ Откат сработал — Петр не добавлен'
            : '✖ Ошибка: Петр сохранился несмотря на откат');

        // ============================================================
        //  4. CHANGE STREAMS
        // ============================================================
        section('Change Streams');

        const changeStream = students.watch();
        console.log('[WATCH] Отслеживание коллекции students');

        // Таймаут — 5 секунд
        const timeout = setTimeout(async () => {
            console.log('\n[WATCH] Таймаут — закрытие stream');
            await changeStream.close();
        }, 5000);

        // Обработчик событий
        const watchPromise = (async () => {
            try {
                for await (const change of changeStream) {
                    const op = change.operationType;
                    const doc = change.fullDocument || change.documentKey || {};
                    console.log(`[CHANGE] ${op}: ${JSON.stringify(doc)}`);
                }
            } catch (e) {
                if (e.name !== 'MongoAPIError' && e.name !== 'MongoServerError') {
                    console.error('ChangeStream error:', e.message);
                }
            }
        })();

        // Параллельно выполняем операции
        await new Promise(r => setTimeout(r, 500));
        console.log('--- Выполняем операции ---');

        await students.insertOne({
            name: 'Анна Смирнова',
            group_name: DB_GROUP,
            course: 1,
            grade: 4.9,
            email: `anna${Date.now()}@btk.by`
        });
        await new Promise(r => setTimeout(r, 300));

        await students.updateOne(
            { name: 'Иван Иванов' },
            { $set: { grade: 5.0 } }
        );
        await new Promise(r => setTimeout(r, 300));

        const toDelete = await students.findOne({ name: 'Анна Смирнова' });
        await students.deleteOne({ _id: toDelete._id });

        await new Promise(r => setTimeout(r, 600));
        clearTimeout(timeout);
        await changeStream.close().catch(() => {});
        await watchPromise;
        console.log('[WATCH] Stream закрыт');

        // ============================================================
        //  5. READ PREFERENCE
        // ============================================================
        section('Read Preference');

        const preferences = ['primary', 'primaryPreferred', 'secondaryPreferred', 'nearest'];
        for (const pref of preferences) {
            const t = Date.now();
            try {
                const coll = db.collection('students', { readPreference: pref });
                await coll.findOne({});
                const ms = Date.now() - t;
                console.log(`  ${pref}: ${ms} мс`);
            } catch (e) {
                console.log(`  ${pref}: ✖ ${e.message}`);
            }
        }

        console.log('\n✅ Все демонстрации завершены');
    } catch (err) {
        console.error('✖ Ошибка:', err.message);
        console.error(err.stack);
        process.exitCode = 1;
    } finally {
        await client.close();
        console.log('✖ Соединение закрыто');
    }
})();