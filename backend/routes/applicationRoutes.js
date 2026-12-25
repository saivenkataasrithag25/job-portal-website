const r = require('express').Router();
const c = require('../controllers/applicationController');
const { protect, allowRoles } = require('../middleware/auth');

r.post('/', protect, allowRoles('seeker'), c.apply);

r.get(
    '/my-applications',
    protect,
    allowRoles('seeker'),
    c.myApplications
);

r.patch(
    '/:id/withdraw',
    protect,
    allowRoles('seeker'),
    c.withdraw
);

r.get(
    '/employer',
    protect,
    allowRoles('employer'),
    c.employerApplications
);

r.patch(
    '/:id/status',
    protect,
    allowRoles('employer'),
    c.updateStatus
);

module.exports = r;