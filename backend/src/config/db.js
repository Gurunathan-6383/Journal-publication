const path = require('path');
const mysql = require('mysql2/promise');
const dotenv = require('dotenv');

// Load backend/.env reliably regardless of CWD.
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });
dotenv.config();

const sslEnabled = String(process.env.DB_SSL).toLowerCase() === 'true';

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 's3_publications',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  connectTimeout: 10000,
  enableKeepAlive: true,
  keepAliveInitialDelay: 0,
  timezone: 'Z',
  dateStrings: true,
  multipleStatements: true,
  ssl: sslEnabled ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
});

function extractErrorCode(err) {
  if (!err) return '';
  if (err.code) return err.code;
  if (Array.isArray(err.errors) && err.errors.length > 0) {
    return err.errors[0].code || '';
  }
  return '';
}

function formatDbError(err) {
  const code = extractErrorCode(err);
  const host = process.env.DB_HOST || 'localhost';
  const port = Number(process.env.DB_PORT || 3306);

  switch (code) {
    case 'ECONNREFUSED':
      return {
        code,
        isDbConnectionError: true,
        logMessage: `Database connection refused (${code}) at ${host}:${port}. Ensure MySQL/TiDB is running.`,
        clientMessage: 'Database service is currently unavailable. Please try again later.',
      };
    case 'ETIMEDOUT':
      return {
        code,
        isDbConnectionError: true,
        logMessage: `Database connection timed out (${code}) at ${host}:${port}.`,
        clientMessage: 'Database connection timed out. Please try again later.',
      };
    case 'ENOTFOUND':
      return {
        code,
        isDbConnectionError: true,
        logMessage: `Database host not found (${code}): ${host}.`,
        clientMessage: 'Database service is currently unavailable.',
      };
    case 'ER_ACCESS_DENIED_ERROR':
      return {
        code,
        isDbConnectionError: true,
        logMessage: `Database access denied (${code}) for configured user at ${host}:${port}.`,
        clientMessage: 'Database authentication failed.',
      };
    case 'ER_BAD_DB_ERROR':
      return {
        code,
        isDbConnectionError: true,
        logMessage: `Unknown database (${code}): ${process.env.DB_NAME || 's3_publications'}.`,
        clientMessage: 'Database configuration error.',
      };
    case 'ER_CON_COUNT_ERROR':
    case 'POOL_CONNLIMIT':
      return {
        code,
        isDbConnectionError: true,
        logMessage: `Database connection pool exhausted (${code}).`,
        clientMessage: 'Server is busy. Please try again shortly.',
      };
    default:
      if (code.includes('SSL') || code.includes('TLS') || code.includes('CERT')) {
        return {
          code,
          isDbConnectionError: true,
          logMessage: `Database SSL/TLS error (${code}) connecting to ${host}:${port}.`,
          clientMessage: 'Secure database connection failed.',
        };
      }
      return null;
  }
}

async function query(sql, params = []) {
  const [rows] = await pool.execute(sql, params);
  return rows;
}

async function ping() {
  const conn = await pool.getConnection();
  try {
    await conn.ping();
  } finally {
    conn.release();
  }
}

module.exports = { pool, query, ping, formatDbError };
