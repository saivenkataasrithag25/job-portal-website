const r = require('express').Router();

const c = require('../controllers/reportController');
const { protect } = require('../middleware/auth');

r.post('/:jobId', protect, c.create);

module.exports = r;