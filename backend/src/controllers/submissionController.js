const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { markTableRead, safeUnreadCount } = require('../utils/notificationReadCutoff');
const { syncSubmissionArticle, removeSubmissionArticle } = require('../utils/articlePublish');

exports.unreadCount = asyncHandler(async (req, res) => {
  const unreadCount = await safeUnreadCount('article_submissions');
  res.json({ success: true, unreadCount });
});

exports.markAllRead = asyncHandler(async (req, res) => {
  // article_submissions uses submitted_at (not created_at) as its creation timestamp.
  const { unreadCount } = await markTableRead({
    table: 'article_submissions',
    createdColumn: 'submitted_at',
    body: req.body,
  });
  res.json({ success: true, unreadCount });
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

  const sets = [];
  const params = [];
  if (status !== undefined && status !== null && status !== '') {
    sets.push('status = ?');
    params.push(status);
  }
  if (admin_notes !== undefined) {
    sets.push('admin_notes = ?');
    params.push(admin_notes);
  }
  if (sets.length) {
    params.push(req.params.id);
    await query(`UPDATE article_submissions SET ${sets.join(', ')} WHERE id=?`, params);
  }

  const rows = await query(
    `SELECT s.*, j.name AS journal_name FROM article_submissions s LEFT JOIN journals j ON j.id=s.journal_id WHERE s.id=?`,
    [req.params.id]
  );
  const updated = rows[0];

  // Auto-publish/unpublish the linked public article based on the submission status.
  try {
    await syncSubmissionArticle(updated);
  } catch (err) {
    console.error(`Auto-publish sync failed for submission ${updated.id}:`, err.message);
    throw new AppError(`Submission saved, but publishing the article failed: ${err.message}`, 500);
  }

  res.json({ success: true, submission: updated });
});

exports.remove = asyncHandler(async (req, res) => {
  await query('DELETE FROM article_submissions WHERE id=?', [req.params.id]);
  await removeSubmissionArticle(req.params.id);
  res.json({ success: true, message: 'Submission deleted.' });
});
