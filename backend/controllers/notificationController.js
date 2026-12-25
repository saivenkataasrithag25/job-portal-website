const pool = require('../config/db');

async function list(req, res) {
    const [rows] = await pool.query(
        'SELECT * FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 50',
        [req.user.id]
    );

    res.json(rows);
}

async function read(req, res) {
    await pool.query(
        'UPDATE notifications SET is_read=1 WHERE id=? AND user_id=?',
        [req.params.id, req.user.id]
    );

    res.json({
        message: 'Notification marked as read.'
    });
}

async function readAll(req, res) {
    await pool.query(
        'UPDATE notifications SET is_read=1 WHERE user_id=?',
        [req.user.id]
    );

    res.json({
        message: 'All notifications marked as read.'
    });
}

module.exports = {
    list,
    read,
    readAll
};