const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');
const { makeSlug } = require('../utils/slug');
const { toPublicPath } = require('../middleware/upload');
const { ensureJournalInfoColumns } = require('../utils/ensureJournalSchema');
const { ensureVolumeColumns } = require('../utils/ensureVolumeSchema');
const { sanitizeHtml, stripEmailLinks, plainTextToHtml } = require('../utils/sanitizeHtml');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateContactEmail(value) {
  if (value === undefined || value === null || value === '') return;
  if (!EMAIL_RE.test(String(value).trim())) {
    throw new AppError('Please enter a valid contact email address.', 400);
  }
}

const DEFAULT_MENU = [
  { label: 'Journal Home', slug: 'journal-home', menu_type: 'page', sort_order: 1 },
  { label: 'Aims and Scope', slug: 'aims-and-scope', menu_type: 'page', sort_order: 2 },
  { label: 'Editorial Board', slug: 'editorial-board', menu_type: 'page', sort_order: 3 },
  { label: 'Submit Article', slug: 'submit-article', menu_type: 'page', sort_order: 4 },
  { label: 'Archives', slug: 'archives', menu_type: 'page', sort_order: 5 },
  { label: 'Join as Editor', slug: 'join-as-editor', menu_type: 'page', sort_order: 6 },
  { label: 'Author Guidelines', slug: 'author-guidelines', menu_type: 'page', sort_order: 7 },
  { label: 'Reviewer Guidelines', slug: 'reviewer-guidelines', menu_type: 'page', sort_order: 8 },
  { label: 'Editor Guidelines', slug: 'editor-guidelines', menu_type: 'page', sort_order: 9 },
  { label: 'Ethical Principles and Publication Policy', slug: 'ethical-principles-and-publication-policy', menu_type: 'page', sort_order: 10 },
  { label: 'Open Access Policy', slug: 'open-access-policy', menu_type: 'page', sort_order: 11 },
  { label: 'Article Processing Charges', slug: 'article-processing-charges', menu_type: 'page', sort_order: 12 },
  { label: 'Indexing', slug: 'indexing', menu_type: 'page', sort_order: 13 },
  { label: 'Plagiarism Policy', slug: 'plagiarism-policy', menu_type: 'page', sort_order: 14 },
];

async function ensureDefaultMenu(journalId) {
  const existing = await query('SELECT COUNT(*) AS c FROM journal_menu_items WHERE journal_id = ?', [journalId]);
  if (Number(existing[0].c) > 0) return;
  for (const item of DEFAULT_MENU) {
    await query(
      `INSERT INTO journal_menu_items (journal_id, label, slug, menu_type, sort_order, is_active, show_in_sidebar)
       VALUES (?, ?, ?, ?, ?, 1, 1)`,
      [journalId, item.label, item.slug, item.menu_type, item.sort_order]
    );
  }
}

function pick(body, fields) {
  const out = {};
  for (const f of fields) if (body[f] !== undefined) out[f] = body[f];
  return out;
}

const JOURNAL_FIELDS = [
  'name','slug','issn_print','issn_online','short_description','description','cover_image','subject_area','publisher',
  'language','year_started','publication_frequency','publication_format','review_process','contact_email','aims_scope',
  'author_guidelines','reviewer_guidelines','editor_guidelines','publication_ethics','open_access_policy','plagiarism_policy',
  'publication_charges','indexing_info','is_active'
];

const RICH_TEXT_FIELDS = new Set([
  'description','aims_scope','author_guidelines','reviewer_guidelines','editor_guidelines',
  'publication_ethics','open_access_policy','plagiarism_policy','publication_charges','indexing_info'
]);

function sanitizeRichData(data, fields) {
  for (const key of fields) {
    if (RICH_TEXT_FIELDS.has(key) && data[key] !== undefined && data[key] !== null) {
      data[key] = sanitizeHtml(plainTextToHtml(data[key]));
    }
  }
  return data;
}

function sanitizePlainEmail(value) {
  if (value === undefined || value === null) return value;
  return stripEmailLinks(String(value)).replace(/<[^>]*>/g, '').trim();
}

exports.list = asyncHandler(async (req, res) => {
  await ensureJournalInfoColumns();
  const rows = await query('SELECT * FROM journals ORDER BY created_at DESC, id DESC');
  res.json({ success: true, journals: rows });
});

