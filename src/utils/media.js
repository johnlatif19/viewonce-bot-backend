const fs = require('fs');
const path = require('path');
const config = require('../config');

if (!fs.existsSync(config.downloadDir)) {
    fs.mkdirSync(config.downloadDir, { recursive: true });
}

function saveMedia(buffer, mediaType) {
    const extMap = { image: 'jpg', video: 'mp4', audio: 'mp3', document: 'bin' };
    const ext = extMap[mediaType] || 'bin';
    const filename = `viewonce_${Date.now()}.${ext}`;
    const filepath = path.join(config.downloadDir, filename);
    fs.writeFileSync(filepath, buffer);
    return filepath;
}

module.exports = { saveMedia };
