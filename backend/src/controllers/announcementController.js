const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { makeSlug } = require('../utils/slug');
const { toPublicPath } = require('../middleware/upload');

exports.list = asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM announcements ORDER BY publish_date DESC, id DESC');
  res.json({ success: true, announcements: rows });
});
exports.create = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!b.title) throw new AppError('Title is required.', 400);
  const slug = makeSlug(b.slug || b.title, 'announcement');
  const dup = await query('SELECT id FROM announcements WHERE slug=? LIMIT 1', [slug]);
  if (dup.length) throw new AppError('Slug already exists.', 400);
  const image = req.file ? toPublicPath(req.file) : (b.image_path || null);
  const result = await query(
    `INSERT INTO announcements (title, slug, excerpt, content, image_path, publish_date, is_published) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [b.title, slug, b.excerpt || null, b.content || null, image, b.publish_date || null, b.is_published === 0 ? 0 : 1]
  );
  const rows = await query('SELECT * FROM announcements WHERE id=?', [result.insertId]);
  res.status(201).json({ success: true, announcement: rows[0] });
});
exports.update = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const ex = await query('SELECT * FROM announcements WHERE id=? LIMIT 1', [id]);
  if (!ex.length) throw new AppError('Announcement not found.', 404);
  const b = req.body; const o = ex[0];
  const slug = makeSlug(b.slug || b.title || o.slug, 'announcement');
  const dup = await query('SELECT id FROM announcements WHERE slug=? AND id!=? LIMIT 1', [slug, id]);
  if (dup.length) throw new AppError('Slug already exists.', 400);
  const image = req.file ? toPublicPath(req.file) : (b.image_path ?? o.image_path);
  await query(`UPDATE announcements SET title=?, slug=?, excerpt=?, content=?, image_path=?, publish_date=?, is_published=? WHERE id=?`,
    [b.title ?? o.title, slug, b.excerpt ?? o.excerpt, b.content ?? o.content, image, b.publish_date || null, b.is_published ?? o.is_published, id]);
  const rows = await query('SELECT * FROM announcements WHERE id=?', [id]);
  res.json({ success: true, announcement: rows[0] });
});
exports.remove = asyncHandler(async (req, res) => {
  await query('DELETE FROM announcements WHERE id=?', [req.params.id]);
  res.json({ success: true, message: 'Announcement deleted.' });
});
