const jwt = require('jsonwebtoken');
const { query } = require('../config/db');
const AppError = require('../utils/AppError');

async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return next(new AppError('Authentication required.', 401));

    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const rows = await query(
      `SELECT a.id, a.name, a.email, a.role_id, a.status, r.name AS role_name
       FROM admins a
       LEFT JOIN roles r ON r.id = a.role_id
       WHERE a.id = ? LIMIT 1`,
      [payload.id]
    );
    const user = rows[0];
    if (!user || user.status !== 'active') {
      return next(new AppError('Account not found or inactive.', 401));
    }
    req.user = user;
    next();
  } catch (err) {
    return next(new AppError('Invalid or expired token.', 401));
  }
}

function authorize(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new AppError('Authentication required.', 401));
    if (roles.length === 0) return next();
    if (!roles.includes(req.user.role_name)) {
      return next(new AppError('You do not have permission to perform this action.', 403));
    }
    next();
  };
}

module.exports = { authenticate, authorize };
