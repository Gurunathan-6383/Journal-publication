const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { makeSlug } = require('../utils/slug');
const { toPublicPath } = require('../middleware/upload');

function parseAuthors(input) {
  if (!input) return [];
  if (Array.isArray(input)) return input;
  try { const v = JSON.parse(input); return Array.isArray(v) ? v : []; } catch { return []; }
}

exports.list = asyncHandler(async (req, res) => {
  const { journal_id, issue_id, volume_id, q, status } = req.query;
  let sql = `SELECT a.*, j.name AS journal_name, j.slug AS journal_slug, v.volume_number, i.issue_number
             FROM articles a
             JOIN journals j ON j.id = a.journal_id
             LEFT JOIN volumes v ON v.id = a.volume_id
             LEFT JOIN issues i ON i.id = a.issue_id
             WHERE 1=1`;
  const params = [];
  if (journal_id) { sql += ' AND a.journal_id = ?'; params.push(journal_id); }
  if (issue_id) { sql += ' AND a.issue_id = ?'; params.push(issue_id); }
  if (volume_id) { sql += ' AND a.volume_id = ?'; params.push(volume_id); }
  if (status) { sql += ' AND a.status = ?'; params.push(status); }
  if (q) { sql += ' AND (a.title LIKE ? OR a.doi LIKE ? OR a.keywords LIKE ?)'; params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  sql += ' ORDER BY COALESCE(a.published_date, a.created_at) DESC, a.id DESC';
  const rows = await query(sql, params);
  for (const art of rows) {
    art.authors = await query('SELECT * FROM article_authors WHERE article_id = ? ORDER BY sort_order ASC, id ASC', [art.id]);
  }
  res.json({ success: true, articles: rows });
});

exports.getOne = asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM articles WHERE id = ? LIMIT 1', [req.params.id]);
  if (!rows.length) throw new AppError('Article not found.', 404);
  const article = rows[0];
  article.authors = await query('SELECT * FROM article_authors WHERE article_id = ? ORDER BY sort_order ASC, id ASC', [article.id]);
  res.json({ success: true, article });
});

exports.create = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!b.journal_id || !b.title) throw new AppError('Journal and title are required.', 400);
  const slugBase = makeSlug(b.slug || b.title, 'article');
  let slug = slugBase;
  // ensure unique within journal
  const dup = await query('SELECT id FROM articles WHERE journal_id=? AND slug=? LIMIT 1', [b.journal_id, slug]);
  if (dup.length) slug = `${slugBase}-${Date.now().toString().slice(-5)}`;

  const pdfPath = req.file ? toPublicPath(req.file) : (b.pdf_path || null);
  const allowExport = b.allow_export === true || b.allow_export === 1 || b.allow_export === '1' || b.allow_export === 'true' ? 1 : 0;
  const result = await query(
    `INSERT INTO articles (journal_id, volume_id, issue_id, title, slug, article_type, abstract, keywords, doi, pages, received_date, accepted_date, published_date, pdf_path, status, is_featured, allow_export)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [b.journal_id, b.volume_id || null, b.issue_id || null, b.title, slug, b.article_type || 'Research Article', b.abstract || null, b.keywords || null,
     b.doi || null, b.pages || null, b.received_date || null, b.accepted_date || null, b.published_date || null, pdfPath, b.status || 'published', b.is_featured ? 1 : 0, allowExport]
  );
  const articleId = result.insertId;
  const authors = parseAuthors(b.authors);
  for (let i = 0; i < authors.length; i++) {
    const a = authors[i];
    if (!a || !a.name) continue;
    await query(
      `INSERT INTO article_authors (article_id, name, affiliation, is_corresponding, email, sort_order) VALUES (?, ?, ?, ?, ?, ?)`,
      [articleId, a.name, a.affiliation || null, a.is_corresponding ? 1 : 0, a.email || null, i]
    );
  }
  const rows = await query('SELECT * FROM articles WHERE id=?', [articleId]);
  rows[0].authors = await query('SELECT * FROM article_authors WHERE article_id=? ORDER BY sort_order ASC, id ASC', [articleId]);
  res.status(201).json({ success: true, article: rows[0] });
});

exports.update = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const existing = await query('SELECT * FROM articles WHERE id=? LIMIT 1', [id]);
  if (!existing.length) throw new AppError('Article not found.', 404);
  const b = req.body;
  const old = existing[0];
  let slug = old.slug;
  if (b.title || b.slug) {
    const base = makeSlug(b.slug || b.title, 'article');
    const dup = await query('SELECT id FROM articles WHERE journal_id=? AND slug=? AND id!=? LIMIT 1', [b.journal_id || old.journal_id, base, id]);
    slug = dup.length ? `${base}-${id}` : base;
  }
  const pdfPath = req.file ? toPublicPath(req.file) : (b.pdf_path ?? old.pdf_path);
  const allowExport = b.allow_export === undefined
    ? (old.allow_export ? 1 : 0)
    : (b.allow_export === true || b.allow_export === 1 || b.allow_export === '1' || b.allow_export === 'true' ? 1 : 0);
  await query(
    `UPDATE articles SET journal_id=?, volume_id=?, issue_id=?, title=?, slug=?, article_type=?, abstract=?, keywords=?, doi=?, pages=?, received_date=?, accepted_date=?, published_date=?, pdf_path=?, status=?, is_featured=?, allow_export=?
     WHERE id=?`,
    [b.journal_id ?? old.journal_id, b.volume_id || null, b.issue_id || null, b.title ?? old.title, slug, b.article_type ?? old.article_type, b.abstract ?? old.abstract,
     b.keywords ?? old.keywords, b.doi ?? old.doi, b.pages ?? old.pages, b.received_date || null, b.accepted_date || null, b.published_date || null, pdfPath, b.status ?? old.status, b.is_featured ? 1 : 0, allowExport, id]
  );

  if (b.authors !== undefined) {
    await query('DELETE FROM article_authors WHERE article_id=?', [id]);
    const authors = parseAuthors(b.authors);
    for (let i = 0; i < authors.length; i++) {
      const a = authors[i];
      if (!a || !a.name) continue;
      await query(`INSERT INTO article_authors (article_id, name, affiliation, is_corresponding, email, sort_order) VALUES (?, ?, ?, ?, ?, ?)`,
        [id, a.name, a.affiliation || null, a.is_corresponding ? 1 : 0, a.email || null, i]);
    }
  }

  const rows = await query('SELECT * FROM articles WHERE id=?', [id]);
  rows[0].authors = await query('SELECT * FROM article_authors WHERE article_id=? ORDER BY sort_order ASC, id ASC', [id]);
  res.json({ success: true, article: rows[0] });
});

exports.remove = asyncHandler(async (req, res) => {
  await query('DELETE FROM articles WHERE id=?', [req.params.id]);
  res.json({ success: true, message: 'Article deleted.' });
});
