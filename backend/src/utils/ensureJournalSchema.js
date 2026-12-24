const { query } = require('../config/db');

// Journal information fields. Most already exist in the base schema; this
// idempotently ensures production databases (MySQL/TiDB) have every column.
const JOURNAL_INFO_COLUMNS = [
  ['year_started', '`year_started` VARCHAR(20) NULL'],
  ['publication_frequency', '`publication_frequency` VARCHAR(120) NULL'],
  ['publication_format', '`publication_format` VARCHAR(120) NULL'],
  ['language', "`language` VARCHAR(80) NULL DEFAULT 'English'"],
  ['subject_area', '`subject_area` VARCHAR(255) NULL'],
  ['review_process', '`review_process` VARCHAR(255) NULL'],
  ['contact_email', '`contact_email` VARCHAR(190) NULL'],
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
    if (!(await tableExists('journals'))) return false;
    for (const [column, ddl] of JOURNAL_INFO_COLUMNS) {
      if (await columnExists('journals', column)) continue;
      try {
        await query(`ALTER TABLE \`journals\` ADD COLUMN ${ddl}`);
        console.log(`Added column journals.${column}`);
      } catch (err) {
        if (!(err?.code === 'ER_DUP_FIELDNAME' || /duplicate column/i.test(String(err?.message || '')))) {
          console.error(`Failed to add journals.${column}:`, err.message);
          return false;
        }
      }
    }
    return true;
  } catch (err) {
    console.error('ensureJournalInfoColumns failed:', err.message);
    return false;
  }
}

async function ensureJournalInfoColumns() {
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

module.exports = { ensureJournalInfoColumns, JOURNAL_INFO_COLUMNS };
