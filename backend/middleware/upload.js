const multer = require('multer');
const path = require('path');
const fs = require('fs');

const dir = path.join(__dirname, '../uploads');

fs.mkdirSync(dir, { recursive: true });

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, dir),

    filename: (req, file, cb) => cb(
        null,
        `${req.user.id}-${Date.now()}${path.extname(file.originalname).toLowerCase()}`
    )
});

module.exports = multer({
    storage,

    limits: {
        fileSize: (Number(process.env.UPLOAD_MAX_MB) || 5) * 1024 * 1024
    },

    fileFilter: (req, file, cb) => {
        if (
            file.mimetype !== 'application/pdf' ||
            path.extname(file.originalname).toLowerCase() !== '.pdf'
        ) {
            return cb(new Error('Only PDF files are allowed.'));
        }

        cb(null, true);
    }
});