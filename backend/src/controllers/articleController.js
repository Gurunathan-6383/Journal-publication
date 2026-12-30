const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { makeSlug } = require('../utils/slug');
const { toPublicPath } = require('../middleware/upload');
const { ensureArchiveSchema } = require('../utils/ensureArchiveSchema');
const { plainTextToHtml } = require('../utils/sanitizeHtml');

function parseAuthors(input) {
  if (!input) return [];
  if (Array.isArray(input)) {
    // When repeated multipart fields are sent, Express groups them into an array
    // of strings (some of which may be serialized JSON arrays). Flatten safely.
    if (input.every((x) => x && typeof x === 'object')) return input;
    const out = [];
    for (const item of input) {
      if (item && typeof item === 'object') { out.push(item); continue; }
      if (typeof item !== 'string' || !item.trim() || item.trim() === '[object Object]') continue;
      try {
        const parsed = JSON.parse(item);
        if (Array.isArray(parsed)) out.push(...parsed.filter((x) => x && typeof x === 'object'));
        else if (parsed && typeof parsed === 'object') out.push(parsed);
      } catch { /* ignore malformed fragment */ }
    }
    return out;
  }
  try { const v = JSON.parse(input); return Array.isArray(v) ? v : []; } catch { return []; }
}

function toBool(value, fallback = false) {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  const s = String(value).trim().toLowerCase();
  if (['0', 'false', 'no', 'off'].includes(s)) return false;
  if (['1', 'true', 'yes', 'on'].includes(s)) return true;
  return fallback;
}

function toBool01(value, fallback = 0) {
  return toBool(value, Boolean(fallback)) ? 1 : 0;
}

function cleanDate(value, fallback = null) {
  if (value === undefined) return fallback;
  if (value === null || String(value).trim() === '') return null;
  const s = String(value).trim().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return fallback;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s ? s : fallback;
}

function normalizeStatus(value, fallback = 'draft') {
  if (value === undefined || value === null || String(value).trim() === '') return fallback;
  const s = String(value).trim().toLowerCase();
  if (s === '1') return 'published';
  if (s === '0') return 'draft';
  return ['draft', 'published', 'archived'].includes(s) ? s : fallback;
}

