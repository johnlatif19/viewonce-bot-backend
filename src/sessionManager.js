const { createConnection } = require('./connection');
const { handleMessages } = require('./handlers/message');

const sessions = new Map();

async function startSession(phoneNumber) {
    // لو الرقم موجود بالفعل في الذاكرة
    if (sessions.has(phoneNumber)) {
        const existing = sessions.get(phoneNumber);
        
        // لو متصل بالفعل، متعملش حاجة
        if (existing.status === 'connected') {
            return { status: 'already_running', code: null, message: 'الرقم متصل بالفعل.' };
        }
        
        // لو لسه بيحاول يتصل أو طلب كود، رجع الكود القديم لو موجود
        if (existing.status === 'awaiting_code' || existing.status === 'pending') {
            return { status: existing.status, code: existing.code };
        }

        // لو الجلسة قديمة وبايظة (disconnected)، امسحها عشان نبدأ من جديد
        sessions.delete(phoneNumber);
    }

    const sock = await createConnection(phoneNumber);
    const sessionData = { sock, status: 'pending', code: null };
    sessions.set(phoneNumber, sessionData);

    sock.ev.on('messages.upsert', async ({ messages }) => {
        await handleMessages(sock, messages);
    });

    return new Promise((resolve, reject) => {
        // مؤقت عشان لو الكود مجاش في خلال 20 ثانية
        const timeout = setTimeout(() => {
            reject(new Error('انتهت مهلة طلب رمز الاقتران. يرجى المحاولة مرة أخرى.'));
        }, 20000);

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
                // لو قفل قبل ما يدينا الكود، نرفض الـ Promise
                clearTimeout(timeout);
                reject(new Error('تم إغلاق الاتصال قبل الحصول على الكود.'));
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
