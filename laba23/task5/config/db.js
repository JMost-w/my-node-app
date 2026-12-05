// config/db.js
const { MongoClient } = require('mongodb');
const uri = process.env.MONGO_URI;
const dbName = process.env.MONGO_DB || 'bbmo_01_23';

let client = null;
let db = null;

async function connect() {
    client = new MongoClient(uri);
    await client.connect();
    db = client.db(dbName);
    console.log(`[INFO] MongoDB подключена: ${dbName}`);
    return { client, db };
}

async function ensureIndexes() {
    const students = db.collection('students');
    await students.createIndex({ group_name: 1 });
    await students.createIndex({ name: 'text' });
    console.log('[INFO] Индексы созданы: group_name_1, name_text');
}

async function setValidator() {
    // Валидатор на уровне MongoDB
    await db.command({
        collMod: 'students',
        validator: {
            $jsonSchema: {
                bsonType: 'object',
                required: ['name', 'group_name', 'course'],
                properties: {
                    name: { bsonType: 'string', minLength: 2, maxLength: 100 },
                    group_name: { bsonType: 'string', pattern: '^[A-ZА-Я]{2,5}-\\d{2}-\\d{2}$' },
                    course: { bsonType: 'int', minimum: 1, maximum: 4 },
                    grade: { bsonType: ['double', 'int', 'null'], minimum: 0, maximum: 5 },
                    email: { bsonType: 'string' }
                }
            }
        }
    }).catch(() => {});
}

function getDB() { return db; }
function getClient() { return client; }

module.exports = { connect, ensureIndexes, setValidator, getDB, getClient };