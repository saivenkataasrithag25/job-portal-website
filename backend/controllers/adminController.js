const pool = require('../config/db');

async function dashboard(req, res) {
    try {
        const [[users]] = await pool.query('SELECT COUNT(*) total FROM users');
        const [[seekers]] = await pool.query("SELECT COUNT(*) total FROM users WHERE role='seeker'");
        const [[employers]] = await pool.query("SELECT COUNT(*) total FROM users WHERE role='employer'");
        const [[jobs]] = await pool.query('SELECT COUNT(*) total FROM jobs');
        const [[applications]] = await pool.query('SELECT COUNT(*) total FROM applications');
        const [[reports]] = await pool.query("SELECT COUNT(*) total FROM job_reports WHERE status='Open'");

        res.json({
            totalUsers: users.total,
            totalSeekers: seekers.total,
            totalEmployers: employers.total,
            totalJobs: jobs.total,
            totalApplications: applications.total,
            openReports: reports.total
        });
    } catch (e) {
        res.status(500).json({
            message: 'Unable to load admin dashboard.'
        });
    }
}

async function usersList(req, res) {
    const [rows] = await pool.query(
        'SELECT id,name,email,role,is_active,created_at FROM users ORDER BY created_at DESC'
    );

    res.json(rows);
}

async function deleteUser(req, res) {
    if (+req.params.id === +req.user.id) {
        return res.status(400).json({
            message: 'You cannot delete your own admin account.'
        });
    }

    const [r] = await pool.query(
        "DELETE FROM users WHERE id=? AND role!='admin'",
        [req.params.id]
    );

    if (!r.affectedRows) {
        return res.status(404).json({
            message: 'User not found or protected.'
        });
    }

    res.json({
        message: 'User deleted.'
    });
}

async function toggleUser(req, res) {
    if (+req.params.id === +req.user.id) {
        return res.status(400).json({
            message: 'You cannot deactivate yourself.'
        });
    }

    const active = req.body.is_active ? 1 : 0;

    const [r] = await pool.query(
        "UPDATE users SET is_active=? WHERE id=? AND role!='admin'",
        [active, req.params.id]
    );

    if (!r.affectedRows) {
        return res.status(404).json({
            message: 'User not found or protected.'
        });
    }

    res.json({
        message: active ? 'Account activated.' : 'Account deactivated.'
    });
}

async function jobs(req, res) {
    const [rows] = await pool.query(
        'SELECT j.*,u.email employer_email FROM jobs j JOIN users u ON u.id=j.employer_id ORDER BY j.created_at DESC'
    );

    res.json(rows);
}

async function moderateJob(req, res) {
    const { status } = req.body;

    if (!['Approved', 'Rejected', 'Closed', 'Pending'].includes(status)) {
        return res.status(400).json({
            message: 'Invalid job status.'
        });
    }

    const [r] = await pool.query(
        'UPDATE jobs SET status=? WHERE id=?',
        [status, req.params.id]
    );

    if (!r.affectedRows) {
        return res.status(404).json({
            message: 'Job not found.'
        });
    }

    res.json({
        message: 'Job status updated.'
    });
}

async function reports(req, res) {
    const [rows] = await pool.query(
        'SELECT r.*,j.title,u.name reporter FROM job_reports r JOIN jobs j ON j.id=r.job_id JOIN users u ON u.id=r.reporter_id ORDER BY r.created_at DESC'
    );

    res.json(rows);
}

async function updateReport(req, res) {
    const { status } = req.body;

    if (!['Open', 'Reviewed', 'Resolved'].includes(status)) {
        return res.status(400).json({
            message: 'Invalid report status.'
        });
    }

    await pool.query(
        'UPDATE job_reports SET status=? WHERE id=?',
        [status, req.params.id]
    );

    res.json({
        message: 'Report updated.'
    });
}

module.exports = {
    dashboard,
    usersList,
    deleteUser,
    toggleUser,
    jobs,
    moderateJob,
    reports,
    updateReport
};