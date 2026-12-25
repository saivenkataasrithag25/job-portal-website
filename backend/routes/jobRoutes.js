const r = require('express').Router();
const c = require('../controllers/jobController');
const { protect, allowRoles } = require('../middleware/auth');

r.get('/', (req, res, next) => {
    const h = req.headers.authorization;

    if (!h) {
        return c.list(req, res, next);
    }

    protect(req, res, () => c.list(req, res, next));
});

r.get(
    '/recommended',
    protect,
    allowRoles('seeker'),
    c.recommended
);

r.get(
    '/analytics',
    protect,
    allowRoles('employer'),
    c.employerStats
);

r.get(
    '/mine',
    protect,
    allowRoles('employer'),
    c.mine
);

r.get('/:id', (req, res, next) => {
    if (!req.headers.authorization) {
        return c.getOne(req, res, next);
    }

    protect(req, res, () => c.getOne(req, res, next));
});

r.post(
    '/',
    protect,
    allowRoles('employer'),
    c.create
);

r.put(
    '/:id',
    protect,
    allowRoles('employer'),
    c.update
);

r.delete(
    '/:id',
    protect,
    allowRoles('employer', 'admin'),
    c.remove
);

module.exports = r;