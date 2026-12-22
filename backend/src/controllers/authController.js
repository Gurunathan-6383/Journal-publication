const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');

function signToken(user) {
  return jwt.sign({ id: user.id, role: user.role_name }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw new AppError('Email and password are required.', 400);

  const rows = await query(
    `SELECT a.*, r.name AS role_name FROM admins a LEFT JOIN roles r ON r.id = a.role_id WHERE a.email = ? LIMIT 1`,
    [email.toLowerCase().trim()]
  );
  const user = rows[0];
  if (!user) throw new AppError('Invalid email or password.', 401);
  if (user.status !== 'active') throw new AppError('Your account is inactive.', 403);

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) throw new AppError('Invalid email or password.', 401);

  await query('UPDATE admins SET last_login_at = NOW() WHERE id = ?', [user.id]);
  const token = signToken(user);

  res.json({
    success: true,
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role_name, role_name: user.role_name },
  });
});

exports.me = asyncHandler(async (req, res) => {
  res.json({ success: true, user: req.user });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const { name, email } = req.body;
  if (!name || !email) throw new AppError('Name and email are required.', 400);
  const existing = await query('SELECT id FROM admins WHERE email = ? AND id != ? LIMIT 1', [email.toLowerCase().trim(), req.user.id]);
  if (existing.length) throw new AppError('Email is already in use.', 400);
  await query('UPDATE admins SET name = ?, email = ? WHERE id = ?', [name.trim(), email.toLowerCase().trim(), req.user.id]);
  const rows = await query(`SELECT a.id, a.name, a.email, a.role_id, a.status, r.name AS role_name FROM admins a LEFT JOIN roles r ON r.id=a.role_id WHERE a.id=?`, [req.user.id]);
  res.json({ success: true, user: rows[0] });
});

exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) throw new AppError('Current and new password are required.', 400);
  if (String(newPassword).length < 6) throw new AppError('New password must be at least 6 characters.', 400);
  const rows = await query('SELECT password_hash FROM admins WHERE id = ? LIMIT 1', [req.user.id]);
  const ok = await bcrypt.compare(currentPassword, rows[0].password_hash);
  if (!ok) throw new AppError('Current password is incorrect.', 400);
  const hash = await bcrypt.hash(newPassword, 10);
  await query('UPDATE admins SET password_hash = ? WHERE id = ?', [hash, req.user.id]);
  res.json({ success: true, message: 'Password updated successfully.' });
});
