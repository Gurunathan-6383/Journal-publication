const { query } = require('../config/db');

// Parse optional mark-as-read cutoff from request body into Unix epoch seconds.
// SQL comparisons use UNIX_TIMESTAMP(<created column>) so they are immune to
// differences between the client's timezone, Node's timezone and MySQL's session timezone.
function parseReadCutoff(body) {
  const raw = body?.before;
  if (!raw) return null;
  const date = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  return Math.floor(date.getTime() / 1000);
}

function isUnknownColumnError(err) {
  return !!(err && (err.code === 'ER_BAD_FIELD_ERROR' || /unknown column/i.test(String(err.message || ''))));
}

async function ensureNotificationColumnsLazy() {
  // Lazy require to avoid circular dependency issues at module load time.
  const { ensureNotificationColumns } = require('../migrations/notificationsMigration');
  return ensureNotificationColumns();
}

async function safeUnreadCount(table) {
  try {
    const rows = await query(`SELECT COUNT(*) AS cnt FROM \`${table}\` WHERE is_read = 0`);
    return Number(rows[0]?.cnt || 0);
  } catch (err) {
    if (isUnknownColumnError(err)) {
      await ensureNotificationColumnsLazy();
      try {
        const rows = await query(`SELECT COUNT(*) AS cnt FROM \`${table}\` WHERE is_read = 0`);
        return Number(rows[0]?.cnt || 0);
      } catch (_) {
        return 0;
      }
    }
    throw err;
  }
}

/**
 * Mark rows as read for a notification table.
 * - table: table name
 * - createdColumn: timestamp column used for cutoff comparison (created_at / submitted_at)
 * - body: request body (may contain { before })
 */
async function markTableRead({ table, createdColumn, body }) {
  const before = parseReadCutoff(body);

  const runUpdate = async ({ withReadAt }) => {
    const setClause = withReadAt
      ? 'SET is_read = 1, read_at = COALESCE(read_at, NOW())'
      : 'SET is_read = 1';
    if (before !== null) {
      await query(
        `UPDATE \`${table}\` ${setClause} WHERE is_read = 0 AND UNIX_TIMESTAMP(\`${createdColumn}\`) <= ?`,
        [before]
      );
    } else {
      await query(`UPDATE \`${table}\` ${setClause} WHERE is_read = 0`);
    }
  };

  try {
    await runUpdate({ withReadAt: true });
  } catch (err) {
    if (isUnknownColumnError(err)) {
      // Ensure columns exist, then retry. If read_at is still problematic, fall back to is_read only.
      await ensureNotificationColumnsLazy();
      try {
        await runUpdate({ withReadAt: true });
      } catch (err2) {
        if (isUnknownColumnError(err2)) {
          await runUpdate({ withReadAt: false });
        } else {
          throw err2;
        }
      }
    } else {
      throw err;
    }
  }

  const unreadCount = await safeUnreadCount(table);
  return { unreadCount, before };
}

module.exports = { parseReadCutoff, markTableRead, safeUnreadCount, isUnknownColumnError };