function normalizeDoi(value) {
  if (value === undefined || value === null) return null;
  let s = String(value).trim();
  if (!s) return null;
  s = s.replace(/^(?:https?:\/\/)?(?:dx\.)?doi\.org\//i, '').replace(/^doi:\s*/i, '').trim();
  return s || null;
}

function doiToUrl(doi) {
  if (!doi) return null;
  const s = String(doi).trim();
  if (/^https?:\/\//i.test(s)) return s;
  return `https://doi.org/${normalizeDoi(s)}`;
}

function parsePagesRange(pages) {
  if (!pages) return { start: '', end: '' };
  const parts = String(pages).split(/\s*[-–—]\s*/);
  if (parts.length >= 2) return { start: parts[0] || '', end: parts.slice(1).join('-') || '' };
  return { start: String(pages).trim(), end: '' };
}

function resolvePages(b, existingPages) {
  const old = parsePagesRange(existingPages);
  if (b.start_page !== undefined || b.end_page !== undefined) {
    const start = b.start_page !== undefined ? String(b.start_page ?? '').trim() : old.start;
    const end = b.end_page !== undefined ? String(b.end_page ?? '').trim() : old.end;
    if (start && end) return `${start}-${end}`;
    return start || end || null;
  }
  if (b.pages !== undefined) return b.pages && String(b.pages).trim() ? String(b.pages).trim() : null;
  return existingPages;
}

function pickUploadFile(req, field) {
  if (req.files && !Array.isArray(req.files) && req.files[field] && req.files[field][0]) return req.files[field][0];
  if (field === 'pdf_file' && req.file) return req.file; // legacy single-upload
  return null;
}

function assertArticleFileType(file, kind) {
  if (!file) return;
  const mime = String(file.mimetype || '').toLowerCase();
  const name = String(file.originalname || '').toLowerCase();
  if (kind === 'pdf') {
    const ok = mime === 'application/pdf' || name.endsWith('.pdf');
    if (!ok) throw new AppError('Article PDF must be a .pdf file.', 400);
    return;
  }
  if (kind === 'word') {
    const ok = mime === 'application/msword'
      || mime === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      || name.endsWith('.doc') || name.endsWith('.docx');
    if (!ok) throw new AppError('Article Word document must be a .doc or .docx file.', 400);
  }
}

async function resolvePlacement(journalIdInput, volumeIdInput, issueIdInput, old = null) {
  const journalId = journalIdInput !== undefined && journalIdInput !== null && journalIdInput !== ''
    ? Number(journalIdInput)
    : (old ? Number(old.journal_id) : null);
  if (!journalId) throw new AppError('Journal is required.', 400);

  const jRows = await query('SELECT id FROM journals WHERE id = ? LIMIT 1', [journalId]);
  if (!jRows.length) throw new AppError('Selected journal was not found.', 400);

  let issueId;
  if (issueIdInput !== undefined) {
    issueId = issueIdInput === null || issueIdInput === '' || issueIdInput === 'null' ? null : Number(issueIdInput);
  } else {
    issueId = old && old.issue_id ? Number(old.issue_id) : null;
  }

  let volumeId;
  if (volumeIdInput !== undefined) {
    volumeId = volumeIdInput === null || volumeIdInput === '' || volumeIdInput === 'null' ? null : Number(volumeIdInput);
  } else {
    volumeId = old && old.volume_id ? Number(old.volume_id) : null;
  }

  if (issueId) {
    const iRows = await query('SELECT id, journal_id, volume_id FROM issues WHERE id = ? LIMIT 1', [issueId]);
    if (!iRows.length) throw new AppError('Selected issue was not found.', 400);
    if (Number(iRows[0].journal_id) !== journalId) throw new AppError('Selected issue does not belong to the selected journal.', 400);
    volumeId = iRows[0].volume_id ? Number(iRows[0].volume_id) : volumeId;
  }

  if (volumeId) {
    const vRows = await query('SELECT id, journal_id FROM volumes WHERE id = ? LIMIT 1', [volumeId]);
    if (!vRows.length) throw new AppError('Selected volume was not found.', 400);
    if (Number(vRows[0].journal_id) !== journalId) throw new AppError('Selected volume does not belong to the selected journal.', 400);
  }

  return { journalId, volumeId: volumeId || null, issueId: issueId || null };
}

async function assertNoDuplicateArticle(journalId, doi, title, issueId, excludeId = null, { checkDoi = true, checkTitle = true } = {}) {
  if (checkDoi && doi) {
    const params = [journalId, doi];
    let sql = `SELECT id FROM articles WHERE journal_id = ? AND doi IS NOT NULL AND doi <> ''
               AND LOWER(REPLACE(REPLACE(REPLACE(TRIM(doi), 'https://doi.org/', ''), 'http://doi.org/', ''), 'doi:', '')) = LOWER(?)`;
    if (excludeId) { sql += ' AND id != ?'; params.push(excludeId); }
    sql += ' LIMIT 1';
    const dup = await query(sql, params);
    if (dup.length) throw new AppError('An article with this DOI already exists in this journal.', 409);
  }
  if (checkTitle && title) {
    const params = [journalId, String(title).trim()];
    let sql = 'SELECT id FROM articles WHERE journal_id = ? AND LOWER(TRIM(title)) = LOWER(?)';
    if (issueId !== undefined) { sql += ' AND (issue_id <=> ?)'; params.push(issueId); }
    if (excludeId) { sql += ' AND id != ?'; params.push(excludeId); }
    sql += ' LIMIT 1';
    const dup = await query(sql, params);
    if (dup.length) throw new AppError('An article with this title already exists in this issue. Edit the existing article instead.', 409);
  }
}

async function buildUniqueSlug(journalId, baseSlug, excludeId = null) {
  const base = makeSlug(baseSlug, 'article');
  let candidate = base;
  let suffix = 2;
  while (true) {
    const params = [journalId, candidate];
    let sql = 'SELECT id FROM articles WHERE journal_id = ? AND slug = ?';
    if (excludeId) { sql += ' AND id != ?'; params.push(excludeId); }
    sql += ' LIMIT 1';
    const rows = await query(sql, params);
    if (!rows.length) return candidate;
    candidate = `${base}-${suffix++}`;
  }
}

async function saveAuthors(articleId, authorsInput) {
  await query('DELETE FROM article_authors WHERE article_id = ?', [articleId]);
  const authors = parseAuthors(authorsInput);
  let order = 0;
  for (const raw of authors) {
    const name = raw && raw.name ? String(raw.name).trim() : '';
    if (!name) continue;
    await query(
      `INSERT INTO article_authors (article_id, name, affiliation, is_corresponding, email, sort_order) VALUES (?, ?, ?, ?, ?, ?)`,
      [
        articleId,
        name,
        raw.affiliation ? String(raw.affiliation).trim() : null,
        toBool01(raw.is_corresponding, 0),
        raw.email ? String(raw.email).trim() : null,
        order++,
      ]
    );
  }
}

async function getFullArticle(id) {
  const rows = await query(
    `SELECT a.*, j.name AS journal_name, j.slug AS journal_slug,
            v.volume_number, v.year AS volume_year, v.display_name AS volume_display_name,
            i.issue_number, i.title AS issue_title, i.period AS issue_period, i.year AS issue_year,
            COALESCE(i.year, v.year, YEAR(a.published_date), YEAR(a.created_at)) AS publication_year
     FROM articles a
     JOIN journals j ON j.id = a.journal_id
     LEFT JOIN volumes v ON v.id = a.volume_id
     LEFT JOIN issues i ON i.id = a.issue_id
     WHERE a.id = ? LIMIT 1`,
    [id]
  );
  if (!rows.length) return null;
  const article = rows[0];
  article.doi_url_effective = article.doi_url || doiToUrl(article.doi);
  article.authors = await query('SELECT * FROM article_authors WHERE article_id = ? ORDER BY sort_order ASC, id ASC', [article.id]);
  return article;
}

exports.list = asyncHandler(async (req, res) => {
  await ensureArchiveSchema();
  const { journal_id, issue_id, volume_id, q, status } = req.query;
  let sql = `SELECT a.*, j.name AS journal_name, j.slug AS journal_slug,
                    v.volume_number, v.year AS volume_year, v.display_name AS volume_display_name,
                    i.issue_number, i.title AS issue_title, i.period AS issue_period, i.year AS issue_year,
                    COALESCE(i.year, v.year, YEAR(a.published_date), YEAR(a.created_at)) AS publication_year
             FROM articles a
             JOIN journals j ON j.id = a.journal_id
             LEFT JOIN volumes v ON v.id = a.volume_id
             LEFT JOIN issues i ON i.id = a.issue_id
             WHERE 1=1`;
  const params = [];
  if (journal_id) { sql += ' AND a.journal_id = ?'; params.push(journal_id); }
  if (issue_id) { sql += ' AND a.issue_id = ?'; params.push(issue_id); }
  if (volume_id) { sql += ' AND a.volume_id = ?'; params.push(volume_id); }
  if (status) { sql += ' AND a.status = ?'; params.push(String(status).toLowerCase()); }
  if (q && String(q).trim()) {
    const like = `%${String(q).trim()}%`;
    sql += ` AND (a.title LIKE ? OR a.doi LIKE ? OR a.keywords LIKE ? OR EXISTS (SELECT 1 FROM article_authors aa WHERE aa.article_id = a.id AND aa.name LIKE ?))`;
    params.push(like, like, like, like);
  }
  sql += ' ORDER BY a.sort_order ASC, COALESCE(a.published_date, a.created_at) DESC, a.id DESC';
  const rows = await query(sql, params);
  if (rows.length) {
    const ids = rows.map((r) => r.id);
    const placeholders = ids.map(() => '?').join(',');
    const allAuthors = await query(
      `SELECT * FROM article_authors WHERE article_id IN (${placeholders}) ORDER BY sort_order ASC, id ASC`,
      ids
    );
    const byArticle = new Map(ids.map((id) => [Number(id), []]));
    for (const author of allAuthors) {
      const list = byArticle.get(Number(author.article_id));
      if (list) list.push(author);
    }
    for (const art of rows) art.authors = byArticle.get(Number(art.id)) || [];
  }
  res.json({ success: true, articles: rows });
});

exports.getOne = asyncHandler(async (req, res) => {
  await ensureArchiveSchema();
  const article = await getFullArticle(req.params.id);
  if (!article) throw new AppError('Article not found.', 404);
  res.json({ success: true, article });
});

exports.create = asyncHandler(async (req, res) => {
  await ensureArchiveSchema();
  const b = req.body;
  const title = String(b.title || '').trim();
  if (!b.journal_id || !title) throw new AppError('Journal and title are required.', 400);

  const { journalId, volumeId, issueId } = await resolvePlacement(b.journal_id, b.volume_id, b.issue_id, null);
  const doi = normalizeDoi(b.doi);
  await assertNoDuplicateArticle(journalId, doi, title, issueId);

  const slug = await buildUniqueSlug(journalId, b.slug || title);
  const pdfFile = pickUploadFile(req, 'pdf_file');
  const wordFile = pickUploadFile(req, 'word_file');
  assertArticleFileType(pdfFile, 'pdf');
  assertArticleFileType(wordFile, 'word');
  const pdfPath = pdfFile ? toPublicPath(pdfFile) : (b.pdf_path || null);
  const wordPath = wordFile ? toPublicPath(wordFile) : (b.word_path || null);
  const allowExport = b.allow_export !== undefined ? toBool01(b.allow_export, 0) : 0;
  const status = normalizeStatus(b.status, 'published');
  const doiUrl = b.doi_url !== undefined && String(b.doi_url || '').trim()
    ? String(b.doi_url).trim()
    : doiToUrl(doi);
  const pages = resolvePages(b, null);

  const result = await query(
    `INSERT INTO articles
     (journal_id, volume_id, issue_id, title, slug, article_type, abstract, keywords, doi, doi_url, pages,
      received_date, revised_date, accepted_date, published_date, content, pdf_path, word_path, status, is_featured, allow_export, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      journalId, volumeId, issueId, title, slug,
      b.article_type ? String(b.article_type).trim() : 'Research Article',
      b.abstract !== undefined && b.abstract !== '' ? plainTextToHtml(b.abstract) : null,
      b.keywords ? String(b.keywords).trim() : null,
      doi, doiUrl, pages,
      cleanDate(b.received_date, null), cleanDate(b.revised_date, null), cleanDate(b.accepted_date, null), cleanDate(b.published_date, null),
      b.content !== undefined && b.content !== '' ? plainTextToHtml(b.content) : null,
      pdfPath, wordPath, status, toBool01(b.is_featured, 0), allowExport,
      b.sort_order !== undefined && b.sort_order !== '' ? Number(b.sort_order) || 0 : 0,
    ]
  );
  const articleId = result.insertId;
  if (b.authors !== undefined) await saveAuthors(articleId, b.authors);

  const article = await getFullArticle(articleId);
  res.status(201).json({ success: true, article });
});

exports.update = asyncHandler(async (req, res) => {
  await ensureArchiveSchema();
  const id = req.params.id;
  const existing = await query('SELECT * FROM articles WHERE id=? LIMIT 1', [id]);
  if (!existing.length) throw new AppError('Article not found.', 404);
  const b = req.body;
  const old = existing[0];

  const { journalId, volumeId, issueId } = await resolvePlacement(b.journal_id, b.volume_id, b.issue_id, old);
  const title = b.title !== undefined ? String(b.title).trim() : old.title;
  if (!title) throw new AppError('Article title is required.', 400);

  const oldDoiNorm = normalizeDoi(old.doi);
  const doi = b.doi !== undefined ? normalizeDoi(b.doi) : old.doi;
  const nextDoiNorm = normalizeDoi(doi);
  const doiChanged = String(nextDoiNorm || '').toLowerCase() !== String(oldDoiNorm || '').toLowerCase();
  const titleOrIssueChanged = title.trim() !== String(old.title || '').trim() || Number(issueId || 0) !== Number(old.issue_id || 0);
  await assertNoDuplicateArticle(journalId, nextDoiNorm, title, issueId, id, {
    checkDoi: doiChanged,
    checkTitle: titleOrIssueChanged,
  });

  let slug = old.slug;
  if (b.slug !== undefined && String(b.slug).trim() && String(b.slug).trim() !== old.slug) {
    slug = await buildUniqueSlug(journalId, b.slug, id);
  }

  const pdfFile = pickUploadFile(req, 'pdf_file');
  const wordFile = pickUploadFile(req, 'word_file');
  assertArticleFileType(pdfFile, 'pdf');
  assertArticleFileType(wordFile, 'word');

  const pdfPath = pdfFile
    ? toPublicPath(pdfFile)
    : (toBool(b.remove_pdf, false) ? null : (b.pdf_path !== undefined ? (b.pdf_path || null) : old.pdf_path));

  const wordPath = wordFile
    ? toPublicPath(wordFile)
    : (toBool(b.remove_word, false) ? null : (b.word_path !== undefined ? (b.word_path || null) : old.word_path));

  const allowExport = b.allow_export !== undefined && b.allow_export !== ''
    ? toBool01(b.allow_export, 0)
    : (old.allow_export ? 1 : 0);

  const providedDoiUrl = b.doi_url !== undefined ? String(b.doi_url || '').trim() : '';
  const oldDefaultDoiUrl = old.doi ? doiToUrl(old.doi) : '';
  // If the DOI changed but the caller only sent along the stale DOI URL, regenerate it.
  const doiUrl = (providedDoiUrl && !(doiChanged && (providedDoiUrl === old.doi_url || providedDoiUrl === oldDefaultDoiUrl)))
    ? providedDoiUrl
    : doiToUrl(doi);

  await query(
    `UPDATE articles SET
       journal_id=?, volume_id=?, issue_id=?, title=?, slug=?, article_type=?, abstract=?, keywords=?,
       doi=?, doi_url=?, pages=?, received_date=?, revised_date=?, accepted_date=?, published_date=?,
       content=?, pdf_path=?, word_path=?, status=?, is_featured=?, allow_export=?, sort_order=?
     WHERE id=?`,
    [
      journalId, volumeId, issueId, title, slug,
      b.article_type !== undefined ? (String(b.article_type).trim() || 'Research Article') : old.article_type,
      b.abstract !== undefined ? (b.abstract !== '' ? plainTextToHtml(b.abstract) : null) : old.abstract,
      b.keywords !== undefined ? (String(b.keywords || '').trim() || null) : old.keywords,
      doi, doiUrl, resolvePages(b, old.pages),
      cleanDate(b.received_date, old.received_date),
      cleanDate(b.revised_date, old.revised_date),
      cleanDate(b.accepted_date, old.accepted_date),
      cleanDate(b.published_date, old.published_date),
      b.content !== undefined ? (b.content !== '' ? plainTextToHtml(b.content) : null) : old.content,
      pdfPath,
      wordPath,
      normalizeStatus(b.status, old.status),
      b.is_featured !== undefined ? toBool01(b.is_featured, 0) : (old.is_featured ? 1 : 0),
      allowExport,
      b.sort_order !== undefined && b.sort_order !== '' ? Number(b.sort_order) || 0 : old.sort_order,
      id,
    ]
  );

  if (b.authors !== undefined) await saveAuthors(id, b.authors);

  const article = await getFullArticle(id);
  res.json({ success: true, article });
});

exports.reorder = asyncHandler(async (req, res) => {
  await ensureArchiveSchema();
  const { items, order } = req.body || {};
  if (Array.isArray(items)) {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (!it || !it.id) continue;
      await query('UPDATE articles SET sort_order = ? WHERE id = ?', [Number(it.sort_order ?? i + 1) || 0, it.id]);
    }
  } else if (Array.isArray(order)) {
    for (let i = 0; i < order.length; i++) {
      await query('UPDATE articles SET sort_order = ? WHERE id = ?', [i + 1, order[i]]);
    }
  }
  res.json({ success: true, message: 'Display order updated.' });
});

exports.remove = asyncHandler(async (req, res) => {
  const id = req.params.id;
  await query('DELETE FROM article_authors WHERE article_id=?', [id]);
  await query('DELETE FROM articles WHERE id=?', [id]);
  res.json({ success: true, message: 'Article deleted.' });
});
