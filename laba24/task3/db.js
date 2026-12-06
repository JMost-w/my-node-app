// db.js
const { MongoClient } = require('mongodb');
const uri = process.env.MONGO_URI;
const dbName = process.env.MONGO_DB || 'bbmo_01_23';

let client = null;
let db = null;

async function connect() {
    if (db) return db;
    client = new MongoClient(uri);
    await client.connect();
    db = client.db(dbName);
    await db.collection('users').createIndex({ email: 1 }, { unique: true });
    console.log('[INFO] MongoDB подключена');
    return db;
}

const getDB = () => db;
module.exports = { connect, getDB };