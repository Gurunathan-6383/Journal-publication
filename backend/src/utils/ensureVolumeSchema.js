const { query } = require('../config/db');

// Idempotently ensures production databases (MySQL/TiDB) have the optional
// display_name column used by Journal Volume Management.
const VOLUME_COLUMNS = [
  ['display_name', '`display_name` VARCHAR(255) NULL'],
];

async function columnExists(table, column) {
  const rows = await query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  return Number(rows[0]?.c || 0) > 0;
}

let ensurePromise = null;

async function doEnsure() {
  for (const [column, ddl] of VOLUME_COLUMNS) {
    if (await columnExists('volumes', column)) continue;
    try {
      await query(`ALTER TABLE \`volumes\` ADD COLUMN ${ddl}`);
      console.log(`Added column volumes.${column}`);
    } catch (err) {
      if (!(err?.code === 'ER_DUP_FIELDNAME' || /duplicate column/i.test(String(err?.message || '')))) {
        throw err;
      }
    }
  }
  return true;
}

async function ensureVolumeColumns() {
  if (ensurePromise) return ensurePromise;
  ensurePromise = doEnsure()
    .catch((err) => {
      console.error('ensureVolumeColumns failed:', err.message);
      return false;
    })
    .finally(() => {
      ensurePromise = null;
    });
  return ensurePromise;
}

module.exports = { ensureVolumeColumns };
