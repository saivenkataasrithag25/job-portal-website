const r = require('express').Router();

const c = require('../controllers/savedJobController');
const { protect, allowRoles } = require('../middleware/auth');

r.use(protect, allowRoles('seeker'));

r.get('/', c.list);

r.post('/:jobId', c.save);

r.delete('/:jobId', c.remove);

module.exports = r;