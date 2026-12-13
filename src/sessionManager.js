const { createConnection } = require('./connection');
const { handleMessages } = require('./handlers/message');

const sessions = new Map();

async function startSession(phoneNumber) {
    if (sessions.has(phoneNumber)) {
        const existing = sessions.get(phoneNumber);
        if (existing.sock && existing.status !== 'disconnected') {
            return { status: 'already_running', code: existing.code };
        }
    }

    const sock = await createConnection(phoneNumber);
    const sessionData = { sock, status: 'pending', code: null };
    sessions.set(phoneNumber, sessionData);

    sock.ev.on('messages.upsert', async ({ messages }) => {
        await handleMessages(sock, messages);
    });

    return new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
            reject(new Error('انتهت مهلة طلب رمز الاقتران. جرب مرة أخرى.'));
        }, 15000);

        sock.ev.on('connection.update', async ({ qr, connection }) => {
            if (qr && !sock.authState.creds.registered) {
                clearTimeout(timeout);
                try {
                    const code = await sock.requestPairingCode(phoneNumber);
                    sessionData.code = code;
                    sessionData.status = 'awaiting_code';
                    resolve({ status: 'awaiting_code', code });
                } catch (err) {
                    reject(err);
                }
            }

            if (connection === 'open') {
                sessionData.status = 'connected';
            }

            if (connection === 'close') {
                sessionData.status = 'disconnected';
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
