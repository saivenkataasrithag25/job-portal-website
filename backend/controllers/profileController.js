const pool = require('../config/db');
const path = require('path');

async function getProfile(req, res, next) {
    try {
        const table = req.user.role === 'seeker'
            ? 'seeker_profiles'
            : 'employer_profiles';

        const [[row]] = await pool.query(
            `SELECT * FROM ${table} WHERE user_id=?`,
            [req.user.id]
        );

        res.json(row || {});
    } catch (e) {
        next(e);
    }
}

async function updateProfile(req, res, next) {
    try {
        if (req.user.role === 'seeker') {
            const b = req.body;

            await pool.query(
                'UPDATE seeker_profiles SET phone=?,location=?,skills=?,resume_url=COALESCE(?,resume_url),bio=?,education=?,experience=? WHERE user_id=?',
                [
                    b.phone || '',
                    b.location || '',
                    b.skills || '',
                    b.resume_url || null,
                    b.bio || '',
                    b.education || '',
                    b.experience || '',
                    req.user.id
                ]
            );
        } else {
            const b = req.body;

            await pool.query(
                'UPDATE employer_profiles SET company_name=?,company_website=?,company_description=?,location=? WHERE user_id=?',
                [
                    b.company_name || '',
                    b.company_website || '',
                    b.company_description || '',
                    b.location || '',
                    req.user.id
                ]
            );
        }

        res.json({
            message: 'Profile updated successfully.'
        });
    } catch (e) {
        next(e);
    }
}

async function uploadResume(req, res, next) {
    try {
        if (!req.file) {
            return res.status(400).json({
                message: 'Choose a PDF resume.'
            });
        }

        const url = `/api/profile/resume/${encodeURIComponent(req.file.filename)}`;

        await pool.query(
            'UPDATE seeker_profiles SET resume_url=? WHERE user_id=?',
            [url, req.user.id]
        );

        res.json({
            message: 'Resume uploaded successfully.',
            resume_url: url
        });
    } catch (e) {
        next(e);
    }
}

async function downloadResume(req, res, next) {
    try {
        const filename = path.basename(req.params.filename);

        const [[owner]] = await pool.query(
            'SELECT user_id FROM seeker_profiles WHERE resume_url=?',
            [`/api/profile/resume/${encodeURIComponent(filename)}`]
        );

        if (!owner) {
            return res.status(404).json({
                message: 'Resume not found.'
            });
        }

        let allowed =
            Number(owner.user_id) === Number(req.user.id) ||
            req.user.role === 'admin';

        if (req.user.role === 'employer') {
            const [[match]] = await pool.query(
                'SELECT id FROM applications WHERE seeker_id=? AND job_id IN (SELECT id FROM jobs WHERE employer_id=?)',
                [owner.user_id, req.user.id]
            );

            allowed = !!match;
        }

        if (!allowed) {
            return res.status(403).json({
                message: 'You are not authorized to view this resume.'
            });
        }

        return res.sendFile(
            path.join(__dirname, '../uploads', filename)
        );
    } catch (e) {
        next(e);
    }
}

module.exports = {
    getProfile,
    updateProfile,
    uploadResume,
    downloadResume
};