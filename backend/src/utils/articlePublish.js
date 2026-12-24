const { pool, query } = require('../config/db');
const { makeSlug } = require('./slug');

let ensured = false;
let ensurePromise = null;

async function columnExists(table, column) {
  const rows = await query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [table, column]
  );
  return Number(rows[0]?.c || 0) > 0;
}

async function indexExists(table, indexName) {
  const rows = await query(
    `SELECT COUNT(*) AS c FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND INDEX_NAME = ?`,
    [table, indexName]
  );
  return Number(rows[0]?.c || 0) > 0;
}

async function doEnsure() {
  try {
    if (!(await columnExists('articles', 'submission_id'))) {
      try {
        await query('ALTER TABLE `articles` ADD COLUMN `submission_id` INT NULL');
        console.log('Added column articles.submission_id');
      } catch (err) {
        if (!(err?.code === 'ER_DUP_FIELDNAME' || /duplicate column/i.test(String(err?.message || '')))) {
          console.error('Failed to add articles.submission_id:', err.message);
          return false;
        }
      }
    }
    if (!(await indexExists('articles', 'uniq_article_submission'))) {
      try {
        await query('ALTER TABLE `articles` ADD UNIQUE KEY `uniq_article_submission` (`submission_id`)');
        console.log('Added unique index uniq_article_submission');
      } catch (err) {
        console.error('Failed to add unique index uniq_article_submission (non-fatal):', err.message);
      }
    }
    return true;
  } catch (err) {
    console.error('ensureArticleSubmissionLink failed:', err.message);
    return false;
  }
}

// Idempotent runtime migration: links an auto-published article back to its submission.
async function ensureArticleSubmissionLink() {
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

function todayDateString() {
  return new Date().toISOString().slice(0, 10);
}

function splitCoAuthors(value) {
  if (!value) return [];
  return String(value)
    .split(/[;,]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

async function uniqueSlug(conn, journalId, base, excludeId) {
  let slug = base;
  for (let i = 0; i < 50; i++) {
    let rows;
    if (excludeId) {
      [rows] = await conn.execute(
        'SELECT id FROM articles WHERE journal_id = ? AND slug = ? AND id != ? LIMIT 1',
        [journalId, slug, excludeId]
      );
    } else {
      [rows] = await conn.execute(
        'SELECT id FROM articles WHERE journal_id = ? AND slug = ? LIMIT 1',
        [journalId, slug]
      );
    }
    if (!rows.length) return slug;
    slug = `${base}-${i + 2}`;
  }
  return `${base}-${Date.now().toString().slice(-6)}`;
}

/**
 * Keeps the public article record in sync with its submission.
 * - When a submission is set to 'Published', creates (or re-publishes) exactly one
 *   article in the submission's journal and publishes it.
 * - When the submission is moved away from 'Published', the linked article is set
 *   to 'draft' so it disappears from the public site without losing data.
 */
async function syncSubmissionArticle(submission) {
  if (!submission || !submission.id) return null;
  const columnReady = await ensureArticleSubmissionLink();
  if (!columnReady) {
    console.warn('Auto-publish skipped: articles.submission_id column is unavailable.');
    return null;
  }

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [existingRows] = await conn.execute(
      'SELECT * FROM articles WHERE submission_id = ? LIMIT 1',
      [submission.id]
    );
    const existing = existingRows[0] || null;

    if (submission.status !== 'Published') {
      if (existing && existing.status !== 'draft') {
        await conn.execute("UPDATE articles SET status = 'draft' WHERE id = ?", [existing.id]);
      }
      await conn.commit();
      return existing ? existing.id : null;
    }

    if (!submission.journal_id) {
      await conn.commit();
      return null;
    }

    const receivedDate = submission.submitted_at ? String(submission.submitted_at).slice(0, 10) : null;
    const today = todayDateString();
    const pdfPath = submission.manuscript_file || null;

    let articleId;
    if (existing) {
      articleId = existing.id;
      let slug = existing.slug;
      if (Number(existing.journal_id) !== Number(submission.journal_id)) {
        slug = await uniqueSlug(conn, submission.journal_id, makeSlug(submission.manuscript_title, 'article'), articleId);
      }
      await conn.execute(
        `UPDATE articles SET
           journal_id = ?, title = ?, slug = ?, article_type = ?, abstract = ?, keywords = ?,
           received_date = COALESCE(received_date, ?),
           accepted_date = COALESCE(accepted_date, ?),
           published_date = COALESCE(published_date, ?),
           pdf_path = COALESCE(pdf_path, ?),
           status = 'published'
         WHERE id = ?`,
        [
          submission.journal_id,
          submission.manuscript_title,
          slug,
          submission.article_type || 'Research Article',
          submission.abstract || null,
          submission.keywords || null,
          receivedDate,
          today,
          today,
          pdfPath,
          articleId,
        ]
      );
    } else {
      const baseSlug = makeSlug(submission.manuscript_title, 'article');
      const slug = await uniqueSlug(conn, submission.journal_id, baseSlug, null);
      const [result] = await conn.execute(
        `INSERT INTO articles
           (journal_id, volume_id, issue_id, title, slug, article_type, abstract, keywords,
            received_date, accepted_date, published_date, pdf_path, status, submission_id)
         VALUES (?, NULL, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'published', ?)`,
        [
          submission.journal_id,
          submission.manuscript_title,
          slug,
          submission.article_type || 'Research Article',
          submission.abstract || null,
          submission.keywords || null,
          receivedDate,
          today,
          today,
          pdfPath,
          submission.id,
        ]
      );
      articleId = result.insertId;
    }

    // Create authors from the submission only when the article has none yet.
    // This preserves any author edits made later in Article Management.
    const [authorCountRows] = await conn.execute(
      'SELECT COUNT(*) AS c FROM article_authors WHERE article_id = ?',
      [articleId]
    );
    if (Number(authorCountRows[0]?.c || 0) === 0) {
      const mainName = String(submission.author_name || '').trim();
      const coAuthors = splitCoAuthors(submission.co_authors)
        .filter((name) => name.toLowerCase() !== mainName.toLowerCase());
      const authors = [
        {
          name: mainName,
          affiliation: submission.institution || null,
          email: submission.author_email || null,
          is_corresponding: 1,
        },
        ...coAuthors.map((name) => ({
          name,
          affiliation: null,
          email: null,
          is_corresponding: 0,
        })),
      ].filter((a) => a.name);

      for (let i = 0; i < authors.length; i++) {
        const a = authors[i];
        await conn.execute(
          `INSERT INTO article_authors (article_id, name, affiliation, is_corresponding, email, sort_order)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [articleId, a.name.slice(0, 200), a.affiliation, a.is_corresponding, a.email, i]
        );
      }
    }

    await conn.commit();
    return articleId;
  } catch (err) {
    try { await conn.rollback(); } catch (_) { /* ignore */ }
    throw err;
  } finally {
    conn.release();
  }
}

async function removeSubmissionArticle(submissionId) {
  const columnReady = await ensureArticleSubmissionLink();
  if (!columnReady) return;
  try {
    await query('DELETE FROM articles WHERE submission_id = ?', [submissionId]);
  } catch (err) {
    console.error(`Failed to remove article for deleted submission ${submissionId}:`, err.message);
  }
}

module.exports = { ensureArticleSubmissionLink, syncSubmissionArticle, removeSubmissionArticle };
