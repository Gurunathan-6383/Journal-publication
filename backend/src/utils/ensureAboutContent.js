const { query } = require('../config/db');
const { sanitizeHtml, plainTextToHtml } = require('./sanitizeHtml');

// The Home Page "About the Journal" section previously rendered
// journals.description (rich HTML), while website_settings.about_content held
// plain text. Copy the live Home Page content into about_content once (only
// while it is still plain text) so Site Settings loads the exact content shown
// on the public Home Page and can save rich formatting without data loss.
async function ensureAboutContentRichText() {
  const rows = await query("SELECT setting_value FROM website_settings WHERE setting_key = 'about_content' LIMIT 1");
  const current = rows[0]?.setting_value ?? '';
  if (/<[a-z][\s\S]*>/i.test(String(current))) return; // already rich text

  let next = '';
  const jRows = await query('SELECT description FROM journals ORDER BY id ASC LIMIT 1');
  const journalDescription = jRows[0]?.description;
  if (journalDescription && String(journalDescription).trim()) {
    next = sanitizeHtml(journalDescription);
  } else {
    next = plainTextToHtml(current);
  }
  if (!next) return;

  await query(
    `INSERT INTO website_settings (setting_key, setting_value, setting_type)
     VALUES ('about_content', ?, 'text')
     ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
    [next]
  );
  console.log('Migrated Home Page About the Journal content to rich text in website_settings.about_content.');
}

module.exports = { ensureAboutContentRichText };
