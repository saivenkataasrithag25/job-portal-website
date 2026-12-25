const pool = require('../config/db');
const { notify } = require('../utils/notify');

async function apply(req, res) {
    try {
        const { job_id, cover_letter = '' } = req.body;

        if (!job_id) {
            return res.status(400).json({
                message: 'Job ID is required.'
            });
        }

        const [[job]] = await pool.query(
            `SELECT id, title, employer_id
             FROM jobs
             WHERE id = ?
             AND status = 'Approved'
             AND (expires_at IS NULL OR expires_at >= CURDATE())`,
            [job_id]
        );

        if (!job) {
            return res.status(404).json({
                message: 'Job not found or applications are closed.'
            });
        }

        // Check whether the seeker has applied previously.
        const [[existingApplication]] = await pool.query(
            `SELECT id, status
             FROM applications
             WHERE job_id = ? AND seeker_id = ?`,
            [job_id, req.user.id]
        );

        if (existingApplication) {

            // Allow reapplication only if the previous application was withdrawn.
            if (existingApplication.status !== 'Withdrawn') {
                return res.status(409).json({
                    message: 'You have already applied for this job.'
                });
            }

            // Restore the withdrawn application.
            const [result] = await pool.query(
                `UPDATE applications
                 SET status = 'Pending',
                     cover_letter = ?,
                     applied_at = CURRENT_TIMESTAMP
                 WHERE id = ?
                 AND seeker_id = ?
                 AND status = 'Withdrawn'`,
                [
                    cover_letter,
                    existingApplication.id,
                    req.user.id
                ]
            );

            if (!result.affectedRows) {
                return res.status(409).json({
                    message: 'Unable to reapply. Please refresh and try again.'
                });
            }

        } else {

            // Create a new application for first-time applicants.
            await pool.query(
                `INSERT INTO applications
                 (job_id, seeker_id, cover_letter)
                 VALUES (?, ?, ?)`,
                [job_id, req.user.id, cover_letter]
            );
        }

        // Notify the employer about the application.
        await notify(
            job.employer_id,
            'New job application',
            `A job seeker applied for ${job.title}.`,
            '/employer-dashboard.html'
        );

        return res.status(201).json({
            message: existingApplication
                ? 'Application resubmitted successfully.'
                : 'Application submitted successfully.'
        });

    } catch (e) {
        console.error('Apply error:', e);

        if (e.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                message: 'You have already applied for this job.'
            });
        }

        res.status(500).json({
            message: 'Unable to submit application.'
        });
    }
}

async function myApplications(req, res) {
    const [rows] = await pool.query(
        `SELECT a.*, j.title, j.company, j.location,
                j.job_type, j.salary, j.status AS job_status
         FROM applications a
         JOIN jobs j ON j.id = a.job_id
         WHERE a.seeker_id = ?
         ORDER BY a.applied_at DESC`,
        [req.user.id]
    );

    res.json(rows);
}

async function withdraw(req, res) {
    const [result] = await pool.query(
        `UPDATE applications
         SET status = 'Withdrawn'
         WHERE id = ?
         AND seeker_id = ?
         AND status NOT IN ('Rejected', 'Accepted', 'Withdrawn')`,
        [req.params.id, req.user.id]
    );

    if (!result.affectedRows) {
        return res.status(400).json({
            message: 'Application cannot be withdrawn.'
        });
    }

    res.json({
        message: 'Application withdrawn.'
    });
}

async function employerApplications(req, res) {
    const [rows] = await pool.query(
        `SELECT a.*, j.title, j.company,
                u.name AS applicant_name,
                u.email AS applicant_email,
                sp.phone, sp.skills, sp.resume_url,
                sp.education, sp.experience
         FROM applications a
         JOIN jobs j ON j.id = a.job_id
         JOIN users u ON u.id = a.seeker_id
         LEFT JOIN seeker_profiles sp ON sp.user_id = u.id
         WHERE j.employer_id = ?
         ORDER BY a.applied_at DESC`,
        [req.user.id]
    );

    res.json(rows);
}

async function updateStatus(req, res) {
    const allowed = [
        'Pending',
        'Reviewed',
        'Shortlisted',
        'Rejected',
        'Accepted'
    ];

    const { status } = req.body;

    if (!allowed.includes(status)) {
        return res.status(400).json({
            message: 'Invalid application status.'
        });
    }

    const [result] = await pool.query(
        `UPDATE applications a
         JOIN jobs j ON j.id = a.job_id
         SET a.status = ?
         WHERE a.id = ? AND j.employer_id = ?`,
        [status, req.params.id, req.user.id]
    );

    if (!result.affectedRows) {
        return res.status(404).json({
            message: 'Application not found.'
        });
    }

    const [[application]] = await pool.query(
        `SELECT applications.seeker_id, jobs.title
         FROM applications
         JOIN jobs ON jobs.id = applications.job_id
         WHERE applications.id = ?`,
        [req.params.id]
    );

    if (application) {
        await notify(
            application.seeker_id,
            'Application status updated',
            `Your application for ${application.title} is now ${status}.`,
            '/my-applications.html'
        );
    }

    res.json({
        message: 'Application status updated.'
    });
}

module.exports = {
    apply,
    myApplications,
    withdraw,
    employerApplications,
    updateStatus
};
