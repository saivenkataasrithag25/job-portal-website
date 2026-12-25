const pool = require('../config/db');

async function create(req, res) {
    const reason = String(req.body.reason || '').trim();

    if (reason.length < 5) {
        return res.status(400).json({
            message: 'Please provide a reason (at least 5 characters).'
        });
    }

    try {
        await pool.query(
            'INSERT INTO job_reports(job_id,reporter_id,reason) VALUES(?,?,?)',
            [req.params.jobId, req.user.id, reason]
        );

        res.status(201).json({
            message: 'Report submitted to administrators.'
        });

    } catch (e) {
        res.status(404).json({
            message: 'Job not found.'
        });
    }
}

module.exports = {
    create
};