const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');

exports.list = asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM seo_metadata ORDER BY page_type ASC, page_key ASC, id DESC');
  res.json({ success: true, seo: rows });
});
exports.create = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!b.page_key) throw new AppError('page_key is required.', 400);
  const result = await query(
    `INSERT INTO seo_metadata (page_key, page_type, reference_id, title, description, keywords, og_image, canonical_url)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE page_type=VALUES(page_type), reference_id=VALUES(reference_id), title=VALUES(title), description=VALUES(description), keywords=VALUES(keywords), og_image=VALUES(og_image), canonical_url=VALUES(canonical_url)`,
    [b.page_key, b.page_type || 'page', b.reference_id || null, b.title || null, b.description || null, b.keywords || null, b.og_image || null, b.canonical_url || null]
  );
  // fetch by key
  const rows = await query('SELECT * FROM seo_metadata WHERE page_key=? AND page_type=? LIMIT 1', [b.page_key, b.page_type || 'page']);
  res.status(201).json({ success: true, seo: rows[0] || { id: result.insertId, ...b } });
});
exports.update = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const ex = await query('SELECT * FROM seo_metadata WHERE id=? LIMIT 1', [id]);
  if (!ex.length) throw new AppError('SEO record not found.', 404);
  const b = req.body; const o = ex[0];
  await query(`UPDATE seo_metadata SET page_key=?, page_type=?, reference_id=?, title=?, description=?, keywords=?, og_image=?, canonical_url=? WHERE id=?`,
    [b.page_key ?? o.page_key, b.page_type ?? o.page_type, b.reference_id ?? o.reference_id, b.title ?? o.title, b.description ?? o.description, b.keywords ?? o.keywords, b.og_image ?? o.og_image, b.canonical_url ?? o.canonical_url, id]);
  const rows = await query('SELECT * FROM seo_metadata WHERE id=?', [id]);
  res.json({ success: true, seo: rows[0] });
});
exports.remove = asyncHandler(async (req, res) => {
  await query('DELETE FROM seo_metadata WHERE id=?', [req.params.id]);
  res.json({ success: true, message: 'SEO record deleted.' });
});
