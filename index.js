const express = require('express');
const cors = require('cors');
const { startSession, getSessionStatus } = require('./src/sessionManager');
require('dotenv').config();

const app = express();

// إعداد CORS للسماح للفرونت إند بالاتصال
app.use(cors({
    origin: 'https://viewonce-bot.vercel.app',
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
    credentials: false
}));

// معالجة طلبات OPTIONS (Preflight)
app.options('*', cors());

app.use(express.json());

// مسار أساسي للتأكد إن السيرفر شغال
app.get('/', (req, res) => {
    res.json({ status: 'online', message: 'ViewOnce Bot API is running' });
});

// مسار طلب رمز الاقتران
app.post('/api/connect', async (req, res) => {
    const { phoneNumber } = req.body;
    
    if (!phoneNumber || !/^\d+$/.test(phoneNumber)) {
        return res.status(400).json({ error: 'رقم الهاتف مطلوب (أرقام فقط مع رمز الدولة)' });
    }

    try {
        const result = await startSession(phoneNumber);
        res.json(result);
    } catch (err) {
        console.error('❌ خطأ في /api/connect:', err); // ده اللي هيظهر في Railway Logs
        res.status(500).json({ error: err.message || 'حدث خطأ غير متوقع' });
    }
});

// مسار التحقق من حالة الجلسة
app.get('/api/status/:phoneNumber', (req, res) => {
    const { phoneNumber } = req.params;
    res.json(getSessionStatus(phoneNumber));
});

// البورت لازم ياخده من Railway عشان يشتغل صح
const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Multi-session API on port ${PORT}`);
});
