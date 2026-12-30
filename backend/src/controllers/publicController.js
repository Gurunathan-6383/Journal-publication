const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { sendMail } = require('../utils/mailer');
const { ensureJournalInfoColumns } = require('../utils/ensureJournalSchema');
const { ensureVolumeColumns } = require('../utils/ensureVolumeSchema');
const { ensureArchiveSchema } = require('../utils/ensureArchiveSchema');
const { stripEmailLinks } = require('../utils/sanitizeHtml');

function parseJSON(val, fallback) {
  if (!val) return fallback;
  if (typeof val === 'object') return val;
  try { return JSON.parse(val); } catch { return fallback; }
}

async function getSettingsMap() {
  const rows = await query('SELECT setting_key, setting_value FROM website_settings');
  const map = {};
  for (const r of rows) map[r.setting_key] = r.setting_value;
  return map;
}

exports.getSettings = asyncHandler(async (req, res) => {
  const settings = await getSettingsMap();
  const nav = await query(
    'SELECT id, label, path, parent_id, sort_order, is_active, open_in_new_tab, location FROM navigation_menus WHERE is_active = 1 ORDER BY sort_order ASC, id ASC'
  );
  const footerAnnouncements = await query(
    'SELECT id, title, slug, publish_date FROM announcements WHERE is_published = 1 ORDER BY publish_date DESC, id DESC LIMIT 5'
  );
  res.json({ success: true, settings, navigation: nav, footerAnnouncements });
});

exports.getHome = asyncHandler(async (req, res) => {
  const settings = await getSettingsMap();
  const sections = await query('SELECT * FROM home_sections WHERE is_active = 1 ORDER BY sort_order ASC, id ASC');
  const mappedSections = sections.map(s => ({ ...s, extra: parseJSON(s.extra_json, {}), content_parsed: parseJSON(s.content, null) }));
  const journals = await query(
    `SELECT id, name, slug, issn_print, issn_online, short_description, cover_image, subject_area
     FROM journals WHERE is_active = 1 ORDER BY created_at DESC LIMIT 12`
  );
  const latestArticles = await query(
    `SELECT a.id, a.title, a.slug, a.article_type, a.doi, a.published_date, a.received_date, a.accepted_date, a.abstract, a.pdf_path, a.word_path,
            j.name AS journal_name, j.slug AS journal_slug,
            v.volume_number, i.issue_number
     FROM articles a
     JOIN journals j ON j.id = a.journal_id
     LEFT JOIN volumes v ON v.id = a.volume_id
     LEFT JOIN issues i ON i.id = a.issue_id
     WHERE a.status = 'published' AND j.is_active = 1
     ORDER BY COALESCE(a.published_date, a.created_at) DESC, a.id DESC
     LIMIT 6`
  );
  // attach authors
  for (const art of latestArticles) {
    art.authors = await query('SELECT name, affiliation, is_corresponding FROM article_authors WHERE article_id = ? ORDER BY sort_order ASC, id ASC', [art.id]);
  }
  const announcements = await query(
    'SELECT id, title, slug, excerpt, image_path, publish_date FROM announcements WHERE is_published = 1 ORDER BY publish_date DESC, id DESC LIMIT 6'
  );
  res.json({ success: true, settings, sections: mappedSections, journals, latestArticles, announcements });
});

exports.listJournals = asyncHandler(async (req, res) => {
  await ensureJournalInfoColumns();
  const { q } = req.query;
  let sql = `SELECT id, name, slug, issn_print, issn_online, short_description, cover_image,
                    subject_area, year_started, publication_frequency, publication_format,
                    language, review_process, contact_email
             FROM journals WHERE is_active = 1`;
  const params = [];
  if (q) { sql += ' AND (name LIKE ? OR subject_area LIKE ? OR short_description LIKE ?)'; params.push(`%${q}%`, `%${q}%`, `%${q}%`); }
  sql += ' ORDER BY name ASC';
  const journals = await query(sql, params);
  res.json({ success: true, journals });
});

