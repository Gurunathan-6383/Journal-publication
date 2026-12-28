const fs = require('fs');
const path = require('path');
const { pool } = require('../config/db');
const { runPublisherPoliciesMigration } = require('./publisherPoliciesMigration');
const { runJournalSidebarMigration } = require('./journalSidebarMigration');
const { runNotificationsMigration } = require('./notificationsMigration');
const { ensureArticleSubmissionLink } = require('../utils/articlePublish');
const { ensureJournalInfoColumns } = require('../utils/ensureJournalSchema');
const { ensureTrackSubmissionMenu } = require('../utils/ensureTrackSubmissionMenu');
const { ensureAboutContentRichText } = require('../utils/ensureAboutContent');
const { ensurePlainTextEmails } = require('../utils/ensurePlainTextEmails');

async function run() {
  const sql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  const conn = await pool.getConnection();
  try {
    console.log('Running migrations...');
    await conn.query(sql);
    console.log('Base schema migration completed.');
  } finally {
    conn.release();
  }

  try {
    await runPublisherPoliciesMigration();
    await runJournalSidebarMigration();
    await runNotificationsMigration();
    await ensureArticleSubmissionLink();
    await ensureJournalInfoColumns();
    await ensureTrackSubmissionMenu();
    await ensureAboutContentRichText();
    await ensurePlainTextEmails();
    console.log('Migrations completed successfully.');
  } finally {
    await pool.end();
  }
}

run().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
