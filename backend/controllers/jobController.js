const pool = require('../config/db');

async function list(req, res) {
    try {
        const {
            search,
            location,
            type,
            category,
            experience,
            sort = 'newest',
            page = 1,
            limit = 9
        } = req.query;

        const p = Math.max(1, parseInt(page) || 1);
        const l = Math.min(30, Math.max(1, parseInt(limit) || 9));

        let where =
            "WHERE j.status='Approved' AND (j.expires_at IS NULL OR j.expires_at>=CURDATE())";

        const v = [];

        if (search) {
            where += ' AND (j.title LIKE ? OR j.company LIKE ? OR j.description LIKE ?)';
            v.push(...Array(3).fill(`%${search}%`));
        }

        if (location) {
            where += ' AND j.location LIKE ?';
            v.push(`%${location}%`);
        }

        if (type) {
            where += ' AND j.job_type=?';
            v.push(type);
        }

        if (category) {
            where += ' AND j.category=?';
            v.push(category);
        }

        if (experience) {
            where += ' AND j.experience_level=?';
            v.push(experience);
        }

        const order =
            sort === 'oldest'
                ? 'j.created_at ASC'
                : sort === 'salary'
                    ? 'j.salary DESC'
                    : 'j.created_at DESC';

        const [[count]] = await pool.query(
            `SELECT COUNT(*) total FROM jobs j ${where}`,
            v
        );

        const [jobs] = await pool.query(
            `SELECT j.*,u.name employer_name,
             (SELECT COUNT(*) FROM applications a WHERE a.job_id=j.id) applicant_count
             FROM jobs j
             JOIN users u ON u.id=j.employer_id
             ${where}
             ORDER BY ${order}
             LIMIT ? OFFSET ?`,
            [...v, l, (p - 1) * l]
        );

        let applied = [];
        let withdrawn = [];

        if (req.user?.id && req.user.role === 'seeker') {
            const [applications] = await pool.query(
                `SELECT job_id, status
                 FROM applications
                 WHERE seeker_id = ?`,
                [req.user.id]
            );

            applied = applications
                .filter(a => a.status !== 'Withdrawn')
                .map(a => Number(a.job_id));

            withdrawn = applications
                .filter(a => a.status === 'Withdrawn')
                .map(a => Number(a.job_id));
        }

        res.json({
            jobs,
            appliedJobIds: applied,
            withdrawnJobIds: withdrawn,
            pagination: {
                page: p,
                limit: l,
                total: count.total,
                totalPages: Math.ceil(count.total / l)
            }
        });

    } catch (e) {
        console.error(e);

        res.status(500).json({
            message: 'Unable to fetch jobs.'
        });
    }
}



async function getOne(req, res) {
    try {
        const [[job]] = await pool.query(
            `SELECT j.*, u.name employer_name
             FROM jobs j
             JOIN users u ON u.id = j.employer_id
             WHERE j.id = ? AND j.status = 'Approved'`,
            [req.params.id]
        );

        if (!job) {
            return res.status(404).json({
                message: 'Job not found.'
            });
        }

        let applied = false;
        let saved = false;
        let applicationStatus = null;

        if (req.user?.id && req.user.role === 'seeker') {
            const [[application]] = await pool.query(
                `SELECT id, status
                 FROM applications
                 WHERE job_id = ? AND seeker_id = ?`,
                [job.id, req.user.id]
            );

            const [[savedJob]] = await pool.query(
                `SELECT id
                 FROM saved_jobs
                 WHERE job_id = ? AND user_id = ?`,
                [job.id, req.user.id]
            );

            applicationStatus = application?.status || null;

            applied = !!application &&
                application.status !== 'Withdrawn';

            saved = !!savedJob;
        }

        res.json({
            ...job,
            alreadyApplied: applied,
            applicationStatus,
            isSaved: saved
        });

    } catch (e) {
        console.error('Get job details error:', e);

        res.status(500).json({
            message: 'Unable to fetch job details.'
        });
    }
}

async function create(req, res) {
    try {
        const b = req.body;

        if (!b.title || !b.company || !b.location || !b.description) {
            return res.status(400).json({
                message: 'Title, company, location and description are required.'
            });
        }

        const [r] = await pool.query(
            'INSERT INTO jobs(employer_id,title,company,location,job_type,salary,description,requirements,category,experience_level,expires_at,status) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
            [
                req.user.id,
                b.title,
                b.company,
                b.location,
                b.job_type || 'Full-time',
                b.salary || '',
                b.description,
                b.requirements || '',
                b.category || '',
                b.experience_level || '',
                b.expires_at || null,
                process.env.JOB_APPROVAL_REQUIRED === 'true'
                    ? 'Pending'
                    : 'Approved'
            ]
        );

        res.status(201).json({
            message:
                process.env.JOB_APPROVAL_REQUIRED === 'true'
                    ? 'Job submitted for admin approval.'
                    : 'Job posted successfully.',
            jobId: r.insertId
        });

    } catch (e) {
        console.error(e);

        res.status(500).json({
            message: 'Unable to create job.'
        });
    }
}

