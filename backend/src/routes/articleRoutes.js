const router = require('express').Router();
const ctrl = require('../controllers/articleController');
const { authenticate } = require('../middleware/auth');
const { uploadArticleFiles } = require('../middleware/upload');

const articleUpload = uploadArticleFiles.fields([
  { name: 'pdf_file', maxCount: 1 },
  { name: 'word_file', maxCount: 1 },
]);

router.use(authenticate);
router.get('/', ctrl.list);
router.get('/:id', ctrl.getOne);
router.post('/', articleUpload, ctrl.create);
router.put('/reorder', ctrl.reorder);
router.put('/:id', articleUpload, ctrl.update);
router.delete('/:id', ctrl.remove);

module.exports = router;