exports.getOne = asyncHandler(async (req, res) => {
  await ensureJournalInfoColumns();
  const rows = await query('SELECT * FROM journals WHERE id = ? LIMIT 1', [req.params.id]);
  if (!rows.length) throw new AppError('Journal not found.', 404);
  const journal = rows[0];
  const menuCount = await query('SELECT COUNT(*) AS c FROM journal_menu_items WHERE journal_id = ?', [journal.id]);
  if (Number(menuCount[0].c) === 0) await ensureDefaultMenu(journal.id);
  res.json({ success: true, journal });
});

exports.create = asyncHandler(async (req, res) => {
  await ensureJournalInfoColumns();
  const existingCount = await query('SELECT id FROM journals LIMIT 1');
  if (existingCount.length) {
    throw new AppError('Single-journal mode: a journal already exists. Please edit the existing journal instead of creating another.', 400);
  }
  const b = req.body;
  const name = String(b.name || '').trim();
  if (!name) throw new AppError('Journal name is required.', 400);
  validateContactEmail(b.contact_email);

  const slug = makeSlug(b.slug || name, 'journal');
  const exists = await query('SELECT id FROM journals WHERE slug = ? LIMIT 1', [slug]);
  if (exists.length) throw new AppError('A journal with this slug already exists.', 400);

  const data = sanitizeRichData(pick(b, JOURNAL_FIELDS), JOURNAL_FIELDS);
  data.name = name;
  data.slug = slug;
  if (req.file) data.cover_image = toPublicPath(req.file);
  if (data.is_active === undefined) data.is_active = 1;

  const cols = Object.keys(data);
  const vals = cols.map(k => data[k] === '' ? null : data[k]);
  const placeholders = cols.map(() => '?').join(', ');
  const result = await query(`INSERT INTO journals (${cols.join(',')}) VALUES (${placeholders})`, vals);
  await ensureDefaultMenu(result.insertId);
  const rows = await query('SELECT * FROM journals WHERE id = ?', [result.insertId]);
  res.status(201).json({ success: true, journal: rows[0] });
});

exports.update = asyncHandler(async (req, res) => {
  await ensureJournalInfoColumns();
  const id = req.params.id;
  const existing = await query('SELECT * FROM journals WHERE id = ? LIMIT 1', [id]);
  if (!existing.length) throw new AppError('Journal not found.', 404);
  const b = req.body;
  validateContactEmail(b.contact_email);

  const data = sanitizeRichData(pick(b, JOURNAL_FIELDS), JOURNAL_FIELDS);
  if (b.name !== undefined) {
    const name = String(b.name || '').trim();
    if (!name) throw new AppError('Journal name is required.', 400);
    data.name = name;
  }

  // The admin form no longer exposes slug. Keep the existing URL stable when
  // the name changes; only update slug if an explicit non-empty slug is sent.
  const requestedSlug = typeof b.slug === 'string' ? b.slug.trim() : '';
  if (requestedSlug) {
    const slug = makeSlug(requestedSlug, existing[0].slug || 'journal');
    const dup = await query('SELECT id FROM journals WHERE slug = ? AND id != ? LIMIT 1', [slug, id]);
    if (dup.length) throw new AppError('A journal with this slug already exists.', 400);
    data.slug = slug;
  } else {
    delete data.slug;
  }
  if (req.file) data.cover_image = toPublicPath(req.file);

  const cols = Object.keys(data);
  if (cols.length === 0) return res.json({ success: true, journal: existing[0] });
  const vals = cols.map(k => data[k] === '' ? null : data[k]);
  const set = cols.map(c => `${c} = ?`).join(', ');
  await query(`UPDATE journals SET ${set} WHERE id = ?`, [...vals, id]);
  const rows = await query('SELECT * FROM journals WHERE id = ?', [id]);
  res.json({ success: true, journal: rows[0] });
});

exports.remove = asyncHandler(async (req, res) => {
  await query('DELETE FROM journals WHERE id = ?', [req.params.id]);
  res.json({ success: true, message: 'Journal deleted.' });
});

/* ---------- Journal Menu ---------- */
exports.listMenu = asyncHandler(async (req, res) => {
  const journalId = req.params.journalId;
  await ensureDefaultMenu(journalId);
  const rows = await query('SELECT * FROM journal_menu_items WHERE journal_id = ? ORDER BY sort_order ASC, id ASC', [journalId]);
  res.json({ success: true, menu: rows });
});

