const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { parseReadCutoff } = require('../utils/notificationReadCutoff');

exports.unreadCount = asyncHandler(async (req, res) => {
  const rows = await query('SELECT COUNT(*) AS unreadCount FROM editor_applications WHERE is_read = 0');
  res.json({ success: true, unreadCount: Number(rows[0]?.unreadCount || 0) });
});

exports.markAllRead = asyncHandler(async (req, res) => {
  const before = parseReadCutoff(req.body);
  if (before !== null) {
    await query('UPDATE editor_applications SET is_read = 1, read_at = COALESCE(read_at, NOW()) WHERE is_read = 0 AND UNIX_TIMESTAMP(created_at) <= ?', [before]);
  } else {
    await query('UPDATE editor_applications SET is_read = 1, read_at = COALESCE(read_at, NOW()) WHERE is_read = 0');
  }
  const rows = await query('SELECT COUNT(*) AS unreadCount FROM editor_applications WHERE is_read = 0');
  res.json({ success: true, unreadCount: Number(rows[0]?.unreadCount || 0) });
});

exports.list = asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM editor_applications ORDER BY created_at DESC, id DESC');
  res.json({ success: true, applications: rows });
});
exports.update = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const ex = await query('SELECT id FROM editor_applications WHERE id=? LIMIT 1', [id]);
  if (!ex.length) throw new AppError('Application not found.', 404);
  const { status, admin_notes } = req.body;
  if (status !== undefined) await query('UPDATE editor_applications SET status=? WHERE id=?', [status, id]);
  if (admin_notes !== undefined) await query('UPDATE editor_applications SET admin_notes=? WHERE id=?', [admin_notes, id]);
  const rows = await query('SELECT * FROM editor_applications WHERE id=?', [id]);
  res.json({ success: true, application: rows[0] });
});
exports.remove = asyncHandler(async (req, res) => {
  await query('DELETE FROM editor_applications WHERE id=?', [req.params.id]);
  res.json({ success: true, message: 'Application deleted.' });
});
