const router = require('express').Router();
const ctrl = require('../controllers/articleController');
const { authenticate } = require('../middleware/auth');
const { uploadPdf } = require('../middleware/upload');

router.use(authenticate);
router.get('/', ctrl.list);
router.get('/:id', ctrl.getOne);
router.post('/', uploadPdf.single('pdf_file'), ctrl.create);
router.put('/reorder', ctrl.reorder);
router.put('/:id', uploadPdf.single('pdf_file'), ctrl.update);
router.delete('/:id', ctrl.remove);

module.exports = router;
