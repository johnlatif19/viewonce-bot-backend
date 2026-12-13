require('dotenv').config();

module.exports = {
    phoneNumber: process.env.PHONE_NUMBER,
    downloadDir: process.env.DOWNLOAD_DIR || './downloads',
    logLevel: process.env.LOG_LEVEL || 'info',
};