exports.getJournalBySlug = asyncHandler(async (req, res) => {
  await ensureJournalInfoColumns();
  await ensureArchiveSchema();
  const { slug } = req.params;
  let rows = await query('SELECT * FROM journals WHERE slug = ? AND is_active = 1 LIMIT 1', [slug]);
  if (!rows.length && (slug === 'ijctm' || slug === 'default')) {
    rows = await query('SELECT * FROM journals WHERE is_active = 1 ORDER BY id ASC LIMIT 1');
  }
  if (!rows.length) throw new AppError('Journal not found.', 404);
  const journal = rows[0];

  const menu = await query(
    `SELECT id, parent_id, label, page_title, page_heading, slug, menu_type, link_url, sort_order, is_active, status, show_in_sidebar
     FROM journal_menu_items WHERE journal_id = ? AND is_active = 1 AND show_in_sidebar = 1 AND (status IS NULL OR status = 'published')
     ORDER BY sort_order ASC, id ASC`,
    [journal.id]
  );
  await ensureVolumeColumns();
  const volumes = await query(
    'SELECT * FROM volumes WHERE journal_id = ? AND is_published = 1 ORDER BY sort_order ASC, year DESC, CAST(volume_number AS UNSIGNED) DESC, id DESC',
    [journal.id]
  );
  const issues = await query(
    `SELECT i.* FROM issues i
     INNER JOIN volumes v ON v.id = i.volume_id AND v.is_published = 1
     WHERE i.journal_id = ? AND i.is_published = 1
     ORDER BY i.sort_order ASC, i.publish_date DESC, i.id DESC`,
    [journal.id]
  );
  const articles = await query(
    `SELECT a.id, a.title, a.slug, a.article_type, a.abstract, a.keywords, a.doi, a.doi_url, a.pages,
            a.received_date, a.revised_date, a.accepted_date, a.published_date, a.created_at, a.sort_order,
            a.pdf_path, a.word_path, a.allow_export, a.volume_id, a.issue_id, a.status, a.journal_id,
            j.name AS journal_name, j.slug AS journal_slug,
            v.volume_number, v.year AS volume_year, v.display_name AS volume_display_name,
            i.issue_number, i.title AS issue_title, i.period AS issue_period, i.year AS issue_year
     FROM articles a
     JOIN journals j ON j.id = a.journal_id
     LEFT JOIN volumes v ON v.id = a.volume_id
     LEFT JOIN issues i ON i.id = a.issue_id
     WHERE a.journal_id = ? AND a.status = 'published'
       AND (v.id IS NULL OR v.is_published = 1)
       AND (i.id IS NULL OR i.is_published = 1)
     ORDER BY a.sort_order ASC, COALESCE(a.published_date, a.created_at) DESC, a.id DESC`,
    [journal.id]
  );
  for (const art of articles) {
    art.authors = await query('SELECT name, affiliation, is_corresponding, email FROM article_authors WHERE article_id = ? ORDER BY sort_order ASC, id ASC', [art.id]);
  }
  const editorialBoard = (await query(
    'SELECT * FROM editorial_board WHERE journal_id = ? AND is_active = 1 ORDER BY sort_order ASC, id ASC',
    [journal.id]
  )).map((m) => ({
    ...m,
    email: m.email ? stripEmailLinks(String(m.email)).replace(/<[^>]*>/g, '').trim() : m.email,
  }));
  const latestArticles = [...articles]
    .sort((a, b) => {
      const da = String(a.published_date || a.created_at || '').slice(0, 10);
      const db = String(b.published_date || b.created_at || '').slice(0, 10);
      if (da !== db) return db.localeCompare(da);
      return Number(b.id) - Number(a.id);
    })
    .slice(0, 10);
  res.json({ success: true, journal, menu, volumes, issues, articles, latestArticles, editorialBoard });
});

