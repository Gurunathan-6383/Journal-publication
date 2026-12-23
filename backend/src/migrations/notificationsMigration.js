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
  if (!(await columnExists(table, column))) {
    await query(`ALTER TABLE \`${table}\` ADD COLUMN ${ddl}`);
    console.log(`Added column ${table}.${column}`);
    return true;
  }
  return false;
}

async function runNotificationsMigration() {
  console.log('Running notifications migration...');

  // Article submissions unread tracking
  const subIsReadAdded = await ensureColumn('article_submissions', 'is_read', "`is_read` TINYINT(1) NOT NULL DEFAULT 0");
  await ensureColumn('article_submissions', 'read_at', "`read_at` DATETIME NULL");
  // If is_read was just added to an existing table, mark existing records as already read
  // so old submissions do NOT appear as new notifications.
  if (subIsReadAdded) {
    await query(`UPDATE article_submissions SET is_read = 1, read_at = COALESCE(read_at, NOW()) WHERE is_read = 0`);
    console.log('Backfilled existing article_submissions as read (no false-new notifications).');
  }

  // Contact enquiries unread tracking
  const conIsReadAdded = await ensureColumn('contact_enquiries', 'is_read', "`is_read` TINYINT(1) NOT NULL DEFAULT 0");
  await ensureColumn('contact_enquiries', 'read_at', "`read_at` DATETIME NULL");
  if (conIsReadAdded) {
    await query(`UPDATE contact_enquiries SET is_read = 1, read_at = COALESCE(read_at, NOW()) WHERE is_read = 0`);
    console.log('Backfilled existing contact_enquiries as read (no false-new notifications).');
  }

  // Publisher policy enquiries (table created by publisherPoliciesMigration, but be safe)
  if (await tableExists('publisher_policy_enquiries')) {
    const polIsReadAdded = await ensureColumn('publisher_policy_enquiries', 'is_read', "`is_read` TINYINT(1) NOT NULL DEFAULT 0");
    await ensureColumn('publisher_policy_enquiries', 'read_at', "`read_at` DATETIME NULL");
    if (polIsReadAdded) {
      await query(`UPDATE publisher_policy_enquiries SET is_read = 1, read_at = COALESCE(read_at, NOW()) WHERE is_read = 0`);
      console.log('Backfilled existing publisher_policy_enquiries as read (no false-new notifications).');
    }
  }

  // Editor applications unread tracking
  const edIsReadAdded = await ensureColumn('editor_applications', 'is_read', "`is_read` TINYINT(1) NOT NULL DEFAULT 0");
  await ensureColumn('editor_applications', 'read_at', "`read_at` DATETIME NULL");
  if (edIsReadAdded) {
    // Existing/reviewed applications must NOT be counted as new notifications.
    await query(`UPDATE editor_applications SET is_read = 1, read_at = COALESCE(read_at, NOW()) WHERE is_read = 0`);
    console.log('Backfilled existing editor_applications as read (no false-new notifications).');
  }

  console.log('Notifications migration completed.');
}

module.exports = { runNotificationsMigration };
