const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');

exports.list = asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM navigation_menus ORDER BY location ASC, sort_order ASC, id ASC');
  res.json({ success: true, navigation: rows });
});
exports.create = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!b.label || !b.path) throw new AppError('Label and path are required.', 400);
  const result = await query(
    `INSERT INTO navigation_menus (label, path, parent_id, sort_order, is_active, open_in_new_tab, location) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [b.label, b.path, b.parent_id || null, Number(b.sort_order || 0), b.is_active === 0 ? 0 : 1, b.open_in_new_tab ? 1 : 0, b.location || 'header']
  );
  const rows = await query('SELECT * FROM navigation_menus WHERE id=?', [result.insertId]);
  res.status(201).json({ success: true, item: rows[0] });
});
exports.update = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const ex = await query('SELECT * FROM navigation_menus WHERE id=? LIMIT 1', [id]);
  if (!ex.length) throw new AppError('Navigation item not found.', 404);
  const b = req.body; const o = ex[0];
  await query(`UPDATE navigation_menus SET label=?, path=?, parent_id=?, sort_order=?, is_active=?, open_in_new_tab=?, location=? WHERE id=?`,
    [b.label ?? o.label, b.path ?? o.path, b.parent_id || null, b.sort_order ?? o.sort_order, b.is_active ?? o.is_active, b.open_in_new_tab ?? o.open_in_new_tab, b.location ?? o.location, id]);
  const rows = await query('SELECT * FROM navigation_menus WHERE id=?', [id]);
  res.json({ success: true, item: rows[0] });
});
exports.remove = asyncHandler(async (req, res) => {
  await query('DELETE FROM navigation_menus WHERE id=?', [req.params.id]);
  res.json({ success: true, message: 'Navigation item deleted.' });
});
