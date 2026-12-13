const { uploadMediaToCloudinary } = require('../utils/media');

async function handleMessages(sock, messages) {
    for (const msg of messages) {
        if (!msg.message) continue;

        if (sock.isViewOnceMessage(msg)) {
            try {
                const mediaInfo = sock.extractViewOnce(msg);
                console.log(`📥 تم استلام View Once: النوع=${mediaInfo.mediaType}`);

                const buffer = await sock.downloadViewOnce(msg);

                const cloudinaryUrl = await uploadMediaToCloudinary(buffer, mediaInfo.mediaType);

                if (cloudinaryUrl) {
                    console.log(`🔗 رابط الملف: ${cloudinaryUrl}`);
                }

            } catch (err) {
                console.error('فشل معالجة View Once:', err.message);
            }
        }
    }
}

module.exports = { handleMessages };
