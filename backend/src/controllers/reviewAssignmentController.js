const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');

exports.list = asyncHandler(async (req, res) => {
  const rows = await query(
    `SELECT ra.*, r.name AS reviewer_name, r.email AS reviewer_email,
            s.reference_id, s.manuscript_title, s.status AS submission_status
     FROM review_assignments ra
     JOIN reviewers r ON r.id = ra.reviewer_id
     JOIN article_submissions s ON s.id = ra.submission_id
     ORDER BY ra.created_at DESC, ra.id DESC`
  );
  res.json({ success: true, assignments: rows });
});

exports.create = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!b.submission_id || !b.reviewer_id) throw new AppError('Submission and reviewer are required.', 400);
  const result = await query(
    `INSERT INTO review_assignments (submission_id, reviewer_id, status, assigned_date, due_date, decision, comments_to_editor, comments_to_author)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [b.submission_id, b.reviewer_id, b.status || 'Assigned', b.assigned_date || null, b.due_date || null, b.decision || null, b.comments_to_editor || null, b.comments_to_author || null]
  );
  // also add a review_comments entry if provided
  if (b.comments_to_editor) {
    await query(`INSERT INTO review_comments (assignment_id, reviewer_id, comment, visibility) VALUES (?, ?, ?, 'editor')`, [result.insertId, b.reviewer_id, b.comments_to_editor]);
  }
  const rows = await query('SELECT * FROM review_assignments WHERE id=?', [result.insertId]);
  res.status(201).json({ success: true, assignment: rows[0] });
});

exports.update = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const ex = await query('SELECT * FROM review_assignments WHERE id=? LIMIT 1', [id]);
  if (!ex.length) throw new AppError('Assignment not found.', 404);
  const b = req.body; const o = ex[0];
  const completedAt = (b.status === 'Completed' && o.status !== 'Completed') ? new Date() : o.completed_at;
  await query(
    `UPDATE review_assignments SET submission_id=?, reviewer_id=?, status=?, assigned_date=?, due_date=?, decision=?, comments_to_editor=?, comments_to_author=?, completed_at=? WHERE id=?`,
    [b.submission_id ?? o.submission_id, b.reviewer_id ?? o.reviewer_id, b.status ?? o.status, b.assigned_date || null, b.due_date || null, b.decision ?? o.decision, b.comments_to_editor ?? o.comments_to_editor, b.comments_to_author ?? o.comments_to_author, completedAt, id]
  );
  if (b.new_comment) {
    await query(`INSERT INTO review_comments (assignment_id, reviewer_id, comment, visibility) VALUES (?, ?, ?, ?)`,
      [id, b.reviewer_id ?? o.reviewer_id, b.new_comment, b.comment_visibility || 'editor']);
  }
  const rows = await query('SELECT * FROM review_assignments WHERE id=?', [id]);
  res.json({ success: true, assignment: rows[0] });
});

exports.remove = asyncHandler(async (req, res) => {
  await query('DELETE FROM review_assignments WHERE id=?', [req.params.id]);
  res.json({ success: true, message: 'Assignment deleted.' });
});

exports.listComments = asyncHandler(async (req, res) => {
  const rows = await query(`SELECT rc.*, r.name AS reviewer_name FROM review_comments rc LEFT JOIN reviewers r ON r.id=rc.reviewer_id WHERE rc.assignment_id=? ORDER BY rc.created_at DESC`, [req.params.id]);
  res.json({ success: true, comments: rows });
});