exports.createMenuItem = asyncHandler(async (req, res) => {
  const journalId = req.params.journalId;
  const b = req.body;
  if (!b.label) throw new AppError('Menu label is required.', 400);
  const slug = makeSlug(b.slug || b.label, 'page');
  const dup = await query('SELECT id FROM journal_menu_items WHERE journal_id = ? AND slug = ? LIMIT 1', [journalId, slug]);
  if (dup.length) throw new AppError('A menu item with this slug already exists for this journal.', 400);
  const status = b.status === 'draft' ? 'draft' : 'published';
  const isActive = b.is_active === 0 || b.is_active === false ? 0 : 1;
  const showInSidebar = b.show_in_sidebar === 0 || b.show_in_sidebar === false ? 0 : 1;
  const result = await query(
    `INSERT INTO journal_menu_items (journal_id, parent_id, label, page_title, page_heading, page_description, slug, menu_type, content, seo_title, seo_description, link_url, sort_order, is_active, status, show_in_sidebar)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      journalId,
      b.parent_id || null,
      b.label,
      b.page_title || b.label,
      b.page_heading || b.page_title || b.label,
      b.page_description || null,
      slug,
      b.menu_type || 'page',
      b.content ? sanitizeHtml(b.content) : null,
      b.seo_title || null,
      b.seo_description || null,
      b.link_url || null,
      Number(b.sort_order || 0),
      isActive,
      status,
      showInSidebar,
    ]
  );
  // also create a journal_pages entry for page type
  if ((b.menu_type || 'page') === 'page') {
    await query(
      `INSERT IGNORE INTO journal_pages (journal_id, menu_item_id, title, slug, content, meta_title, meta_description, is_published) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [journalId, result.insertId, b.page_title || b.label, slug, b.content ? sanitizeHtml(b.content) : null, b.seo_title || null, b.seo_description || null, status === 'published' ? 1 : 0]
    );
  }
  const rows = await query('SELECT * FROM journal_menu_items WHERE id = ?', [result.insertId]);
  res.status(201).json({ success: true, menuItem: rows[0] });
});

