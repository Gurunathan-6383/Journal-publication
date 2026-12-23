const { query } = require('../config/db');

async function tableExists(table) {
  const rows = await query(
    `SELECT COUNT(*) AS c FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
    [table]
  );
  return Number(rows[0].c) > 0;
}

async function columnExists(table, column) {
  const rows = await query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  return Number(rows[0].c) > 0;
}

async function ensureColumn(table, column, ddl) {
  if (!(await tableExists(table))) return false;
  if (await columnExists(table, column)) return false;
  try {
    await query(`ALTER TABLE \`${table}\` ADD COLUMN ${ddl}`);
    console.log(`Added column ${table}.${column}`);
    return true;
  } catch (err) {
    // Race-safe: another process may have added it between check and ALTER.
    if (err && (err.code === 'ER_DUP_FIELDNAME' || /duplicate column/i.test(String(err.message || '')))) {
      return false;
    }
    throw err;
  }
}

async function ensureTableNotifications(table, { backfillWhenAdded = true } = {}) {
  if (!(await tableExists(table))) {
    console.log(`Notifications migration: table ${table} not found, skipping.`);
    return { table, skipped: true };
  }
  const isReadAdded = await ensureColumn(table, 'is_read', "`is_read` TINYINT(1) NOT NULL DEFAULT 0");
  await ensureColumn(table, 'read_at', "`read_at` DATETIME NULL");
  if (isReadAdded && backfillWhenAdded) {
    // Mark pre-existing rows as read so only genuinely new records create notifications.
    await query(`UPDATE \`${table}\` SET is_read = 1, read_at = COALESCE(read_at, NOW()) WHERE is_read = 0`);
    console.log(`Backfilled existing ${table} rows as read (no false-new notifications).`);
  }
  return { table, isReadAdded };
}

async function runNotificationsMigration() {
  console.log('Running notifications migration...');
  const tables = [
    'article_submissions',
    'contact_enquiries',
    'publisher_policy_enquiries',
    'editor_applications',
  ];

  const results = [];
  for (const table of tables) {
    try {
      results.push(await ensureTableNotifications(table));
    } catch (err) {
      console.error(`Notifications migration failed for ${table}:`, err.message);
      results.push({ table, error: err.message });
    }
  }

  console.log('Notifications migration completed.');
  return results;
}

let _notificationsEnsurePromise = null;
async function ensureNotificationColumns() {
  // Dedupe concurrent calls (e.g. multiple requests on cold start).
  if (_notificationsEnsurePromise) return _notificationsEnsurePromise;
  _notificationsEnsurePromise = runNotificationsMigration()
    .catch((err) => {
      console.error('ensureNotificationColumns failed:', err.message);
      return null;
    })
    .finally(() => {
      _notificationsEnsurePromise = null;
    });
  return _notificationsEnsurePromise;
}

module.exports = { runNotificationsMigration, ensureNotificationColumns };
