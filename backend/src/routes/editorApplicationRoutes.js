const router = require('express').Router();
const ctrl = require('../controllers/editorApplicationController');
const { authenticate } = require('../middleware/auth');
router.use(authenticate);
router.get('/', ctrl.list);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);
module.exports = router;