exports.getJournalPage = asyncHandler(async (req, res) => {
  const { slug, pageSlug } = req.params;
  const jRows = await query('SELECT id, name, slug FROM journals WHERE slug = ? AND is_active = 1 LIMIT 1', [slug]);
  if (!jRows.length) throw new AppError('Journal not found.', 404);
  const journal = jRows[0];

  // Find menu item by slug
  const mRows = await query(
    "SELECT * FROM journal_menu_items WHERE journal_id = ? AND slug = ? AND is_active = 1 AND (status IS NULL OR status = 'published') LIMIT 1",
    [journal.id, pageSlug]
  );
  if (!mRows.length) throw new AppError('Page not found.', 404);
  const menuItem = mRows[0];

  // If custom page exists in journal_pages, prefer it
  const pRows = await query('SELECT * FROM journal_pages WHERE journal_id = ? AND slug = ? AND is_published = 1 LIMIT 1', [journal.id, pageSlug]);
  const page = pRows[0] || null;

  // Built-in content mapping from journal fields
  const builtInMap = {
    'journal-home': { title: 'Journal Home', content: null },
    'aims-and-scope': { title: 'Aims and Scope', contentField: 'aims_scope' },
    'editorial-board': { title: 'Editorial Board', contentField: '__editorial_board__' },
    'author-guidelines': { title: 'Author Guidelines', contentField: 'author_guidelines' },
    'reviewer-guidelines': { title: 'Reviewer Guidelines', contentField: 'reviewer_guidelines' },
    'editor-guidelines': { title: 'Editor Guidelines', contentField: 'editor_guidelines' },
    'ethical-principles-and-publication-policy': { title: 'Ethical Principles and Publication Policy', contentField: 'publication_ethics' },
    'open-access-policy': { title: 'Open Access Policy', contentField: 'open_access_policy' },
    'article-processing-charges': { title: 'Article Processing Charges', contentField: 'publication_charges' },
    'indexing': { title: 'Indexing', contentField: 'indexing_info' },
    'plagiarism-policy': { title: 'Plagiarism Policy', contentField: 'plagiarism_policy' },
    'submit-article': { title: 'Submit Article', contentField: '__submit__' },
    'archives': { title: 'Archives', contentField: '__archives__' },
    'join-as-editor': { title: 'Join as Editor', contentField: '__join_editor__' },
  };

  let content = page?.content || menuItem.content || '';
  let title = page?.title || menuItem.label;

  // If it's a built-in page and no custom page content, pull from journal
  const builtIn = builtInMap[pageSlug];
  if (builtIn) {
    title = page?.title || builtIn.title || menuItem.label;
    if (!page?.content) {
      if (builtIn.contentField && builtIn.contentField.startsWith('__')) {
        // handled by frontend specially
        content = menuItem.content || '';
      } else if (builtIn.contentField) {
        const jFull = await query(`SELECT * FROM journals WHERE id = ? LIMIT 1`, [journal.id]);
        content = jFull[0][builtIn.contentField] || menuItem.content || '';
      }
    }
  }

  res.json({ success: true, journal, menuItem, page: { ...page, title, content: stripEmailLinks(content || ''), slug: pageSlug } });
});

function volumeLabel(v) {
  if (!v) return '';
  return v.display_name || `Volume ${v.volume_number}${v.year ? ` (${v.year})` : ''}`;
}

exports.getVolumeArchive = asyncHandler(async (req, res) => {
  await ensureVolumeColumns();
  await ensureArchiveSchema();
  const { slug, volumeId } = req.params;
  let jRows = await query('SELECT id, name, slug FROM journals WHERE slug = ? AND is_active = 1 LIMIT 1', [slug]);
  if (!jRows.length && (slug === 'ijctm' || slug === 'default')) {
    jRows = await query('SELECT id, name, slug FROM journals WHERE is_active = 1 ORDER BY id ASC LIMIT 1');
  }
  if (!jRows.length) throw new AppError('Journal not found.', 404);
  const journal = jRows[0];

  const vRows = await query(
    'SELECT * FROM volumes WHERE id = ? AND journal_id = ? AND is_published = 1 LIMIT 1',
    [volumeId, journal.id]
  );
  if (!vRows.length) throw new AppError('Volume not found.', 404);
  const volume = { ...vRows[0], display_label: volumeLabel(vRows[0]) };

  const issues = await query(
    'SELECT * FROM issues WHERE journal_id = ? AND volume_id = ? AND is_published = 1 ORDER BY sort_order ASC, publish_date DESC, id DESC',
    [journal.id, volume.id]
  );
  const articles = await query(
    `SELECT a.id, a.title, a.slug, a.article_type, a.abstract, a.keywords, a.doi, a.doi_url, a.pages,
            a.received_date, a.revised_date, a.accepted_date, a.published_date, a.created_at, a.sort_order,
            a.pdf_path, a.word_path, a.allow_export, a.volume_id, a.issue_id, a.status, a.journal_id,
            j.name AS journal_name, j.slug AS journal_slug,
            v.volume_number, v.year AS volume_year, v.display_name AS volume_display_name,
            i.issue_number, i.title AS issue_title, i.period AS issue_period, i.year AS issue_year
     FROM articles a
     JOIN journals j ON j.id = a.journal_id
     LEFT JOIN volumes v ON v.id = a.volume_id
     LEFT JOIN issues i ON i.id = a.issue_id
     WHERE a.journal_id = ? AND a.volume_id = ? AND a.status = 'published' AND (i.id IS NULL OR i.is_published = 1)
     ORDER BY a.sort_order ASC, COALESCE(a.published_date, a.created_at) ASC, a.id ASC`,
    [journal.id, volume.id]
  );
  for (const art of articles) {
    art.authors = await query('SELECT name, affiliation, is_corresponding, email FROM article_authors WHERE article_id = ? ORDER BY sort_order ASC, id ASC', [art.id]);
  }
  res.json({ success: true, journal, volume, issues, articles });
});

