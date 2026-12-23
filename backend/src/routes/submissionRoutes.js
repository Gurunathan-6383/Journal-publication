const router = require('express').Router();
const ctrl = require('../controllers/submissionController');
const { authenticate } = require('../middleware/auth');

router.use(authenticate);
router.get('/unread-count', ctrl.unreadCount);
router.put('/mark-read', ctrl.markAllRead);
router.get('/', ctrl.list);
router.get('/:id', ctrl.getOne);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);

module.exports = router;
