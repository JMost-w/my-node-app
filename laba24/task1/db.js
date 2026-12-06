// db.js — подключение к MongoDB
const { MongoClient } = require('mongodb');

const MONGO_URI = process.env.MONGO_URI;
const DB_NAME = process.env.MONGO_DB || 'bbmo_01_23';

let client = null;
let db = null;

async function connect() {
    if (db) return db;
    client = new MongoClient(MONGO_URI);
    await client.connect();
    db = client.db(DB_NAME);
    // Уникальный индекс на email
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    console.log('[INFO] MongoDB подключена');
    return db;
}

function getDB() { return db; }
function getClient() { return client; }

module.exports = { connect, getDB, getClient };