exports.getArticleBySlug = asyncHandler(async (req, res) => {
  await ensureArchiveSchema();
  const { slug } = req.params;
  const rows = await query(
    `SELECT a.*, j.name AS journal_name, j.slug AS journal_slug, j.issn_print, j.issn_online,
            v.volume_number, v.year AS volume_year, i.issue_number, i.title AS issue_title, i.period AS issue_period, i.year AS issue_year
     FROM articles a
     JOIN journals j ON j.id = a.journal_id
     LEFT JOIN volumes v ON v.id = a.volume_id
     LEFT JOIN issues i ON i.id = a.issue_id
     WHERE a.slug = ? AND a.status = 'published' AND j.is_active = 1
       AND (v.id IS NULL OR v.is_published = 1)
       AND (i.id IS NULL OR i.is_published = 1)
     LIMIT 1`,
    [slug]
  );
  if (!rows.length && /^\d+$/.test(String(slug))) {
    // fallback: try by numeric id
    const byId = await query(
      `SELECT a.*, j.name AS journal_name, j.slug AS journal_slug, j.issn_print, j.issn_online,
              v.volume_number, v.year AS volume_year, i.issue_number, i.title AS issue_title, i.period AS issue_period, i.year AS issue_year
       FROM articles a
       JOIN journals j ON j.id = a.journal_id
       LEFT JOIN volumes v ON v.id = a.volume_id
       LEFT JOIN issues i ON i.id = a.issue_id
       WHERE a.id = ? AND a.status = 'published' AND j.is_active = 1
         AND (v.id IS NULL OR v.is_published = 1)
         AND (i.id IS NULL OR i.is_published = 1)
       LIMIT 1`,
      [slug]
    );
    if (byId.length) rows.push(byId[0]);
  }
  if (!rows.length) throw new AppError('Article not found.', 404);
  const article = rows[0];
  article.authors = await query('SELECT * FROM article_authors WHERE article_id = ? ORDER BY sort_order ASC, id ASC', [article.id]);
  await query('UPDATE articles SET views = views + 1 WHERE id = ?', [article.id]);
  const related = await query(
    `SELECT a.id, a.title, a.slug, a.article_type, a.published_date, j.slug AS journal_slug
     FROM articles a
     JOIN journals j ON j.id = a.journal_id
     LEFT JOIN volumes v ON v.id = a.volume_id
     LEFT JOIN issues i ON i.id = a.issue_id
     WHERE a.journal_id = ? AND a.id != ? AND a.status = 'published' AND j.is_active = 1
       AND (v.id IS NULL OR v.is_published = 1)
       AND (i.id IS NULL OR i.is_published = 1)
     ORDER BY COALESCE(a.published_date, a.created_at) DESC LIMIT 5`,
    [article.journal_id, article.id]
  );
  res.json({ success: true, article, related });
});

exports.listPolicies = asyncHandler(async (req, res) => {
  const policies = await query(
    'SELECT id, title, slug, short_description, updated_at FROM publisher_policies WHERE is_published = 1 ORDER BY sort_order ASC, id ASC'
  );
  res.json({ success: true, policies });
});

exports.getPolicy = asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM publisher_policies WHERE slug = ? AND is_published = 1 LIMIT 1', [req.params.slug]);
  if (!rows.length) throw new AppError('Policy not found.', 404);
  res.json({ success: true, policy: rows[0] });
});

exports.listAnnouncements = asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM announcements WHERE is_published = 1 ORDER BY publish_date DESC, id DESC');
  res.json({ success: true, announcements: rows });
});

async function generateUniqueReferenceId() {
  for (let attempt = 0; attempt < 25; attempt++) {
    const code = Math.floor(1000 + Math.random() * 9000);
    const ref = `S3-${code}`;
    const existing = await query('SELECT id FROM article_submissions WHERE reference_id = ? LIMIT 1', [ref]);
    if (!existing.length) return ref;
  }
  throw new AppError('Unable to generate a unique reference ID. Please try again.', 500);
}

