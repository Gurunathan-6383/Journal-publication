const router = require('express').Router();
const ctrl = require('../controllers/contactController');
const { authenticate } = require('../middleware/auth');
router.use(authenticate);
router.put('/mark-read', ctrl.markAllRead);
router.get('/', ctrl.list);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);
module.exports = router;
