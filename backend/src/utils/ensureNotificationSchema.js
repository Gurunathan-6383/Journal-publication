// Compatibility wrapper: delegates to the canonical idempotent notification
// column bootstrap in migrations/notificationsMigration.js so there is a single
// source of truth for runtime schema self-healing (MySQL + TiDB).
const { ensureNotificationColumns } = require('../migrations/notificationsMigration');

async function ensureNotificationSchema() {
  await ensureNotificationColumns();
}

module.exports = { ensureNotificationSchema };