exports.updateMenuItem = asyncHandler(async (req, res) => {
  const { journalId, menuId } = req.params;
  const b = req.body;
  const existing = await query('SELECT * FROM journal_menu_items WHERE id = ? AND journal_id = ? LIMIT 1', [menuId, journalId]);
  if (!existing.length) throw new AppError('Menu item not found.', 404);
  const ex = existing[0];
  const slug = makeSlug(b.slug || b.label || ex.slug, 'page');
  const dup = await query('SELECT id FROM journal_menu_items WHERE journal_id = ? AND slug = ? AND id != ? LIMIT 1', [journalId, slug, menuId]);
  if (dup.length) throw new AppError('Another menu item with this slug exists.', 400);
  const nextStatus = b.status !== undefined ? (b.status === 'draft' ? 'draft' : 'published') : (ex.status || 'published');
  const nextLabel = b.label ?? ex.label;
  const nextPageTitle = b.page_title !== undefined ? b.page_title : (ex.page_title ?? nextLabel);
  const nextPageHeading = b.page_heading !== undefined ? b.page_heading : (ex.page_heading ?? nextPageTitle);
  const nextPageDesc = b.page_description !== undefined ? b.page_description : ex.page_description;
  const nextContent = b.content !== undefined ? sanitizeHtml(b.content) : ex.content;
  const nextSeoTitle = b.seo_title !== undefined ? b.seo_title : ex.seo_title;
  const nextSeoDesc = b.seo_description !== undefined ? b.seo_description : ex.seo_description;

  await query(
    `UPDATE journal_menu_items SET label=?, page_title=?, page_heading=?, page_description=?, slug=?, menu_type=?, content=?, seo_title=?, seo_description=?, link_url=?, sort_order=?, is_active=?, status=?, show_in_sidebar=?, parent_id=?
     WHERE id=? AND journal_id=?`,
    [
      nextLabel, nextPageTitle, nextPageHeading, nextPageDesc, slug,
      b.menu_type ?? ex.menu_type, nextContent, nextSeoTitle, nextSeoDesc,
      b.link_url ?? ex.link_url, b.sort_order ?? ex.sort_order,
      b.is_active ?? ex.is_active, nextStatus, b.show_in_sidebar ?? ex.show_in_sidebar,
      b.parent_id || null, menuId, journalId
    ]
  );
  // sync page
  const isPub = nextStatus === 'published' ? 1 : 0;
  const page = await query('SELECT id FROM journal_pages WHERE menu_item_id = ? LIMIT 1', [menuId]);
  if (page.length) {
    await query('UPDATE journal_pages SET title=?, slug=?, content=?, meta_title=?, meta_description=?, is_published=? WHERE menu_item_id=?',
      [nextPageTitle || nextLabel, slug, nextContent, nextSeoTitle, nextSeoDesc, isPub, menuId]);
  } else if ((b.menu_type || ex.menu_type) === 'page') {
    await query(`INSERT INTO journal_pages (journal_id, menu_item_id, title, slug, content, meta_title, meta_description, is_published) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [journalId, menuId, nextPageTitle || nextLabel, slug, nextContent, nextSeoTitle, nextSeoDesc, isPub]);
  }
  const rows = await query('SELECT * FROM journal_menu_items WHERE id = ?', [menuId]);
  res.json({ success: true, menuItem: rows[0] });
});

exports.reorderMenuItems = asyncHandler(async (req, res) => {
  const { journalId } = req.params;
  const { items, order } = req.body || {};
  if (Array.isArray(items)) {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      await query('UPDATE journal_menu_items SET sort_order = ? WHERE id = ? AND journal_id = ?', [Number(it.sort_order ?? i + 1), it.id, journalId]);
    }
  } else if (Array.isArray(order)) {
    for (let i = 0; i < order.length; i++) {
      await query('UPDATE journal_menu_items SET sort_order = ? WHERE id = ? AND journal_id = ?', [i + 1, order[i], journalId]);
    }
  }
  const rows = await query('SELECT * FROM journal_menu_items WHERE journal_id = ? ORDER BY sort_order ASC, id ASC', [journalId]);
  res.json({ success: true, menu: rows });
});

exports.deleteMenuItem = asyncHandler(async (req, res) => {
  const { journalId, menuId } = req.params;
  await query('DELETE FROM journal_menu_items WHERE id = ? AND journal_id = ?', [menuId, journalId]);
  res.json({ success: true, message: 'Menu item deleted.' });
});

/* ---------- Journal Pages (custom content) ---------- */
exports.listPages = asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM journal_pages WHERE journal_id = ? ORDER BY updated_at DESC', [req.params.journalId]);
  res.json({ success: true, pages: rows });
});

exports.upsertPage = asyncHandler(async (req, res) => {
  const { journalId } = req.params;
  const b = req.body;
  if (!b.title) throw new AppError('Page title is required.', 400);
  const slug = makeSlug(b.slug || b.title, 'page');
  const safeContent = b.content ? sanitizeHtml(b.content) : null;
  const existing = await query('SELECT id FROM journal_pages WHERE journal_id = ? AND slug = ? LIMIT 1', [journalId, slug]);
  if (existing.length) {
    await query('UPDATE journal_pages SET title=?, content=?, meta_title=?, meta_description=?, is_published=? WHERE id=?',
      [b.title, safeContent, b.meta_title || null, b.meta_description || null, b.is_published === 0 ? 0 : 1, existing[0].id]);
    const rows = await query('SELECT * FROM journal_pages WHERE id=?', [existing[0].id]);
    return res.json({ success: true, page: rows[0] });
  }
  const result = await query(
    `INSERT INTO journal_pages (journal_id, menu_item_id, title, slug, content, meta_title, meta_description, is_published)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [journalId, b.menu_item_id || null, b.title, slug, safeContent, b.meta_title || null, b.meta_description || null, b.is_published === 0 ? 0 : 1]
  );
  const rows = await query('SELECT * FROM journal_pages WHERE id=?', [result.insertId]);
  res.status(201).json({ success: true, page: rows[0] });
});

exports.deletePage = asyncHandler(async (req, res) => {
  await query('DELETE FROM journal_pages WHERE id = ? AND journal_id = ?', [req.params.pageId, req.params.journalId]);
  res.json({ success: true, message: 'Page deleted.' });
});

/* ---------- Editorial Board ---------- */
exports.listBoard = asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM editorial_board WHERE journal_id = ? ORDER BY sort_order ASC, id ASC', [req.params.journalId]);
  res.json({ success: true, members: rows });
});
exports.createBoardMember = asyncHandler(async (req, res) => {
  const b = req.body;
  if (!b.name) throw new AppError('Member name is required.', 400);
  const photo = req.file ? toPublicPath(req.file) : (b.photo || null);
  const result = await query(
    `INSERT INTO editorial_board (journal_id, name, photo, designation, department, institution, country, bio, email, research_interests, member_role, sort_order, is_active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [req.params.journalId, b.name, photo, b.designation || null, b.department || null, b.institution || null, b.country || null, b.bio ? sanitizeHtml(b.bio) : null, sanitizePlainEmail(b.email) || null, b.research_interests ? sanitizeHtml(b.research_interests) : null, b.member_role || 'Editorial Board Member', Number(b.sort_order || 0), b.is_active === 0 ? 0 : 1]
  );
  const rows = await query('SELECT * FROM editorial_board WHERE id=?', [result.insertId]);
  res.status(201).json({ success: true, member: rows[0] });
});
exports.updateBoardMember = asyncHandler(async (req, res) => {
  const { journalId, memberId } = req.params;
  const existing = await query('SELECT * FROM editorial_board WHERE id=? AND journal_id=? LIMIT 1', [memberId, journalId]);
  if (!existing.length) throw new AppError('Member not found.', 404);
  const b = req.body;
  const photo = req.file ? toPublicPath(req.file) : (b.photo ?? existing[0].photo);
  await query(
    `UPDATE editorial_board SET name=?, photo=?, designation=?, department=?, institution=?, country=?, bio=?, email=?, research_interests=?, member_role=?, sort_order=?, is_active=? WHERE id=? AND journal_id=?`,
    [b.name ?? existing[0].name, photo, b.designation ?? existing[0].designation, b.department ?? existing[0].department, b.institution ?? existing[0].institution, b.country ?? existing[0].country, b.bio !== undefined ? sanitizeHtml(b.bio) : existing[0].bio, b.email !== undefined ? sanitizePlainEmail(b.email) : existing[0].email, b.research_interests !== undefined ? sanitizeHtml(b.research_interests) : existing[0].research_interests, b.member_role ?? existing[0].member_role, b.sort_order ?? existing[0].sort_order, b.is_active ?? existing[0].is_active, memberId, journalId]
  );
  const rows = await query('SELECT * FROM editorial_board WHERE id=?', [memberId]);
  res.json({ success: true, member: rows[0] });
});
exports.deleteBoardMember = asyncHandler(async (req, res) => {
  await query('DELETE FROM editorial_board WHERE id=? AND journal_id=?', [req.params.memberId, req.params.journalId]);
  res.json({ success: true, message: 'Member deleted.' });
});

/* ---------- Volumes & Issues ---------- */
exports.listVolumes = asyncHandler(async (req, res) => {
  await ensureVolumeColumns();
  const rows = await query('SELECT * FROM volumes WHERE journal_id = ? ORDER BY sort_order ASC, year DESC, CAST(volume_number AS UNSIGNED) DESC, id DESC', [req.params.journalId]);
  res.json({ success: true, volumes: rows });
});
exports.createVolume = asyncHandler(async (req, res) => {
  await ensureVolumeColumns();
  const b = req.body;
  if (!b.volume_number) throw new AppError('Volume number is required.', 400);
  const cover = req.file ? toPublicPath(req.file) : (b.cover_image || null);
  const displayName = b.display_name || `Volume ${b.volume_number}${b.year ? ` (${b.year})` : ''}`;
  const result = await query(
    `INSERT INTO volumes (journal_id, volume_number, year, display_name, title, cover_image, description, is_published, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [req.params.journalId, b.volume_number, b.year || null, displayName, b.title || null, cover, b.description || null, b.is_published === 0 || b.is_published === false ? 0 : 1, Number(b.sort_order || 0)]
  );
  const rows = await query('SELECT * FROM volumes WHERE id=?', [result.insertId]);
  res.status(201).json({ success: true, volume: rows[0] });
});
exports.updateVolume = asyncHandler(async (req, res) => {
  await ensureVolumeColumns();
  const { journalId, volumeId } = req.params;
  const existing = await query('SELECT * FROM volumes WHERE id=? AND journal_id=? LIMIT 1', [volumeId, journalId]);
  if (!existing.length) throw new AppError('Volume not found.', 404);
  const b = req.body;
  const cover = req.file ? toPublicPath(req.file) : (b.cover_image ?? existing[0].cover_image);
  const nextNumber = b.volume_number ?? existing[0].volume_number;
  const nextYear = b.year ?? existing[0].year;
  const nextDisplayName = b.display_name !== undefined
    ? (b.display_name || `Volume ${nextNumber}${nextYear ? ` (${nextYear})` : ''}`)
    : (existing[0].display_name || `Volume ${nextNumber}${nextYear ? ` (${nextYear})` : ''}`);
  await query(
    `UPDATE volumes SET volume_number=?, year=?, display_name=?, title=?, cover_image=?, description=?, is_published=?, sort_order=? WHERE id=? AND journal_id=?`,
    [nextNumber, nextYear, nextDisplayName, b.title ?? existing[0].title, cover, b.description ?? existing[0].description, b.is_published ?? existing[0].is_published, b.sort_order ?? existing[0].sort_order, volumeId, journalId]
  );
  const rows = await query('SELECT * FROM volumes WHERE id=?', [volumeId]);
  res.json({ success: true, volume: rows[0] });
});
exports.reorderVolumes = asyncHandler(async (req, res) => {
  await ensureVolumeColumns();
  const { journalId } = req.params;
  const { items, order } = req.body || {};
  if (Array.isArray(items)) {
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      await query('UPDATE volumes SET sort_order = ? WHERE id = ? AND journal_id = ?', [Number(it.sort_order ?? i + 1), it.id, journalId]);
    }
  } else if (Array.isArray(order)) {
    for (let i = 0; i < order.length; i++) {
      await query('UPDATE volumes SET sort_order = ? WHERE id = ? AND journal_id = ?', [i + 1, order[i], journalId]);
    }
  }
  const rows = await query('SELECT * FROM volumes WHERE journal_id = ? ORDER BY sort_order ASC, year DESC, CAST(volume_number AS UNSIGNED) DESC, id DESC', [journalId]);
  res.json({ success: true, volumes: rows });
});
exports.deleteVolume = asyncHandler(async (req, res) => {
  await query('DELETE FROM volumes WHERE id=? AND journal_id=?', [req.params.volumeId, req.params.journalId]);
  res.json({ success: true, message: 'Volume deleted.' });
});

