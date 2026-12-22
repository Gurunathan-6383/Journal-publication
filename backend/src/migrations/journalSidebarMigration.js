const { query } = require('../config/db');

async function columnExists(table, column) {
  const rows = await query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  return Number(rows[0].c) > 0;
}

async function ensureColumn(table, column, ddl) {
  if (!(await columnExists(table, column))) {
    await query(`ALTER TABLE \`${table}\` ADD COLUMN ${ddl}`);
    console.log(`Added column ${table}.${column}`);
  }
}

async function runJournalSidebarMigration() {
  console.log('Running journal sidebar migration...');
  await ensureColumn('journal_menu_items', 'page_title', '`page_title` VARCHAR(255) NULL AFTER label');
  await ensureColumn('journal_menu_items', 'page_heading', '`page_heading` VARCHAR(255) NULL AFTER page_title');
  await ensureColumn('journal_menu_items', 'page_description', '`page_description` TEXT NULL AFTER page_heading');
  await ensureColumn('journal_menu_items', 'seo_title', '`seo_title` VARCHAR(255) NULL AFTER content');
  await ensureColumn('journal_menu_items', 'seo_description', '`seo_description` TEXT NULL AFTER seo_title');
  await ensureColumn('journal_menu_items', 'status', "`status` ENUM('draft','published') NOT NULL DEFAULT 'published' AFTER is_active");
  await query("UPDATE journal_menu_items SET status = CASE WHEN is_active = 1 THEN 'published' ELSE 'draft' END WHERE status IS NULL OR status = ''");
  console.log('Journal sidebar migration completed.');
}

module.exports = { runJournalSidebarMigration };
