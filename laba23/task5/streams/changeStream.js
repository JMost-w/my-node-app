// streams/changeStream.js
const WebSocket = require('ws');

function startChangeStream(db, wsPort) {
    const wss = new WebSocket.Server({ port: wsPort });
    const clients = new Set();

    wss.on('connection', (ws) => {
        clients.add(ws);
        console.log('[WS] Клиент подключён');
        ws.send(JSON.stringify({ type: 'connected' }));
        ws.on('close', () => clients.delete(ws));
    });

    const broadcast = (data) => {
        const msg = JSON.stringify(data);
        for (const ws of clients) if (ws.readyState === 1) ws.send(msg);
    };

    const stream = db.collection('students').watch([], { fullDocument: 'updateLookup' });

    (async () => {
        try {
            for await (const change of stream) {
                const op = change.operationType;
                const payload = {
                    type: op,
                    at: new Date().toISOString(),
                    document: change.fullDocument || change.documentKey
                };
                console.log(`[CHANGE] ${op}: ${JSON.stringify(payload.document).slice(0, 100)}`);
                broadcast(payload);
            }
        } catch (e) {
            if (e.name !== 'MongoServerError') console.error('Change Stream error:', e.message);
        }
    })();

    console.log(`[INFO] WebSocket на порту ${wsPort}`);
    console.log('[INFO] Change Stream запущен');
    return wss;
}

module.exports = { startChangeStream };