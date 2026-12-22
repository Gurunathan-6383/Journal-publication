const bcrypt = require('bcryptjs');
const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');

exports.list = asyncHandler(async (req, res) => {
  const rows = await query(`SELECT a.id, a.name, a.email, a.role_id, a.status, a.last_login_at, a.created_at, r.name AS role_name
    FROM admins a LEFT JOIN roles r ON r.id=a.role_id ORDER BY a.created_at DESC`);
  res.json({ success: true, users: rows });
});
exports.roles = asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM roles ORDER BY id ASC');
  res.json({ success: true, roles: rows });
});
exports.create = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!b.name || !b.email || !b.password) throw new AppError('Name, email and password are required.', 400);
  const exists = await query('SELECT id FROM admins WHERE email=? LIMIT 1', [b.email.toLowerCase().trim()]);
  if (exists.length) throw new AppError('Email already exists.', 400);
  const hash = await bcrypt.hash(b.password, 10);
  const result = await query('INSERT INTO admins (name, email, password_hash, role_id, status) VALUES (?, ?, ?, ?, ?)',
    [b.name.trim(), b.email.toLowerCase().trim(), hash, b.role_id || null, b.status || 'active']);
  const rows = await query(`SELECT a.id, a.name, a.email, a.role_id, a.status, r.name AS role_name FROM admins a LEFT JOIN roles r ON r.id=a.role_id WHERE a.id=?`, [result.insertId]);
  res.status(201).json({ success: true, user: rows[0] });
});
exports.update = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const ex = await query('SELECT * FROM admins WHERE id=? LIMIT 1', [id]);
  if (!ex.length) throw new AppError('User not found.', 404);
  const b = req.body; const o = ex[0];
  if (b.email) {
    const dup = await query('SELECT id FROM admins WHERE email=? AND id!=? LIMIT 1', [b.email.toLowerCase().trim(), id]);
    if (dup.length) throw new AppError('Email already in use.', 400);
  }
  let hash = o.password_hash;
  if (b.password) hash = await bcrypt.hash(b.password, 10);
  await query('UPDATE admins SET name=?, email=?, password_hash=?, role_id=?, status=? WHERE id=?',
    [b.name ?? o.name, (b.email ?? o.email).toLowerCase().trim(), hash, b.role_id ?? o.role_id, b.status ?? o.status, id]);
  const rows = await query(`SELECT a.id, a.name, a.email, a.role_id, a.status, r.name AS role_name FROM admins a LEFT JOIN roles r ON r.id=a.role_id WHERE a.id=?`, [id]);
  res.json({ success: true, user: rows[0] });
});
exports.remove = asyncHandler(async (req, res) => {
  if (Number(req.params.id) === Number(req.user.id)) throw new AppError('You cannot delete your own account.', 400);
  await query('DELETE FROM admins WHERE id=?', [req.params.id]);
  res.json({ success: true, message: 'User deleted.' });
});
