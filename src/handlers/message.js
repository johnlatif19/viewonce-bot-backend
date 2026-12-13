const { saveMedia } = require('../utils/media');

async function handleMessages(sock, messages) {
    for (const msg of messages) {
        if (!msg.message) continue;

        if (sock.isViewOnceMessage(msg)) {
            try {
                const mediaInfo = sock.extractViewOnce(msg);
                console.log(`📥 View Once: ${mediaInfo.mediaType}`);

                const buffer = await sock.downloadViewOnce(msg);
                const filepath = saveMedia(buffer, mediaInfo.mediaType);
                console.log(`💾 محفوظ: ${filepath}`);

            } catch (err) {
                console.error('فشل معالجة View Once:', err.message);
            }
        }
    }
}

module.exports = { handleMessages };
