const r = require('express').Router();
const c = require('../controllers/adminController');
const { protect, allowRoles } = require('../middleware/auth');

r.use(protect, allowRoles('admin'));

r.get('/dashboard', c.dashboard);

r.get('/users', c.usersList);

r.delete('/users/:id', c.deleteUser);

r.patch('/users/:id/active', c.toggleUser);

r.get('/jobs', c.jobs);

r.patch('/jobs/:id/status', c.moderateJob);

r.get('/reports', c.reports);

r.patch('/reports/:id', c.updateReport);

module.exports = r;