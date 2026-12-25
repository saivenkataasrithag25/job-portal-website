const pool = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { notify } = require('../utils/notify');

function generateToken(user) {
    return jwt.sign(
        { id: user.id },
        process.env.JWT_SECRET,
        { expiresIn: '7d' }
    );
}

async function register(req, res) {
    try {
        let { name, email, password, role } = req.body;

        name = String(name || '').trim();
        email = String(email || '').trim().toLowerCase();
        role = role || 'seeker';

        if (!name || !email || !password) {
            return res.status(400).json({
                message: 'Please fill in all required fields.'
            });
        }

        if (!/^\S+@\S+\.\S+$/.test(email)) {
            return res.status(400).json({
                message: 'Enter a valid email address.'
            });
        }

        if (String(password).length < 8) {
            return res.status(400).json({
                message: 'Password must contain at least 8 characters.'
            });
        }

        if (!['seeker', 'employer'].includes(role)) {
            return res.status(400).json({
                message: 'Invalid registration role.'
            });
        }

        const [exists] = await pool.query(
            'SELECT id FROM users WHERE email=?',
            [email]
        );

        if (exists.length) {
            return res.status(409).json({
                message: 'Email already registered.'
            });
        }

        const hash = await bcrypt.hash(password, 12);

        const conn = await pool.getConnection();
        let id;

        try {
            await conn.beginTransaction();

            const [r] = await conn.query(
                'INSERT INTO users(name,email,password,role) VALUES(?,?,?,?)',
                [name, email, hash, role]
            );

            id = r.insertId;

            if (role === 'seeker') {
                await conn.query(
                    'INSERT INTO seeker_profiles(user_id) VALUES(?)',
                    [id]
                );
            } else {
                await conn.query(
                    'INSERT INTO employer_profiles(user_id,company_name) VALUES(?,?)',
                    [id, name]
                );
            }

            await conn.commit();

        } catch (e) {
            await conn.rollback();
            throw e;

        } finally {
            conn.release();
        }

        res.status(201).json({
            message: 'Registration successful. Please log in.',
            user: {
                id,
                name,
                email,
                role
            }
        });

    } catch (e) {
        console.error(e);

        res.status(500).json({
            message: 'Registration failed.'
        });
    }
}

async function login(req, res) {
    try {
        const email = String(req.body.email || '')
            .trim()
            .toLowerCase();

        const [rows] = await pool.query(
            'SELECT * FROM users WHERE email=?',
            [email]
        );

        if (!rows.length) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const u = rows[0];

        if (!u.is_active) {
            return res.status(403).json({
                message: 'Your account is deactivated. Contact support.'
            });
        }

        if (!await bcrypt.compare(req.body.password || '', u.password)) {
            return res.status(401).json({
                message: 'Invalid email or password.'
            });
        }

        const user = {
            id: u.id,
            name: u.name,
            email: u.email,
            role: u.role
        };

        res.json({
            message: 'Login successful.',
            token: generateToken(user),
            user
        });

    } catch (e) {
        res.status(500).json({
            message: 'Login failed.'
        });
    }
}

async function me(req, res) {
    const [[u]] = await pool.query(
        'SELECT id,name,email,role,created_at FROM users WHERE id=?',
        [req.user.id]
    );

    if (!u) {
        return res.status(404).json({
            message: 'User not found.'
        });
    }

    res.json(u);
}

async function forgotPassword(req, res) {
    try {
        const email = String(req.body.email || '')
            .trim()
            .toLowerCase();

        const [[u]] = await pool.query(
            'SELECT id FROM users WHERE email=?',
            [email]
        );

        const response = {
            message: 'If the account exists, reset instructions have been prepared.'
        };

        if (!u) {
            return res.json(response);
        }

        const token = crypto.randomBytes(32).toString('hex');

        const hash = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex');

        await pool.query(
            'INSERT INTO password_resets(user_id,token_hash,expires_at) VALUES(?,?,DATE_ADD(NOW(),INTERVAL 30 MINUTE))',
            [u.id, hash]
        );

        if (process.env.SMTP_HOST) {
            await notify(
                u.id,
                'Reset your CareerConnect password',
                `Use this reset token within 30 minutes: ${token}`
            );

        } else if (process.env.NODE_ENV !== 'production') {
            response.resetToken = token;
        }

        res.json(response);

    } catch (e) {
        res.status(500).json({
            message: 'Unable to process password reset.'
        });
    }
}

async function resetPassword(req, res) {
    try {
        const { token, password } = req.body;

        if (!token || !password || password.length < 8) {
            return res.status(400).json({
                message: 'A valid token and password of at least 8 characters are required.'
            });
        }

        const hash = crypto
            .createHash('sha256')
            .update(token)
            .digest('hex');

        const [[row]] = await pool.query(
            'SELECT * FROM password_resets WHERE token_hash=? AND used_at IS NULL AND expires_at>NOW() ORDER BY id DESC LIMIT 1',
            [hash]
        );

        if (!row) {
            return res.status(400).json({
                message: 'Reset token is invalid or expired.'
            });
        }

        const pass = await bcrypt.hash(password, 12);

        await pool.query(
            'UPDATE users SET password=? WHERE id=?',
            [pass, row.user_id]
        );

        await pool.query(
            'UPDATE password_resets SET used_at=NOW() WHERE id=?',
            [row.id]
        );

        res.json({
            message: 'Password reset successfully. Please log in.'
        });

    } catch (e) {
        res.status(500).json({
            message: 'Unable to reset password.'
        });
    }
}

module.exports = {
    register,
    login,
    me,
    forgotPassword,
    resetPassword
};