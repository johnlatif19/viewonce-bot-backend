const { createConnection } = require('./connection');
const { handleMessages } = require('./handlers/message');

const sessions = new Map();

async function startSession(phoneNumber) {
    if (sessions.has(phoneNumber)) {
        const existing = sessions.get(phoneNumber);
        if (existing.sock) return { status: 'already_running', code: null };
    }

    const sock = await createConnection(phoneNumber);
    sessions.set(phoneNumber, { sock, status: 'pending', code: null });

    sock.ev.on('messages.upsert', async ({ messages }) => {
        await handleMessages(sock, messages);
    });

    return new Promise((resolve) => {
        sock.ev.on('connection.update', async ({ qr, connection }) => {
            if (qr && !sock.authState.creds.registered) {
                try {
                    const code = await sock.requestPairingCode(phoneNumber);
                    const session = sessions.get(phoneNumber);
                    if (session) {
                        session.code = code;
                        session.status = 'awaiting_code';
                    }
                    resolve({ status: 'awaiting_code', code });
                } catch (err) {
                    resolve({ status: 'error', code: null, message: err.message });
                }
            }

            if (connection === 'open') {
                const session = sessions.get(phoneNumber);
                if (session) session.status = 'connected';
            }

            if (connection === 'close') {
                const session = sessions.get(phoneNumber);
                if (session) session.status = 'disconnected';
            }
        });
    });
}

function getSessionStatus(phoneNumber) {
    const session = sessions.get(phoneNumber);
    if (!session) return { status: 'not_found' };
    return { status: session.status, code: session.code };
}

module.exports = { startSession, getSessionStatus };
