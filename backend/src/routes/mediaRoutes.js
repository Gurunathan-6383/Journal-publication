const router = require('express').Router();
const ctrl = require('../controllers/mediaController');
const { authenticate } = require('../middleware/auth');
const { uploadDocument } = require('../middleware/upload');
router.use(authenticate);
router.get('/', ctrl.list);
router.post('/', uploadDocument.single('file'), ctrl.upload);
router.delete('/:id', ctrl.remove);
module.exports = router;
