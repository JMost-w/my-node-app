// mongodb-crud.js — CRUD-операции с коллекцией students
require('dotenv').config();
const { MongoClient } = require('mongodb');

const GROUP = '401';
const STUDENT = 'Максим Мазан Борисович';
const DB_GROUP = '401'; // группа студентов в БД

const MONGO_URI = process.env.MONGO_URI;
const DB_NAME = process.env.MONGO_DB || 'bbmo_01_23';

function section(title) { console.log(`\n=== ${title} ===`); }
function sub(title) { console.log(`\n--- ${title} ---`); }

function printDocs(docs, fields) {
    for (const d of docs) {
        const out = {};
        for (const f of fields) out[f] = d[f];
        console.log('  ' + JSON.stringify(out));
    }
}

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

        section(`Коллекция students (группа ${DB_GROUP})`);

        // ---------- Подготовка ----------
        await students.deleteMany({});
        await students.createIndex({ group_name: 1 });
        console.log('✔ Коллекция очищена, индекс по group_name создан');

        // ============================================================
        //  INSERT
        // ============================================================
        sub('INSERT');

        // insertOne
        const r1 = await students.insertOne({
            name: 'Иван Иванов',
            group_name: DB_GROUP,
            course: 2,
            grade: 4.5,
            created_at: new Date()
        });
        console.log(`✔ Вставлен: insertedId=${r1.insertedId}`);

        // insertMany
        const r2 = await students.insertMany([
            { name: 'Мария Петрова', group_name: DB_GROUP, course: 2, grade: 3.8, created_at: new Date() },
            { name: 'Петр Сидоров', group_name: DB_GROUP, course: 3, grade: 4.2, created_at: new Date() },
            { name: 'Анна Смирнова', group_name: DB_GROUP, course: 3, grade: 4.9, created_at: new Date() },
            { name: 'Олег Кузнецов', group_name: DB_GROUP, course: 1, grade: 2.8, created_at: new Date() },
            { name: 'Ольга Попова', group_name: '402', course: 2, grade: 3.5, created_at: new Date() }
        ]);
        console.log(`✔ Вставлено ${Object.keys(r2.insertedIds).length} документов: insertedIds=${JSON.stringify(Object.values(r2.insertedIds))}`);

        // ============================================================
        //  SELECT
        // ============================================================
        sub('SELECT');

        // Все документы
        const all = await students.find({}).toArray();
        console.log(`Все документы (${all.length}):`);
        printDocs(all, ['name', 'group_name', 'grade']);

        // С фильтром
        const filtered = await students.find({ group_name: DB_GROUP }).toArray();
        console.log(`\nС фильтром group_name=${DB_GROUP} (${filtered.length}):`);
        printDocs(filtered, ['name', 'group_name', 'grade']);

        // Сортировка по grade DESC
        const sorted = await students.find({ group_name: DB_GROUP })
            .sort({ grade: -1 }).toArray();
        console.log('\nСортировка по grade DESC:');
        printDocs(sorted, ['name', 'grade']);

        // Пагинация
        const paged = await students.find({ group_name: DB_GROUP })
            .sort({ grade: -1 }).limit(2).skip(1).toArray();
        console.log('\nПагинация (limit 2, skip 1):');
        printDocs(paged, ['name', 'grade']);

        // findOne по _id
        const one = await students.findOne({ _id: r1.insertedId });
        console.log('\nfindOne по _id:');
        printDocs([one], ['name', 'group_name', 'grade']);

        // Проекция
        const projected = await students.find({ group_name: DB_GROUP }, {
            projection: { name: 1, grade: 1, _id: 0 }
        }).toArray();
        console.log('\nПроекция (только name, grade):');
        printDocs(projected, ['name', 'grade']);

        // ============================================================
        //  UPDATE
        // ============================================================
        sub('UPDATE');

        // updateOne с $set
        const u1 = await students.updateOne(
            { name: 'Иван Иванов' },
            { $set: { grade: 5.0 } }
        );
        console.log(`✔ updateOne ($set grade=5.0): matchedCount=${u1.matchedCount}, modifiedCount=${u1.modifiedCount}`);

        // Повторное обновление тем же значением
        const u2 = await students.updateOne(
            { name: 'Иван Иванов' },
            { $set: { grade: 5.0 } }
        );
        console.log(`✔ Повторное updateOne: matchedCount=${u2.matchedCount}, modifiedCount=${u2.modifiedCount} (значение не изменилось)`);

        // updateMany с $inc
        const u3 = await students.updateMany(
            { group_name: DB_GROUP },
            { $inc: { course: 1 } }
        );
        console.log(`✔ updateMany ($inc course+1): matchedCount=${u3.matchedCount}, modifiedCount=${u3.modifiedCount}`);

        // $unset — удалить поле
        const u4 = await students.updateOne(
            { name: 'Олег Кузнецов' },
            { $unset: { grade: '' } }
        );
        console.log(`✔ updateOne ($unset grade): matchedCount=${u4.matchedCount}, modifiedCount=${u4.modifiedCount}`);

        // $push — добавить в массив
        await students.updateOne(
            { name: 'Мария Петрова' },
            { $push: { tags: 'отличница' } }
        );
        const maria = await students.findOne({ name: 'Мария Петрова' });
        console.log(`✔ updateOne ($push tags): tags=${JSON.stringify(maria.tags)}`);

        // ============================================================
        //  DELETE
        // ============================================================
        sub('DELETE');

        // deleteOne
        const d1 = await students.deleteOne({ name: 'Олег Кузнецов' });
        console.log(`✔ deleteOne (Олег Кузнецов): deletedCount=${d1.deletedCount}`);

        // deleteMany
        const d2 = await students.deleteMany({ grade: { $lt: 4.0 } });
        console.log(`✔ deleteMany (grade < 4.0): deletedCount=${d2.deletedCount}`);

        // ============================================================
        //  Итог
        // ============================================================
        sub('Итоговое состояние');
        const finalDocs = await students.find({}).toArray();
        console.log(`Всего документов: ${finalDocs.length}`);
        printDocs(finalDocs, ['name', 'group_name', 'course', 'grade']);

        console.log('\n✅ Все операции выполнены');
    } catch (err) {
        console.error('✖ Ошибка:', err.message);
        process.exitCode = 1;
    } finally {
        await client.close();
        console.log('✖ Соединение закрыто');
    }
})();