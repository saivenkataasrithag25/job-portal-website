const pool = require('../config/db');

async function list(req, res) {
    const [rows] = await pool.query(
        "SELECT j.*,s.created_at saved_at FROM saved_jobs s JOIN jobs j ON j.id=s.job_id WHERE s.user_id=? AND j.status='Approved' ORDER BY s.created_at DESC",
        [req.user.id]
    );

    res.json(rows);
}

async function save(req, res) {
    try {
        const [r] = await pool.query(
            "INSERT INTO saved_jobs(user_id,job_id) SELECT ?,id FROM jobs WHERE id=? AND status='Approved'",
            [req.user.id, req.params.jobId]
        );

        if (!r.affectedRows) {
            return res.status(404).json({
                message: 'Job not found.'
            });
        }

        res.status(201).json({
            message: 'Job saved.'
        });

    } catch (e) {
        if (e.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'Job already saved.'
            });
        }

        res.status(500).json({
            message: 'Unable to save job.'
        });
    }
}

async function remove(req, res) {
    await pool.query(
        'DELETE FROM saved_jobs WHERE user_id=? AND job_id=?',
        [req.user.id, req.params.jobId]
    );

    res.json({
        message: 'Saved job removed.'
    });
}

module.exports = {
    list,
    save,
    remove
};