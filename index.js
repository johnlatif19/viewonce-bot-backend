const express = require('express');
const cors = require('cors');
const { createConnection } = require('./src/connection');
const { handleMessages } = require('./src/handlers/message');

const app = express();
app.use(cors());
app.use(express.json());

let botStatus = 'starting';

app.get('/health', (req, res) => {
    res.json({ status: botStatus });
});

app.get('/status', (req, res) => {
    res.json({
        status: botStatus,
        viewOnceSupported: global.sock ? global.sock.isViewOnceSupported : false
    });
});

const PORT = process.env.PORT || 3000;

async function main() {
    const sock = await createConnection();
    global.sock = sock;

    sock.ev.on('messages.upsert', async ({ messages }) => {
        await handleMessages(sock, messages);
    });

    sock.ev.on('connection.update', ({ connection }) => {
        if (connection === 'open') botStatus = 'online';
        if (connection === 'close') botStatus = 'offline';
    });

    app.listen(PORT, () => {
        console.log(`🚀 API listening on port ${PORT}`);
    });
}

main().catch(console.error);
