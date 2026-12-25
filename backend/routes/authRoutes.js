const r = require('express').Router();

const c = require('../controllers/authController');
const { protect } = require('../middleware/auth');

r.post('/register', c.register);

r.post('/login', c.login);

r.get('/me', protect, c.me);

r.post('/forgot-password', c.forgotPassword);

r.post('/reset-password', c.resetPassword);

module.exports = r;