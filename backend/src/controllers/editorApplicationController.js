const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { markTableRead, safeUnreadCount } = require('../utils/notificationReadCutoff');

exports.unreadCount = asyncHandler(async (req, res) => {
  const unreadCount = await safeUnreadCount('editor_applications');
  res.json({ success: true, unreadCount });
});

exports.markAllRead = asyncHandler(async (req, res) => {
  const { unreadCount } = await markTableRead({
    table: 'editor_applications',
    createdColumn: 'created_at',
    body: req.body,
  });
  res.json({ success: true, unreadCount });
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
