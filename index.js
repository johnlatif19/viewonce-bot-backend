const express = require('express');
const cors = require('cors');
const { startSession, getSessionStatus } = require('./src/sessionManager');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.json({ status: 'online', message: 'ViewOnce Bot API is running' });
});

app.post('/api/connect', async (req, res) => {
    const { phoneNumber } = req.body;
    if (!phoneNumber || !/^\d+$/.test(phoneNumber)) {
        return res.status(400).json({ error: 'رقم الهاتف مطلوب (أرقام فقط مع رمز الدولة)' });
    }

    try {
        const result = await startSession(phoneNumber);
        res.json(result);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/status/:phoneNumber', (req, res) => {
    const { phoneNumber } = req.params;
    res.json(getSessionStatus(phoneNumber));
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Multi-session API on port ${PORT}`);
});
