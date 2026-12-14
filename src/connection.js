const { default: makeWASocket, DisconnectReason, proto, initAuthCreds, BufferJSON, fetchLatestWaWebVersion } = require('@aldy11/baileys');
const usePostgresAuthState = require('pg2s-baileys');
const pino = require('pino');

async function createConnection(phoneNumber) {
    const { state, saveCreds, resetSession } = await usePostgresAuthState(
        { connectionString: process.env.DATABASE_URL },
        phoneNumber,
        { proto, initAuthCreds, BufferJSON }
    );

    const { version } = await fetchLatestWaWebVersion();

    const sock = makeWASocket({
        auth: state,
        version,
        printQRInTerminal: false,
        logger: pino({ level: 'silent' }),
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async ({ connection, lastDisconnect }) => {
        if (connection === 'close') {
            const statusCode = lastDisconnect?.error?.output?.statusCode;
            if (statusCode === DisconnectReason.loggedOut) {
                console.log(`❌ تم تسجيل خروج الرقم ${phoneNumber}. جارٍ مسح الجلسة...`);
                await resetSession();
                return;
            }
        }
    });

    return sock;
}

module.exports = { createConnection };