exports.createSubmission = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!b.manuscript_title || !b.author_name || !b.author_email) {
    throw new AppError('Manuscript title, author name, and author email are required.', 400);
  }
  let journalId = b.journal_id;
  if (!journalId) {
    const ijctmRows = await query(
      "SELECT id FROM journals WHERE slug = 'ijctm' AND is_active = 1 LIMIT 1"
    );
    if (ijctmRows.length) {
      journalId = ijctmRows[0].id;
    } else {
      const fallbackRows = await query('SELECT id FROM journals WHERE is_active = 1 ORDER BY id ASC LIMIT 1');
      if (!fallbackRows.length) throw new AppError('Journal configuration not found.', 400);
      journalId = fallbackRows[0].id;
    }
  }
  const manuscriptFile = req.file ? `/uploads/documents/${req.file.filename}` : (b.manuscript_file || null);

  let ref;
  let result;
  for (let attempt = 0; attempt < 10; attempt++) {
    ref = await generateUniqueReferenceId();
    try {
      result = await query(
        `INSERT INTO article_submissions
         (reference_id, journal_id, manuscript_title, article_type, author_name, author_email, author_phone, institution, co_authors, abstract, keywords, manuscript_file, cover_letter, declaration, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Submitted')`,
        [
          ref, journalId, b.manuscript_title, b.article_type || 'Research Article', b.author_name, b.author_email,
          b.author_phone || null, b.institution || null, b.co_authors || null, b.abstract || null, b.keywords || null,
          manuscriptFile, b.cover_letter || null, b.declaration ? 1 : 0
        ]
      );
      break;
    } catch (err) {
      if (err.code === 'ER_DUP_ENTRY' && attempt < 9) continue;
      throw err;
    }
  }

  // Notify (best-effort)
  try {
    await sendMail({
      to: b.author_email,
      subject: `Manuscript Submission Received - ${ref}`,
      html: `<p>Dear ${b.author_name},</p><p>Thank you for submitting your manuscript to S3 Publications.</p><p><strong>Reference ID:</strong> ${ref}</p><p><strong>Title:</strong> ${b.manuscript_title}</p><p>You can use this reference ID to track your submission status.</p><p>Regards,<br/>S3 Publications</p>`,
      text: `Submission received. Reference ID: ${ref}`,
    });
  } catch (e) {
    console.error('Submission email failed:', e.message);
  }

  res.status(201).json({ success: true, message: 'Submission received successfully.', reference_id: ref, id: result.insertId });
});

exports.trackSubmission = asyncHandler(async (req, res) => {
  const { reference_id, email } = req.query;
  const refId = String(reference_id || '').trim();
  const emailAddr = String(email || '').trim().toLowerCase();
  if (!refId || !emailAddr) throw new AppError('Reference ID and email are required.', 400);
  const rows = await query(
    `SELECT s.reference_id, s.manuscript_title, s.article_type, s.author_name, s.status, s.submitted_at, s.updated_at, j.name AS journal_name
     FROM article_submissions s LEFT JOIN journals j ON j.id = s.journal_id
     WHERE s.reference_id = ? AND LOWER(TRIM(s.author_email)) = ? LIMIT 1`,
    [refId, emailAddr]
  );
  if (!rows.length) throw new AppError('No submission found for the provided details.', 404);
  res.json({ success: true, submission: rows[0] });
});

exports.createEditorApplication = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!b.full_name || !b.email) throw new AppError('Full name and email are required.', 400);
  const cvFile = req.file ? `/uploads/documents/${req.file.filename}` : (b.cv_file || null);
  const result = await query(
    `INSERT INTO editor_applications (full_name, email, phone, qualification, institution, designation, research_interests, experience, cv_file, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending')`,
    [b.full_name, b.email, b.phone || null, b.qualification || null, b.institution || null, b.designation || null, b.research_interests || null, b.experience || null, cvFile]
  );
  res.status(201).json({ success: true, message: 'Application submitted successfully.', id: result.insertId });
});

exports.createContactEnquiry = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!b.name || !b.email || !b.message) throw new AppError('Name, email, and message are required.', 400);
  const result = await query(
    `INSERT INTO contact_enquiries (name, email, phone, subject, message, status) VALUES (?, ?, ?, ?, ?, 'New')`,
    [b.name, b.email, b.phone || null, b.subject || null, b.message]
  );
  res.status(201).json({ success: true, message: 'Message sent successfully. We will get back to you soon.', id: result.insertId });
});
