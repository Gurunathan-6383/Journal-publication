const AppError = require('../utils/AppError');
const { formatDbError } = require('../config/db');

function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

function errorHandler(err, req, res, next) { // eslint-disable-line
  let status = err.statusCode || 500;
  const isProd = process.env.NODE_ENV === 'production';
  const dbInfo = formatDbError(err);

  if (dbInfo) {
    status = 503;
    console.error('Database error:', dbInfo.logMessage);
  } else if (!isProd) {
    console.error(err);
  } else if (!err.isOperational) {
    console.error('Unexpected error:', err);
  }

  // MySQL duplicate / FK errors
  let message = dbInfo ? dbInfo.clientMessage : (err.message || 'Internal server error');
  if (err.code === 'ER_DUP_ENTRY') {
    message = 'A record with this value already exists.';
  }
  if (err.code === 'ER_NO_REFERENCED_ROW_2' || err.code === 'ER_ROW_IS_REFERENCED_2') {
    message = 'This operation conflicts with related records.';
  }

  res.status(status).json({
    success: false,
    message,
    details: err.details || undefined,
    ...(isProd ? {} : { stack: err.stack }),
  });
}

module.exports = { notFound, errorHandler };
