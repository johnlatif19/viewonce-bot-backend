const cloudinary = require('cloudinary').v2;

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
});

async function uploadMediaToCloudinary(buffer, mediaType) {
    if (!buffer || buffer.length === 0) {
        console.error('❌ الـ buffer فاضي!');
        return null;
    }

    let resourceType = 'image';
    if (mediaType === 'video' || mediaType === 'audio') {
        resourceType = 'video';
    }

    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                resource_type: resourceType,
                folder: 'viewonce_vault',
            },
            (error, result) => {
                if (error) {
                    console.error('❌ فشل الرفع إلى Cloudinary:', error);
                    return reject(error);
                }
                console.log(`✅ تم الرفع بنجاح: ${result.secure_url}`);
                resolve(result.secure_url);
            }
        );

        const { Readable } = require('stream');
        Readable.from(buffer).pipe(uploadStream);
    });
}

module.exports = { uploadMediaToCloudinary };
