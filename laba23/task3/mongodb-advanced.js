// mongodb-advanced.js — курсоры, агрегации, индексы, текстовый поиск
require('dotenv').config();
const { MongoClient } = require('mongodb');

const GROUP = '401';
const STUDENT = 'Максим Мазан Борисович';
const DB_GROUP = '401';
const BIG_COUNT = 100_000; // 100 000 для демо (1 млн — слишком долго)

const MONGO_URI = process.env.MONGO_URI;
const DB_NAME = process.env.MONGO_DB || 'bbmo_01_23';

function section(title) { console.log(`\n=== ${title} ===`); }
function sub(title) { console.log(`\n--- ${title} ---`); }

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

        // ---------- Подготовка: 100 000 документов ----------
        section('Подготовка данных');
        console.log(`Генерация ${BIG_COUNT} документов...`);
        await students.deleteMany({});

        const groups = [DB_GROUP, '402', '403'];
        const names = ['Иван','Мария','Петр','Анна','Олег','Ольга','Дмитрий','Елена','Сергей','Татьяна'];
        const surnames = ['Иванов','Петров','Сидоров','Смирнова','Кузнецов','Попова'];

        const batch = [];
        for (let i = 0; i < BIG_COUNT; i++) {
            batch.push({
                name: `${names[i % names.length]} ${surnames[i % surnames.length]}`,
                group_name: groups[i % groups.length],
                course: (i % 4) + 1,
                grade: +(3 + Math.random() * 2).toFixed(2),
                email: `student${i}@btk.by`,
                created_at: new Date()
            });
            if (batch.length === 10000) {
                await students.insertMany(batch);
                batch.length = 0;
            }
        }
        if (batch.length) await students.insertMany(batch);
        console.log(`✔ Вставлено ${BIG_COUNT} документов`);

        // ============================================================
        //  1. КУРСОРЫ
        // ============================================================
        section('Курсоры');

        sub('Итерация через for await');
        const start1 = Date.now();
        let count1 = 0;
        let peakMem = 0;

        const cursor1 = students.find({}).batchSize(1000);
        for await (const doc of cursor1) {
            count1++;
            if (count1 % 20000 === 0) {
                const mem = process.memoryUsage().heapUsed;
                if (mem > peakMem) peakMem = mem;
            }
        }
        const elapsed1 = ((Date.now() - start1) / 1000).toFixed(2);
        console.log(`Получено ${count1} документов за ${elapsed1} сек`);
        console.log(`Пик памяти: ${Math.round(peakMem / 1024 / 1024)} МБ`);

        sub('Итерация через toArray()');
        console.log(`⚠ Загрузка ${BIG_COUNT} документов в память...`);
        try {
            const arr = await students.find({}).toArray();
            console.log(`✔ toArray() загрузил ${arr.length} документов`);
            console.log(`   Память: ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)} МБ`);
        } catch (e) {
            console.log(`✖ Ошибка: ${e.message}`);
            console.log('   toArray() грузит всё в память — опасно для больших коллекций');
        }

        // ============================================================
        //  2. АГРЕГАЦИИ
        // ============================================================
        section('Агрегации');

        sub('Средний балл по группам');
        const avgByGroup = await students.aggregate([
            { $group: { _id: '$group_name', avgGrade: { $avg: '$grade' }, count: { $sum: 1 } } },
            { $sort: { _id: 1 } }
        ]).toArray();
        for (const g of avgByGroup) {
            console.log(`  ${g._id}: ${g.avgGrade.toFixed(2)} (${g.count} студентов)`);
        }

        sub('Количество по курсам');
        const byCourse = await students.aggregate([
            { $group: { _id: '$course', count: { $sum: 1 } } },
            { $sort: { _id: 1 } }
        ]).toArray();
        for (const c of byCourse) console.log(`  ${c._id} курс: ${c.count}`);

        sub('Топ-10 студентов по оценке');
        const top10 = await students.aggregate([
            { $match: { group_name: DB_GROUP } },
            { $sort: { grade: -1 } },
            { $limit: 10 },
            { $project: { _id: 0, name: 1, group_name: 1, grade: 1 } }
        ]).toArray();
        for (const s of top10) console.log(`  ${s.name} (${s.group_name}): ${s.grade}`);

        // ============================================================
        //  3. ИНДЕКСЫ
        // ============================================================
        section('Индексы');

        // Удаляем старые индексы
        try { await students.dropIndexes(); } catch (e) {}

        await students.createIndex({ group_name: 1 });
        console.log('✔ Создан индекс: group_name_1');

        await students.createIndex({ group_name: 1, grade: -1 });
        console.log('✔ Создан составной индекс: group_name_1_grade_-1');

        await students.createIndex({ email: 1 }, { unique: true });
        console.log('✔ Создан уникальный индекс: email_1');

        // ---------- explain() ----------
        sub('explain() без индекса (group_name с хинтом на _id)');
        // Удаляем индекс group_name для чистоты эксперимента
        await students.dropIndex('group_name_1');
        const explainNoIdx = await students.find({ group_name: DB_GROUP })
            .explain('executionStats');
        const statsNoIdx = explainNoIdx.executionStats;
        console.log(`  executionTimeMillis: ${statsNoIdx.executionTimeMillis}`);
        console.log(`  totalDocsExamined: ${statsNoIdx.totalDocsExamined}`);

        // Создаём индекс обратно
        await students.createIndex({ group_name: 1 });
        const explainWithIdx = await students.find({ group_name: DB_GROUP })
            .explain('executionStats');
        const statsWithIdx = explainWithIdx.executionStats;
        console.log(`\nexplain() с индексом:`);
        console.log(`  executionTimeMillis: ${statsWithIdx.executionTimeMillis}`);
        console.log(`  totalDocsExamined: ${statsWithIdx.totalDocsExamined}`);

        const speedup = statsNoIdx.executionTimeMillis / Math.max(statsWithIdx.executionTimeMillis, 1);
        console.log(`\n✔ Ускорение в ${speedup.toFixed(1)} раз`);

        // ============================================================
        //  4. ТЕКСТОВЫЙ ПОИСК
        // ============================================================
        section('Текстовый поиск');

        await students.createIndex({ name: 'text' });
        console.log('✔ Создан текстовый индекс: name_text');

        const textResults = await students.find(
            { $text: { $search: 'Иван' } },
            { projection: { score: { $meta: 'textScore' }, name: 1, grade: 1 } }
        ).sort({ score: { $meta: 'textScore' } }).limit(5).toArray();

        console.log(`\nfind({ $text: { $search: "Иван" } }):`);
        console.log(`Найдено (топ-5): ${textResults.length}`);
        for (const r of textResults) {
            console.log(`  score=${r.score.toFixed(2)}, name="${r.name}", grade=${r.grade}`);
        }

        console.log('\n✅ Все демонстрации завершены');
    } catch (err) {
        console.error('✖ Ошибка:', err.message);
        process.exitCode = 1;
    } finally {
        await client.close();
        console.log('✖ Соединение закрыто');
    }
})();