const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { toPublicPath } = require('../middleware/upload');

function parseJSON(val) { if (!val) return null; if (typeof val === 'object') return val; try { return JSON.parse(val); } catch { return val; } }

exports.list = asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM home_sections ORDER BY sort_order ASC, id ASC');
  res.json({ success: true, sections: rows.map(r => ({ ...r, extra: parseJSON(r.extra_json), content_parsed: parseJSON(r.content) })) });
});

exports.create = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!b.section_key || !b.title) throw new AppError('Section key and title are required.', 400);
  const image = req.file ? toPublicPath(req.file) : (b.image_path || null);
  const result = await query(
    `INSERT INTO home_sections (section_key, title, subtitle, content, image_path, button_text, button_link, extra_json, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [b.section_key, b.title, b.subtitle || null, b.content || null, image, b.button_text || null, b.button_link || null, b.extra_json || null, Number(b.sort_order || 0), b.is_active === 0 ? 0 : 1]
  );
  const rows = await query('SELECT * FROM home_sections WHERE id=?', [result.insertId]);
  res.status(201).json({ success: true, section: rows[0] });
});

exports.update = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const ex = await query('SELECT * FROM home_sections WHERE id=? LIMIT 1', [id]);
  if (!ex.length) throw new AppError('Section not found.', 404);
  const b = req.body; const o = ex[0];
  const image = req.file ? toPublicPath(req.file) : (b.image_path ?? o.image_path);
  await query(
    `UPDATE home_sections SET section_key=?, title=?, subtitle=?, content=?, image_path=?, button_text=?, button_link=?, extra_json=?, sort_order=?, is_active=? WHERE id=?`,
    [b.section_key ?? o.section_key, b.title ?? o.title, b.subtitle ?? o.subtitle, b.content ?? o.content, image, b.button_text ?? o.button_text, b.button_link ?? o.button_link, b.extra_json ?? o.extra_json, b.sort_order ?? o.sort_order, b.is_active ?? o.is_active, id]
  );
  const rows = await query('SELECT * FROM home_sections WHERE id=?', [id]);
  res.json({ success: true, section: rows[0] });
});

exports.remove = asyncHandler(async (req, res) => {
  await query('DELETE FROM home_sections WHERE id=?', [req.params.id]);
  res.json({ success: true, message: 'Section deleted.' });
});
