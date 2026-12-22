const fs = require('fs');
const path = require('path');
const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { toPublicPath } = require('../middleware/upload');

exports.list = asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM media ORDER BY created_at DESC, id DESC LIMIT 500');
  res.json({ success: true, media: rows });
});

exports.upload = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('No file uploaded.', 400);
  const filePath = toPublicPath(req.file);
  const result = await query(
    `INSERT INTO media (file_name, file_path, file_type, mime_type, size_bytes, alt_text, uploaded_by) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [req.file.originalname, filePath, path.extname(req.file.originalname).replace('.', ''), req.file.mimetype, req.file.size, req.body.alt_text || null, req.user?.id || null]
  );
  const rows = await query('SELECT * FROM media WHERE id=?', [result.insertId]);
  res.status(201).json({ success: true, media: rows[0] });
});

exports.remove = asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM media WHERE id=? LIMIT 1', [req.params.id]);
  if (!rows.length) throw new AppError('Media not found.', 404);
  const m = rows[0];
  // try delete file
  try {
    const abs = path.join(__dirname, '..', '..', m.file_path.replace(/^\//, ''));
    if (fs.existsSync(abs)) fs.unlinkSync(abs);
  } catch (e) { /* ignore */ }
  await query('DELETE FROM media WHERE id=?', [req.params.id]);
  res.json({ success: true, message: 'Media deleted.' });
});
