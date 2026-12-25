const r = require('express').Router();

const c = require('../controllers/profileController');
const { protect, allowRoles } = require('../middleware/auth');

r.use(protect);

r.get('/resume/:filename', c.downloadResume);

r.use(allowRoles('seeker', 'employer'));

r.get('/', c.getProfile);

r.put('/', c.updateProfile);

r.post(
    '/resume',
    allowRoles('seeker'),
    (req, res, next) => {
        const upload = require('../middleware/upload');

        upload.single('resume')(
            req,
            res,
            e => {
                if (e) {
                    return res.status(400).json({
                        message: e.message
                    });
                }

                c.uploadResume(req, res, next);
            }
        );
    }
);

module.exports = r;