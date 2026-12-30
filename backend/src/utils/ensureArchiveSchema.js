const { query } = require('../config/db');
const { ensureVolumeColumns } = require('./ensureVolumeSchema');

// Idempotently ensures databases have the columns required by the three-level
// Archives system (Volumes -> Issues -> Articles) without dropping or altering
// any existing data.
const ARCHIVE_COLUMNS = [
  ['issues', 'period', '`period` VARCHAR(120) NULL'],
  ['issues', 'year', '`year` INT NULL'],
  ['articles', 'revised_date', '`revised_date` DATE NULL'],
  ['articles', 'doi_url', '`doi_url` VARCHAR(500) NULL'],
  ['articles', 'content', '`content` LONGTEXT NULL'],
  ['articles', 'sort_order', '`sort_order` INT NOT NULL DEFAULT 0'],
  ['articles', 'allow_export', '`allow_export` TINYINT(1) NOT NULL DEFAULT 0'],
  ['articles', 'word_path', '`word_path` VARCHAR(500) NULL'],
];

let ensured = false;
let ensurePromise = null;

async function columnExists(table, column) {
  const rows = await query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  return Number(rows[0]?.c || 0) > 0;
}

async function tableExists(table) {
  const rows = await query(
    `SELECT COUNT(*) AS c FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?`,
    [table]
  );
  return Number(rows[0]?.c || 0) > 0;
}

async function doEnsure() {
  try {
    await ensureVolumeColumns();
    for (const [table, column, ddl] of ARCHIVE_COLUMNS) {
      if (!(await tableExists(table))) continue;
      if (await columnExists(table, column)) continue;
      try {
        await query(`ALTER TABLE \`${table}\` ADD COLUMN ${ddl}`);
        console.log(`Added column ${table}.${column}`);
      } catch (err) {
        if (!(err?.code === 'ER_DUP_FIELDNAME' || /duplicate column/i.test(String(err?.message || '')))) {
          throw err;
        }
      }
    }
    return true;
  } catch (err) {
    console.error('ensureArchiveSchema failed:', err.message);
    return false;
  }
}

async function ensureArchiveSchema() {
  if (ensured) return true;
  if (ensurePromise) return ensurePromise;
  ensurePromise = doEnsure()
    .then((ok) => {
      ensured = ok;
      return ok;
    })
    .finally(() => {
      ensurePromise = null;
    });
  return ensurePromise;
}

module.exports = { ensureArchiveSchema };
