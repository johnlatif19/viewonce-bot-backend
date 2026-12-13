const { default: makeWASocket, DisconnectReason, proto, initAuthCreds, BufferJSON } = require('@aldy11/baileys');
const usePostgresAuthState = require('pg2s-baileys');
const config = require('./config');
const pino = require('pino');

async function createConnection() {
    const { state, saveCreds, resetSession } = await usePostgresAuthState(
        { connectionString: process.env.DATABASE_URL },
        config.phoneNumber, // يُستخدم كـ Session ID للعزل
        { proto, initAuthCreds, BufferJSON }
    );

    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: false,
        logger: pino({ level: config.logLevel }),
    });

    sock.ev.on('creds.update', saveCreds);

    sock.ev.on('connection.update', async ({ connection, qr, lastDisconnect }) => {
        // طلب كود الاقتران
        if (qr && !sock.authState.creds.registered) {
            const phone = config.phoneNumber;
            if (!phone) {
                console.error('❌ PHONE_NUMBER غير موجود في .env');
                return;
            }
            try {
                const code = await sock.requestPairingCode(phone);
                console.log(`\n📱 رمز الاقتران الخاص بك: ${code}\n`);
                console.log('على هاتفك: WhatsApp → الأجهزة المرتبطة → ربط جهاز → "الربط باستخدام رقم الهاتف" → أدخل الرمز\n');
            } catch (err) {
                console.error('فشل طلب رمز الاقتران:', err.message);
            }
        }

        if (connection === 'open') {
            console.log('✅ تم الاتصال بـ WhatsApp');
            console.log('حالة View Once:', sock.isViewOnceSupported ? 'مدعوم' : 'غير مدعوم');
        }

        // معالجة انتهاء الجلسة أو إعادة الاتصال
        if (connection === 'close') {
            const statusCode = lastDisconnect?.error?.output?.statusCode;

            if (statusCode === DisconnectReason.loggedOut) {
                console.log('❌ تم تسجيل الخروج. مسح الجلسة من قاعدة البيانات...');
                await resetSession(); // مسح الجلسة من PostgreSQL
                return;
            }

            const delay = statusCode === DisconnectReason.restartRequired ? 0 : 3000;
            console.log(`🔄 إعادة الاتصال (كود: ${statusCode}) بعد ${delay}ms...`);

            setTimeout(async () => {
                await createConnection();
            }, delay);
        }
    });

    return sock;
}

module.exports = { createConnection };
