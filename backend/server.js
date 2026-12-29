const path = require('path');
const dotenv = require('dotenv');

// Load environment variables from backend/.env regardless of process CWD.
dotenv.config({ path: path.join(__dirname, '.env') });

const app = require('./src/app');
const { ping, formatDbError } = require('./src/config/db');
const { ensureNotificationColumns } = require('./src/migrations/notificationsMigration');
const { ensureArticleSubmissionLink } = require('./src/utils/articlePublish');
const { ensureJournalInfoColumns } = require('./src/utils/ensureJournalSchema');
const { ensureTrackSubmissionMenu } = require('./src/utils/ensureTrackSubmissionMenu');
const { ensureAboutContentRichText } = require('./src/utils/ensureAboutContent');
const { ensurePlainTextEmails } = require('./src/utils/ensurePlainTextEmails');
const { ensureArchiveSchema } = require('./src/utils/ensureArchiveSchema');

const PORT = process.env.PORT || 5000;

async function start() {
  let dbReady = false;
  try {
    await ping();
    dbReady = true;
    console.log('Database connected.');
  } catch (err) {
    const dbInfo = formatDbError(err);
    console.error('Database connection failed:', dbInfo ? dbInfo.logMessage : (err.message || err.code || err.name));
    console.error('Server will still start so you can fix .env or start MySQL and retry.');
  }

  // Auto-ensure notification columns on boot (idempotent). Prevents production
  // 500s / zeroed counts when migrations were not run manually (e.g. Render deploys).
  if (dbReady) {
    try {
      await ensureNotificationColumns();
    } catch (err) {
      console.error('Notification column auto-migration failed (non-fatal):', err.message);
    }
    try {
      await ensureArticleSubmissionLink();
    } catch (err) {
      console.error('Article submission link auto-migration failed (non-fatal):', err.message);
    }
    try {
      await ensureJournalInfoColumns();
    } catch (err) {
      console.error('Journal info column auto-migration failed (non-fatal):', err.message);
    }
    try {
      await ensureTrackSubmissionMenu();
    } catch (err) {
      console.error('Track Submission menu auto-migration failed (non-fatal):', err.message);
    }
    try {
      await ensureAboutContentRichText();
    } catch (err) {
      console.error('About the Journal rich-text auto-migration failed (non-fatal):', err.message);
    }
    try {
      await ensurePlainTextEmails();
    } catch (err) {
      console.error('Plain-text email cleanup auto-migration failed (non-fatal):', err.message);
    }
    try {
      await ensureArchiveSchema();
    } catch (err) {
      console.error('Archive schema auto-migration failed (non-fatal):', err.message);
    }
  }

  app.listen(PORT, () => {
    console.log(`S3 Publications API listening on port ${PORT}`);
  });
}

start();
