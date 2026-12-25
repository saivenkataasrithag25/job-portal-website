const jwt = require('jsonwebtoken');
const pool = require('../config/db');

async function protect(req, res, next) {
    const header = req.headers.authorization;

    if (!header || !header.startsWith('Bearer ')) {
        return res.status(401).json({
            message: 'Authentication required.'
        });
    }

    try {
        const decoded = jwt.verify(
            header.slice(7),
            process.env.JWT_SECRET
        );

        const [[user]] = await pool.query(
            'SELECT id,name,email,role,is_active FROM users WHERE id=?',
            [decoded.id]
        );

        if (!user || !user.is_active) {
            return res.status(401).json({
                message: 'Account is unavailable. Contact support.'
            });
        }

        req.user = user;
        next();

    } catch (e) {
        return res.status(401).json({
            message: 'Invalid or expired token.'
        });
    }
}

function allowRoles(...roles) {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            return res.status(403).json({
                message: 'You do not have permission to access this resource.'
            });
        }

        next();
    };
}

module.exports = { protect, allowRoles };