async function mine(req, res) {
    const [rows] = await pool.query(
        'SELECT * FROM jobs WHERE employer_id=? ORDER BY created_at DESC',
        [req.user.id]
    );

    res.json(rows);
}

async function update(req, res) {
    try {
        const b = req.body;

        const [r] = await pool.query(
            'UPDATE jobs SET title=?,company=?,location=?,job_type=?,salary=?,description=?,requirements=?,category=?,experience_level=?,expires_at=? WHERE id=? AND employer_id=?',
            [
                b.title,
                b.company,
                b.location,
                b.job_type,
                b.salary || '',
                b.description,
                b.requirements || '',
                b.category || '',
                b.experience_level || '',
                b.expires_at || null,
                req.params.id,
                req.user.id
            ]
        );

        if (!r.affectedRows) {
            return res.status(404).json({
                message: 'Job not found or access denied.'
            });
        }

        res.json({
            message: 'Job updated.'
        });

    } catch (e) {
        res.status(500).json({
            message: 'Unable to update job.'
        });
    }
}

async function remove(req, res) {
    const [r] = await pool.query(
        req.user.role === 'admin'
            ? 'DELETE FROM jobs WHERE id=?'
            : 'DELETE FROM jobs WHERE id=? AND employer_id=?',

        req.user.role === 'admin'
            ? [req.params.id]
            : [req.params.id, req.user.id]
    );

    if (!r.affectedRows) {
        return res.status(404).json({
            message: 'Job not found or access denied.'
        });
    }

    res.json({
        message: 'Job deleted.'
    });
}

async function recommended(req, res) {
    try {
        const [[profile]] = await pool.query(
            'SELECT skills FROM seeker_profiles WHERE user_id=?',
            [req.user.id]
        );

        const terms = String(profile?.skills || '')
            .split(/[,\n]/)
            .map(x => x.trim())
            .filter(x => x.length > 1)
            .slice(0, 8);

        if (!terms.length) {
            return res.json([]);
        }

        const where = terms
            .map(() => '(j.title LIKE ? OR j.description LIKE ? OR j.requirements LIKE ?)')
            .join(' OR ');

        const values = [];

        terms.forEach(t => {
            values.push(`%${t}%`, `%${t}%`, `%${t}%`);
        });

        const [rows] = await pool.query(
            `SELECT DISTINCT j.*
            FROM jobs j
            WHERE j.status='Approved'
            AND (j.expires_at IS NULL OR j.expires_at>=CURDATE())
            AND (${where})
            ORDER BY j.created_at DESC
            LIMIT 10`,
            values
        );

        res.json(rows);

    } catch (e) {
        res.status(500).json({
            message: 'Unable to load recommendations.'
        });
    }
}

async function employerStats(req, res) {
    try {
        const [[jobs]] = await pool.query(
            'SELECT COUNT(*) total FROM jobs WHERE employer_id=?',
            [req.user.id]
        );

        const [[active]] = await pool.query(
            "SELECT COUNT(*) total FROM jobs WHERE employer_id=? AND status='Approved' AND (expires_at IS NULL OR expires_at>=CURDATE())",
            [req.user.id]
        );

        const [[apps]] = await pool.query(
            'SELECT COUNT(*) total FROM applications a JOIN jobs j ON j.id=a.job_id WHERE j.employer_id=?',
            [req.user.id]
        );

        const [byStatus] = await pool.query(
            'SELECT a.status,COUNT(*) total FROM applications a JOIN jobs j ON j.id=a.job_id WHERE j.employer_id=? GROUP BY a.status',
            [req.user.id]
        );

        res.json({
            totalJobs: jobs.total,
            activeJobs: active.total,
            totalApplicants: apps.total,
            applicationsByStatus: byStatus
        });

    } catch (e) {
        res.status(500).json({
            message: 'Unable to load employer analytics.'
        });
    }
}

module.exports = {
    list,
    getOne,
    create,
    mine,
    update,
    remove,
    recommended,
    employerStats
};