exports.listIssues = asyncHandler(async (req, res) => {
  const { journalId, volumeId } = req.params;
  const rows = await query('SELECT * FROM issues WHERE journal_id=? AND volume_id=? ORDER BY sort_order DESC, publish_date DESC, id DESC', [journalId, volumeId]);
  res.json({ success: true, issues: rows });
});
exports.createIssue = asyncHandler(async (req, res) => {
  const { journalId, volumeId } = req.params;
  const b = req.body;
  if (!b.issue_number) throw new AppError('Issue number is required.', 400);
  const result = await query(
    `INSERT INTO issues (journal_id, volume_id, issue_number, title, publish_date, is_published, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [journalId, volumeId, b.issue_number, b.title || null, b.publish_date || null, b.is_published === 0 ? 0 : 1, Number(b.sort_order || 0)]
  );
  const rows = await query('SELECT * FROM issues WHERE id=?', [result.insertId]);
  res.status(201).json({ success: true, issue: rows[0] });
});
exports.updateIssue = asyncHandler(async (req, res) => {
  const { journalId, volumeId, issueId } = req.params;
  const existing = await query('SELECT * FROM issues WHERE id=? AND journal_id=? AND volume_id=? LIMIT 1', [issueId, journalId, volumeId]);
  if (!existing.length) throw new AppError('Issue not found.', 404);
  const b = req.body;
  await query(
    `UPDATE issues SET issue_number=?, title=?, publish_date=?, is_published=?, sort_order=? WHERE id=?`,
    [b.issue_number ?? existing[0].issue_number, b.title ?? existing[0].title, b.publish_date || null, b.is_published ?? existing[0].is_published, b.sort_order ?? existing[0].sort_order, issueId]
  );
  const rows = await query('SELECT * FROM issues WHERE id=?', [issueId]);
  res.json({ success: true, issue: rows[0] });
});
exports.deleteIssue = asyncHandler(async (req, res) => {
  await query('DELETE FROM issues WHERE id=? AND journal_id=? AND volume_id=?', [req.params.issueId, req.params.journalId, req.params.volumeId]);
  res.json({ success: true, message: 'Issue deleted.' });
});
