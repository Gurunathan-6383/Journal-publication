const router = require('express').Router();
const ctrl = require('../controllers/settingsController');
const { authenticate } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

router.use(authenticate);
router.get('/', ctrl.getSettings);
router.put('/', uploadImage.fields([
  { name: 'logo_path', maxCount: 1 },
  { name: 'favicon_path', maxCount: 1 },
  { name: 'hero_image', maxCount: 1 },
  { name: 'about_image', maxCount: 1 },
]), ctrl.updateSettings);

module.exports = router;
