const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { parseReadCutoff } = require('../utils/notificationReadCutoff');

exports.unreadCount = asyncHandler(async (req, res) => {
  const rows = await query(
    'SELECT COUNT(*) AS unreadCount FROM article_submissions WHERE is_read = 0'
  );
  res.json({ success: true, unreadCount: Number(rows[0]?.unreadCount || 0) });
});

exports.markAllRead = asyncHandler(async (req, res) => {
  const before = parseReadCutoff(req.body);
  // article_submissions uses submitted_at (not created_at) as its creation timestamp.
  if (before !== null) {
    await query('UPDATE article_submissions SET is_read = 1, read_at = COALESCE(read_at, NOW()) WHERE is_read = 0 AND UNIX_TIMESTAMP(submitted_at) <= ?', [before]);
  } else {
    await query('UPDATE article_submissions SET is_read = 1, read_at = COALESCE(read_at, NOW()) WHERE is_read = 0');
  }
  const rows = await query('SELECT COUNT(*) AS unreadCount FROM article_submissions WHERE is_read = 0');
  res.json({ success: true, unreadCount: Number(rows[0]?.unreadCount || 0) });
});

exports.list = asyncHandler(async (req, res) => {
  const { status, journal_id, q } = req.query;
  let sql = `SELECT s.*, j.name AS journal_name FROM article_submissions s LEFT JOIN journals j ON j.id=s.journal_id WHERE 1=1`;
  const params = [];
  if (status) { sql += ' AND s.status = ?'; params.push(status); }
  if (journal_id) { sql += ' AND s.journal_id = ?'; params.push(journal_id); }
  if (q) { sql += ' AND (s.reference_id LIKE ? OR s.manuscript_title LIKE ? OR s.author_name LIKE ? OR s.author_email LIKE ?)'; params.push(`%${q}%`,`%${q}%`,`%${q}%`,`%${q}%`); }
  sql += ' ORDER BY s.submitted_at DESC, s.id DESC';
  const rows = await query(sql, params);
  res.json({ success: true, submissions: rows });
});

exports.getOne = asyncHandler(async (req, res) => {
  const rows = await query(`SELECT s.*, j.name AS journal_name FROM article_submissions s LEFT JOIN journals j ON j.id=s.journal_id WHERE s.id=? LIMIT 1`, [req.params.id]);
  if (!rows.length) throw new AppError('Submission not found.', 404);
  res.json({ success: true, submission: rows[0] });
});

exports.update = asyncHandler(async (req, res) => {
  const { status, admin_notes } = req.body;
  const existing = await query('SELECT id FROM article_submissions WHERE id=? LIMIT 1', [req.params.id]);
  if (!existing.length) throw new AppError('Submission not found.', 404);
  await query('UPDATE article_submissions SET status = COALESCE(?, status), admin_notes = COALESCE(?, admin_notes) WHERE id=?',
    [status || null, admin_notes !== undefined ? admin_notes : null, req.params.id]);
  // if admin_notes was explicitly passed as empty string, handle
  if (admin_notes !== undefined) {
    await query('UPDATE article_submissions SET admin_notes=? WHERE id=?', [admin_notes, req.params.id]);
  }
  if (status) {
    await query('UPDATE article_submissions SET status=? WHERE id=?', [status, req.params.id]);
  }
  const rows = await query(`SELECT s.*, j.name AS journal_name FROM article_submissions s LEFT JOIN journals j ON j.id=s.journal_id WHERE s.id=?`, [req.params.id]);
  res.json({ success: true, submission: rows[0] });
});

exports.remove = asyncHandler(async (req, res) => {
  await query('DELETE FROM article_submissions WHERE id=?', [req.params.id]);
  res.json({ success: true, message: 'Submission deleted.' });
});
