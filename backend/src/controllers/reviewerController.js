const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');

exports.list = asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM reviewers ORDER BY created_at DESC, id DESC');
  res.json({ success: true, reviewers: rows });
});
exports.create = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!b.name || !b.email) throw new AppError('Name and email are required.', 400);
  const result = await query(
    `INSERT INTO reviewers (name, email, phone, institution, designation, country, expertise, bio, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [b.name, b.email.toLowerCase().trim(), b.phone || null, b.institution || null, b.designation || null, b.country || null, b.expertise || null, b.bio || null, b.status || 'active']
  );
  const rows = await query('SELECT * FROM reviewers WHERE id=?', [result.insertId]);
  res.status(201).json({ success: true, reviewer: rows[0] });
});
exports.update = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const ex = await query('SELECT * FROM reviewers WHERE id=? LIMIT 1', [id]);
  if (!ex.length) throw new AppError('Reviewer not found.', 404);
  const b = req.body; const o = ex[0];
  await query(`UPDATE reviewers SET name=?, email=?, phone=?, institution=?, designation=?, country=?, expertise=?, bio=?, status=? WHERE id=?`,
    [b.name ?? o.name, (b.email ?? o.email).toLowerCase().trim(), b.phone ?? o.phone, b.institution ?? o.institution, b.designation ?? o.designation, b.country ?? o.country, b.expertise ?? o.expertise, b.bio ?? o.bio, b.status ?? o.status, id]);
  const rows = await query('SELECT * FROM reviewers WHERE id=?', [id]);
  res.json({ success: true, reviewer: rows[0] });
});
exports.remove = asyncHandler(async (req, res) => {
  await query('DELETE FROM reviewers WHERE id=?', [req.params.id]);
  res.json({ success: true, message: 'Reviewer deleted.' });
});
