const { query } = require('../config/db');
const { stripEmailLinks } = require('./sanitizeHtml');

const HTML_COLUMNS = [
  ['editorial_board', ['bio', 'research_interests']],
  ['journal_pages', ['content']],
  ['journal_menu_items', ['content']],
  ['journals', [
    'description', 'aims_scope', 'author_guidelines', 'reviewer_guidelines',
    'editor_guidelines', 'publication_ethics', 'open_access_policy',
    'plagiarism_policy', 'publication_charges', 'indexing_info',
  ]],
  ['announcements', ['content']],
  ['publisher_policies', ['content']],
];

function hasEmailLink(value) {
  const s = String(value ?? '');
  return /mailto:/i.test(s) || /<(?:a|u|span|font)\b[^>]*>/i.test(s) && /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(s);
}

// Idempotent one-time cleanup of existing email hyperlinks stored in the DB.
// Only touches content that contains a mailto: link or an email with
// underline/colour markup; all other content and links are left untouched.
async function ensurePlainTextEmails() {
  let cleaned = 0;

  for (const [table, columns] of HTML_COLUMNS) {
    for (const col of columns) {
      try {
        const rows = await query(`SELECT id, \`${col}\` AS val FROM \`${table}\``);
        for (const row of rows) {
          const val = row.val;
          if (!val || !hasEmailLink(val)) continue;
          const next = stripEmailLinks(val);
          if (next !== val) {
            await query(`UPDATE \`${table}\` SET \`${col}\` = ? WHERE id = ?`, [next, row.id]);
            cleaned += 1;
          }
        }
      } catch (err) {
        // Table or column may not exist in older installations; skip safely.
        if (!/ER_BAD_FIELD_ERROR|ER_NO_SUCH_TABLE|ER_BAD_TABLE_ERROR/i.test(err.message || '')) throw err;
      }
    }
  }

  try {
    const sRows = await query("SELECT id, setting_value FROM website_settings WHERE setting_key = 'about_content'");
    for (const row of sRows) {
      if (!hasEmailLink(row.setting_value)) continue;
      const next = stripEmailLinks(row.setting_value);
      if (next !== row.setting_value) {
        await query('UPDATE website_settings SET setting_value = ? WHERE id = ?', [next, row.id]);
        cleaned += 1;
      }
    }
  } catch (err) {
    if (!/ER_BAD_FIELD_ERROR|ER_NO_SUCH_TABLE/i.test(err.message || '')) throw err;
  }

  // Editorial board email column must always be plain text, never markup/mailto.
  try {
    const board = await query('SELECT id, email FROM editorial_board');
    for (const row of board) {
      const val = row.email;
      if (!val) continue;
      const next = stripEmailLinks(String(val)).replace(/<[^>]*>/g, '').trim();
      if (next !== val) {
        await query('UPDATE editorial_board SET email = ? WHERE id = ?', [next, row.id]);
        cleaned += 1;
      }
    }
  } catch (err) {
    if (!/ER_NO_SUCH_TABLE|ER_BAD_FIELD_ERROR/i.test(err.message || '')) throw err;
  }

  if (cleaned > 0) console.log(`Removed email hyperlinks/underline styling from ${cleaned} stored content field(s).`);
}

module.exports = { ensurePlainTextEmails };
