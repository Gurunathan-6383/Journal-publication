const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { uploadDocument, toPublicPath } = require('../middleware/upload');
const { query } = require('../config/db');

router.use(authenticate);

router.post('/', uploadDocument.single('file'), async (req, res, next) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });
    const filePath = toPublicPath(req.file);
    await query(
      `INSERT INTO media (file_name, file_path, file_type, mime_type, size_bytes, alt_text, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.file.originalname, filePath, (req.file.originalname.split('.').pop() || '').toLowerCase(), req.file.mimetype, req.file.size, req.body.alt_text || null, req.user?.id || null]
    );
    res.status(201).json({ success: true, url: filePath, path: filePath, name: req.file.originalname });
  } catch (err) { next(err); }
});

module.exports = router;
