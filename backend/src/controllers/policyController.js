const crypto = require('crypto');
const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const AppError = require('../utils/AppError');

exports.markEnquiriesRead = asyncHandler(async (req, res) => {
  await query('UPDATE publisher_policy_enquiries SET is_read = 1 WHERE is_read = 0');
  res.json({ success: true });
});
const { makeSlug } = require('../utils/slug');
const { sendMail } = require('../utils/mailer');
const { sanitizeHtml } = require('../utils/sanitizeHtml');
const { parseReadCutoff } = require('../utils/notificationReadCutoff');
const { ensureNotificationSchema } = require('../utils/ensureNotificationSchema');

function parseJSON(val, fallback) {
  if (val === null || val === undefined || val === '') return fallback;
  if (typeof val === 'object') return val;
  try { return JSON.parse(val); } catch { return fallback; }
}

function toBool(v, fallback = false) {
  if (v === undefined || v === null || v === '') return fallback;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v === 1;
  const s = String(v).toLowerCase().trim();
  if (['1', 'true', 'yes', 'on'].includes(s)) return true;
  if (['0', 'false', 'no', 'off'].includes(s)) return false;
  return fallback;
}

function clampInt(v, min, max, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function sanitizePlain(v, max = 500) {
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  if (!s) return null;
  return s.slice(0, max);
}

function sanitizeEmail(v) {
  const s = sanitizePlain(v, 190);
  return s ? s.toLowerCase() : null;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || ''));
}

function hashAnswer(challengeId, answer) {
  const secret = process.env.JWT_SECRET || 's3-publications-captcha-secret';
  return crypto.createHash('sha256').update(`${challengeId}|${String(answer).trim().toLowerCase()}|${secret}`).digest('hex');
}

function makeChallengeId() {
  return crypto.randomBytes(16).toString('hex');
}

async function getPageSettingsRow() {
  const rows = await query('SELECT * FROM publisher_policy_settings WHERE id = 1 LIMIT 1');
  return rows[0] || null;
}
async function getCaptchaSettingsRow() {
  const rows = await query('SELECT * FROM publisher_policy_captcha_settings WHERE id = 1 LIMIT 1');
  return rows[0] || null;
}
async function getFormSettingsRow() {
  const rows = await query('SELECT * FROM publisher_policy_form_settings WHERE id = 1 LIMIT 1');
  return rows[0] || null;
}

async function getAdminBundle() {
  const [page, captcha, form, sections, fields] = await Promise.all([
    getPageSettingsRow(),
    getCaptchaSettingsRow(),
    getFormSettingsRow(),
    query('SELECT * FROM publisher_policies ORDER BY sort_order ASC, id ASC'),
    query('SELECT * FROM publisher_policy_form_fields ORDER BY sort_order ASC, id ASC'),
  ]);
  return { page, captcha, form, sections, fields: fields.map(f => ({ ...f, options: parseJSON(f.options_json, []) })) };
}

async function getPublicBundle() {
  const [page, captcha, form, sections, fields] = await Promise.all([
    getPageSettingsRow(),
    getCaptchaSettingsRow(),
    getFormSettingsRow(),
    query("SELECT id, title, slug, short_description, content, sort_order, updated_at, status FROM publisher_policies WHERE status='published' AND is_published=1 ORDER BY sort_order ASC, id ASC"),
    query('SELECT id, field_key, label, placeholder, field_type, options_json, required, sort_order, is_active, width FROM publisher_policy_form_fields WHERE is_active=1 ORDER BY sort_order ASC, id ASC'),
  ]);
  return {
    page,
    captcha: captcha ? {
      enabled: !!Number(captcha.enabled),
      captcha_type: captcha.captcha_type || 'math',
      refresh_enabled: !!Number(captcha.refresh_enabled),
      accessibility_enabled: !!Number(captcha.accessibility_enabled),
      enable_for_enquiry: !!Number(captcha.enable_for_enquiry),
      instruction_text: captcha.instruction_text || '',
      expiry_seconds: Number(captcha.expiry_seconds || 300),
    } : null,
    form,
    sections,
    fields: fields.map(f => ({ ...f, options: parseJSON(f.options_json, []) })),
  };
}

// ===================== ADMIN =====================
exports.adminGetBundle = asyncHandler(async (req, res) => {
  res.json({ success: true, ...(await getAdminBundle()) });
});

exports.updatePageSettings = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const existing = await getPageSettingsRow();
  if (!existing) throw new AppError('Publisher policy settings not found. Run migrations.', 404);
  await query(
    `UPDATE publisher_policy_settings SET
      page_title=?, page_subtitle=?, intro_heading=?, intro_description=?, seo_title=?, seo_description=?, page_enabled=?,
      publisher_name=?, publisher_address=?, contact_email=?, website_url=?, footer_info=?, last_updated_at=NOW()
     WHERE id=1`,
    [
      sanitizePlain(b.page_title, 255) || 'Publisher Policies',
      sanitizePlain(b.page_subtitle, 255),
      sanitizePlain(b.intro_heading, 255),
      b.intro_description != null ? String(b.intro_description).trim().slice(0, 10000) : null,
      sanitizePlain(b.seo_title, 255),
      sanitizePlain(b.seo_description, 500),
      toBool(b.page_enabled, true) ? 1 : 0,
      sanitizePlain(b.publisher_name, 255),
      b.publisher_address != null ? String(b.publisher_address) : null,
      sanitizeEmail(b.contact_email),
      sanitizePlain(b.website_url, 500),
      b.footer_info != null ? String(b.footer_info) : null,
    ]
  );
  res.json({ success: true, page: await getPageSettingsRow() });
});

exports.updateCaptchaSettings = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const existing = await getCaptchaSettingsRow();
  if (!existing) throw new AppError('CAPTCHA settings not found. Run migrations.', 404);
  const captchaType = ['math', 'text'].includes(String(b.captcha_type || '').toLowerCase()) ? String(b.captcha_type).toLowerCase() : (existing.captcha_type || 'math');
  await query(
    `UPDATE publisher_policy_captcha_settings SET
      enabled=?, captcha_type=?, expiry_seconds=?, refresh_enabled=?, max_attempts=?, rate_limit_window_seconds=?, rate_limit_max=?,
      enable_for_enquiry=?, accessibility_enabled=?, form_enabled=?, instruction_text=?, success_message=?, error_message=?, expired_message=?
     WHERE id=1`,
    [
      toBool(b.enabled, true) ? 1 : 0,
      captchaType,
      clampInt(b.expiry_seconds, 60, 3600, Number(existing.expiry_seconds || 300)),
      toBool(b.refresh_enabled, true) ? 1 : 0,
      clampInt(b.max_attempts, 1, 20, Number(existing.max_attempts || 5)),
      clampInt(b.rate_limit_window_seconds, 60, 86400, Number(existing.rate_limit_window_seconds || 600)),
      clampInt(b.rate_limit_max, 1, 500, Number(existing.rate_limit_max || 20)),
      toBool(b.enable_for_enquiry, true) ? 1 : 0,
      toBool(b.accessibility_enabled, true) ? 1 : 0,
      toBool(b.form_enabled, true) ? 1 : 0,
      sanitizePlain(b.instruction_text, 255),
      sanitizePlain(b.success_message, 255),
      sanitizePlain(b.error_message, 255),
      sanitizePlain(b.expired_message, 255),
    ]
  );
  res.json({ success: true, captcha: await getCaptchaSettingsRow() });
});

exports.updateFormSettings = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const existing = await getFormSettingsRow();
  if (!existing) throw new AppError('Form settings not found. Run migrations.', 404);
  const notificationEmail = sanitizeEmail(b.notification_email);
  if (b.notification_email && !notificationEmail) throw new AppError('Notification email is invalid.', 400);
  await query(
    `UPDATE publisher_policy_form_settings SET enabled=?, heading=?, description=?, submit_text=?, success_message=?, error_message=?, notification_email=? WHERE id=1`,
    [
      toBool(b.enabled, true) ? 1 : 0,
      sanitizePlain(b.heading, 255),
      b.description != null ? String(b.description) : null,
      sanitizePlain(b.submit_text, 120) || 'Submit Enquiry',
      sanitizePlain(b.success_message, 255),
      sanitizePlain(b.error_message, 255),
      notificationEmail,
    ]
  );
  res.json({ success: true, form: await getFormSettingsRow() });
});

// Form fields
exports.listFormFields = asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM publisher_policy_form_fields ORDER BY sort_order ASC, id ASC');
  res.json({ success: true, fields: rows.map(f => ({ ...f, options: parseJSON(f.options_json, []) })) });
});

exports.createFormField = asyncHandler(async (req, res) => {
  const b = req.body || {};
  const label = sanitizePlain(b.label, 180);
  if (!label) throw new AppError('Field label is required.', 400);
  const fieldType = ['text', 'email', 'textarea', 'dropdown'].includes(b.field_type) ? b.field_type : 'text';
  const keyBase = makeSlug(b.field_key || label, 'field').replace(/-/g, '_');
  let fieldKey = keyBase;
  let i = 1;
  while ((await query('SELECT id FROM publisher_policy_form_fields WHERE field_key=? LIMIT 1', [fieldKey])).length) {
    fieldKey = `${keyBase}_${i++}`;
  }
  const options = Array.isArray(b.options) ? b.options.map(o => String(o).trim()).filter(Boolean) : [];
  const sortRow = await query('SELECT COALESCE(MAX(sort_order),0) AS m FROM publisher_policy_form_fields');
  const sortOrder = b.sort_order !== undefined ? Number(b.sort_order) : Number(sortRow[0].m || 0) + 1;
  const result = await query(
    `INSERT INTO publisher_policy_form_fields (field_key,label,placeholder,field_type,options_json,required,sort_order,is_active,is_system,width)
     VALUES (?,?,?,?,?,?,?,?,0,?)`,
    [fieldKey, label, sanitizePlain(b.placeholder, 255), fieldType, JSON.stringify(options), toBool(b.required, false) ? 1 : 0, sortOrder, toBool(b.is_active, true) ? 1 : 0, ['half','full'].includes(b.width) ? b.width : 'full']
  );
  const rows = await query('SELECT * FROM publisher_policy_form_fields WHERE id=?', [result.insertId]);
  res.status(201).json({ success: true, field: { ...rows[0], options: parseJSON(rows[0].options_json, []) } });
});

exports.updateFormField = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const rows = await query('SELECT * FROM publisher_policy_form_fields WHERE id=? LIMIT 1', [id]);
  if (!rows.length) throw new AppError('Form field not found.', 404);
  const existing = rows[0];
  const b = req.body || {};
  const label = sanitizePlain(b.label, 180) || existing.label;
  const fieldType = ['text', 'email', 'textarea', 'dropdown'].includes(b.field_type) ? b.field_type : existing.field_type;
  const options = Array.isArray(b.options) ? b.options.map(o => String(o).trim()).filter(Boolean) : parseJSON(existing.options_json, []);
  const isSystem = Number(existing.is_system) === 1;
  // system fields keep key and type compatibility for core fields
  const fieldKey = isSystem ? existing.field_key : (sanitizePlain(b.field_key, 80) || existing.field_key);
  await query(
    `UPDATE publisher_policy_form_fields SET field_key=?, label=?, placeholder=?, field_type=?, options_json=?, required=?, sort_order=?, is_active=?, width=? WHERE id=?`,
    [fieldKey, label, sanitizePlain(b.placeholder, 255), isSystem ? existing.field_type : fieldType, JSON.stringify(options), toBool(b.required, !!Number(existing.required)) ? 1 : 0, b.sort_order !== undefined ? Number(b.sort_order) : existing.sort_order, toBool(b.is_active, !!Number(existing.is_active)) ? 1 : 0, ['half','full'].includes(b.width) ? b.width : existing.width, id]
  );
  const out = await query('SELECT * FROM publisher_policy_form_fields WHERE id=?', [id]);
  res.json({ success: true, field: { ...out[0], options: parseJSON(out[0].options_json, []) } });
});

exports.deleteFormField = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const rows = await query('SELECT * FROM publisher_policy_form_fields WHERE id=? LIMIT 1', [id]);
  if (!rows.length) throw new AppError('Form field not found.', 404);
  if (Number(rows[0].is_system) === 1) throw new AppError('Default system fields cannot be deleted. You can disable them instead.', 400);
  await query('DELETE FROM publisher_policy_form_fields WHERE id=?', [id]);
  res.json({ success: true, message: 'Field deleted.' });
});

exports.reorderFormFields = asyncHandler(async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (!it || !it.id) continue;
    await query('UPDATE publisher_policy_form_fields SET sort_order=? WHERE id=?', [Number(it.sort_order ?? i + 1), it.id]);
  }
  res.json({ success: true, message: 'Field order updated.' });
});
// ===================== POLICY SECTIONS =====================
exports.list = asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM publisher_policies ORDER BY sort_order ASC, id ASC');
  res.json({ success: true, policies: rows });
});

exports.create = asyncHandler(async (req, res) => {
  const b = req.body || {};
  if (!sanitizePlain(b.title, 255)) throw new AppError('Title is required.', 400);
  const slug = makeSlug(b.slug || b.title, 'policy');
  const dup = await query('SELECT id FROM publisher_policies WHERE slug=? LIMIT 1', [slug]);
  if (dup.length) throw new AppError('A policy with this slug already exists.', 400);
  const status = b.status === 'draft' || String(b.is_published) === '0' ? 'draft' : 'published';
  const isPublished = status === 'published' ? 1 : 0;
  const sortRow = await query('SELECT COALESCE(MAX(sort_order),0) AS m FROM publisher_policies');
  const sortOrder = b.sort_order !== undefined && b.sort_order !== '' ? Number(b.sort_order) : Number(sortRow[0].m || 0) + 1;
  const result = await query(
    `INSERT INTO publisher_policies (journal_id, title, slug, short_description, content, sort_order, is_published, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [b.journal_id || null, sanitizePlain(b.title,255), slug, sanitizePlain(b.short_description, 1000), sanitizeHtml(b.content), sortOrder, isPublished, status]
  );
  const rows = await query('SELECT * FROM publisher_policies WHERE id=?', [result.insertId]);
  res.status(201).json({ success: true, policy: rows[0] });
});

exports.update = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const ex = await query('SELECT * FROM publisher_policies WHERE id=? LIMIT 1', [id]);
  if (!ex.length) throw new AppError('Policy not found.', 404);
  const b = req.body || {}; const o = ex[0];
  const title = b.title !== undefined ? sanitizePlain(b.title,255) : o.title;
  if (!title) throw new AppError('Title is required.', 400);
  const slug = makeSlug(b.slug || title || o.slug, 'policy');
  const dup = await query('SELECT id FROM publisher_policies WHERE slug=? AND id!=? LIMIT 1', [slug, id]);
  if (dup.length) throw new AppError('Another policy uses this slug.', 400);
  let status = o.status || (Number(o.is_published) === 1 ? 'published' : 'draft');
  if (b.status === 'draft' || b.status === 'published') status = b.status;
  else if (b.is_published !== undefined) status = Number(b.is_published) === 1 ? 'published' : 'draft';
  const isPublished = status === 'published' ? 1 : 0;
  await query(
    `UPDATE publisher_policies SET journal_id=?, title=?, slug=?, short_description=?, content=?, sort_order=?, is_published=?, status=? WHERE id=?`,
    [b.journal_id !== undefined ? (b.journal_id || null) : o.journal_id, title, slug, b.short_description !== undefined ? sanitizePlain(b.short_description, 1000) : o.short_description, b.content !== undefined ? sanitizeHtml(b.content) : o.content, b.sort_order !== undefined ? Number(b.sort_order) : o.sort_order, isPublished, status, id]
  );
  const rows = await query('SELECT * FROM publisher_policies WHERE id=?', [id]);
  res.json({ success: true, policy: rows[0] });
});

exports.remove = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const ex = await query('SELECT id FROM publisher_policies WHERE id=? LIMIT 1', [id]);
  if (!ex.length) throw new AppError('Policy not found.', 404);
  await query('DELETE FROM publisher_policies WHERE id=?', [id]);
  res.json({ success: true, message: 'Policy deleted.' });
});

exports.reorder = asyncHandler(async (req, res) => {
  const items = Array.isArray(req.body?.items) ? req.body.items : [];
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (!it || !it.id) continue;
    await query('UPDATE publisher_policies SET sort_order=? WHERE id=?', [Number(it.sort_order ?? i + 1), it.id]);
  }
  res.json({ success: true, message: 'Policy order updated.' });
});

exports.publish = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const ex = await query('SELECT id FROM publisher_policies WHERE id=? LIMIT 1', [id]);
  if (!ex.length) throw new AppError('Policy not found.', 404);
  await query("UPDATE publisher_policies SET status='published', is_published=1 WHERE id=?", [id]);
  const rows = await query('SELECT * FROM publisher_policies WHERE id=?', [id]);
  res.json({ success: true, policy: rows[0] });
});

exports.unpublish = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const ex = await query('SELECT id FROM publisher_policies WHERE id=? LIMIT 1', [id]);
  if (!ex.length) throw new AppError('Policy not found.', 404);
  await query("UPDATE publisher_policies SET status='draft', is_published=0 WHERE id=?", [id]);
  const rows = await query('SELECT * FROM publisher_policies WHERE id=?', [id]);
  res.json({ success: true, policy: rows[0] });
});

// ===================== ENQUIRIES (ADMIN) =====================
exports.markEnquiriesRead = asyncHandler(async (req, res) => {
  await ensureNotificationSchema();
  const before = parseReadCutoff(req.body);
  if (before !== null) {
    await query('UPDATE publisher_policy_enquiries SET is_read = 1, read_at = COALESCE(read_at, NOW()) WHERE is_read = 0 AND UNIX_TIMESTAMP(created_at) <= ?', [before]);
  } else {
    await query('UPDATE publisher_policy_enquiries SET is_read = 1, read_at = COALESCE(read_at, NOW()) WHERE is_read = 0');
  }
  const rows = await query('SELECT COUNT(*) AS cnt FROM publisher_policy_enquiries WHERE is_read = 0');
  res.json({ success: true, unreadCount: Number(rows[0]?.cnt || 0) });
});

exports.listEnquiries = asyncHandler(async (req, res) => {
  const { q, status, from, to } = req.query;
  let sql = 'SELECT * FROM publisher_policy_enquiries WHERE 1=1';
  const params = [];
  if (status) { sql += ' AND status = ?'; params.push(status); }
  if (q) { sql += ' AND (name LIKE ? OR email LIKE ? OR subject LIKE ? OR message LIKE ?)'; const like = `%${q}%`; params.push(like, like, like, like); }
  if (from) { sql += ' AND DATE(created_at) >= ?'; params.push(from); }
  if (to) { sql += ' AND DATE(created_at) <= ?'; params.push(to); }
  sql += ' ORDER BY created_at DESC, id DESC LIMIT 500';
  const rows = await query(sql, params);
  res.json({ success: true, enquiries: rows.map(r => ({ ...r, form_data: parseJSON(r.form_data_json, {}) })) });
});

exports.getEnquiry = asyncHandler(async (req, res) => {
  const rows = await query('SELECT * FROM publisher_policy_enquiries WHERE id=? LIMIT 1', [req.params.id]);
  if (!rows.length) throw new AppError('Enquiry not found.', 404);
  res.json({ success: true, enquiry: { ...rows[0], form_data: parseJSON(rows[0].form_data_json, {}) } });
});

exports.updateEnquiry = asyncHandler(async (req, res) => {
  const id = req.params.id;
  const rows = await query('SELECT * FROM publisher_policy_enquiries WHERE id=? LIMIT 1', [id]);
  if (!rows.length) throw new AppError('Enquiry not found.', 404);
  const b = req.body || {};
  const existing = rows[0];
  const status = ['New','Read','Replied','Closed'].includes(b.status) ? b.status : existing.status;
  const isRead = b.is_read !== undefined ? (toBool(b.is_read, false) ? 1 : 0) : (status !== 'New' ? 1 : Number(existing.is_read || 0));
  await query('UPDATE publisher_policy_enquiries SET status=?, is_read=?, admin_notes=? WHERE id=?', [status, isRead, b.admin_notes !== undefined ? b.admin_notes : existing.admin_notes, id]);
  const out = await query('SELECT * FROM publisher_policy_enquiries WHERE id=?', [id]);
  res.json({ success: true, enquiry: { ...out[0], form_data: parseJSON(out[0].form_data_json, {}) } });
});

exports.deleteEnquiry = asyncHandler(async (req, res) => {
  await query('DELETE FROM publisher_policy_enquiries WHERE id=?', [req.params.id]);
  res.json({ success: true, message: 'Enquiry deleted.' });
});

exports.exportEnquiries = asyncHandler(async (req, res) => {
  const rows = await query('SELECT id,name,email,subject,message,status,is_read,created_at FROM publisher_policy_enquiries ORDER BY created_at DESC, id DESC');
  const header = ['ID','Name','Email','Subject','Message','Status','Read','Created At'];
  const escape = (v) => `"${String(v ?? '').replace(/"/g,'""')}"`;
  const csv = [header.join(','), ...rows.map(r => [r.id,r.name,r.email,r.subject,r.message,r.status,r.is_read ? 'Yes':'No',r.created_at].map(escape).join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="publisher-policy-enquiries.csv"');
  res.send(csv);
});

// ===================== PUBLIC =====================
exports.getPublicPage = asyncHandler(async (req, res) => {
  const bundle = await getPublicBundle();
  if (!bundle.page) throw new AppError('Publisher policies page is not configured.', 404);
  if (!Number(bundle.page.page_enabled)) {
    return res.status(404).json({ success: false, message: 'Publisher policies page is currently unavailable.' });
  }
  res.json({ success: true, ...bundle, sections: bundle.sections.map(s => ({ ...s, content: sanitizeHtml(s.content) })), policies: bundle.sections.map(s => ({ ...s, content: sanitizeHtml(s.content) })) });
});

exports.getPublicPolicy = asyncHandler(async (req, res) => {
  const rows = await query("SELECT * FROM publisher_policies WHERE slug=? AND status='published' AND is_published=1 LIMIT 1", [req.params.slug]);
  if (!rows.length) throw new AppError('Policy not found.', 404);
  res.json({ success: true, policy: { ...rows[0], content: sanitizeHtml(rows[0].content) } });
});

// CAPTCHA
function randomInt(min, max) { return crypto.randomInt(min, max + 1); }
function generateChallenge(captchaType) {
  if (captchaType === 'text') {
    const a = randomInt(2, 9);
    const b = randomInt(2, 9);
    const words = ['alpha','bravo','citrus','delta','ember','flora','grove','harbor'];
    const w = words[randomInt(0, words.length-1)];
    const answer = `${w}${a + b}`;
    return {
      type: 'text',
      prompt: `Accessibility check: type the word "${w}" followed by the sum of ${a} + ${b} (example: ${words[0]}5).`,
      answer,
    };
  }
  // default math
  const a = randomInt(1, 12);
  const b = randomInt(1, 12);
  const ops = ['+','+','-']; // bias to easy
  const op = ops[randomInt(0, ops.length-1)];
  let left=a, right=b, ans;
  if (op === '+') { ans = left + right; }
  else { if (left < right) [left,right] = [right,left]; ans = left - right; }
  return { type: 'math', prompt: `What is ${left} ${op} ${right}?`, answer: String(ans) };
}

exports.generateCaptcha = asyncHandler(async (req, res) => {
  const settings = await getCaptchaSettingsRow();
  if (!settings || !Number(settings.enabled) || !Number(settings.enable_for_enquiry)) {
    return res.json({ success: true, captcha: { required: false } });
  }
  const ip = (req.headers['x-forwarded-for'] || req.ip || '').toString().split(',')[0].trim().slice(0,80);
  const windowSeconds = clampInt(settings.rate_limit_window_seconds, 60, 86400, 600);
  const maxGen = clampInt(settings.rate_limit_max, 1, 500, 20);
  const recent = await query(
    `SELECT COUNT(*) AS c FROM publisher_policy_captcha_challenges WHERE ip_address=? AND created_at >= DATE_SUB(NOW(), INTERVAL ${windowSeconds} SECOND)`,
    [ip || 'unknown']
  );
  if (Number(recent[0].c || 0) >= maxGen) {
    throw new AppError('Too many verification requests. Please wait a few minutes and try again.', 429);
  }

  const type = settings.captcha_type === 'text' ? 'text' : 'math';
  const challenge = generateChallenge(type);
  const challengeId = makeChallengeId();
  const expiresSeconds = clampInt(settings.expiry_seconds, 60, 3600, 300);
  const answerHash = hashAnswer(challengeId, challenge.answer);
  await query(
    `INSERT INTO publisher_policy_captcha_challenges (challenge_id, answer_hash, challenge_type, expires_at, max_attempts, ip_address)
     VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL ${expiresSeconds} SECOND), ?, ?)`,
    [challengeId, answerHash, challenge.type, clampInt(settings.max_attempts,1,20,5), ip || null]
  );

  res.json({
    success: true,
    captcha: {
      required: true,
      challengeId,
      type: challenge.type,
      prompt: challenge.prompt,
      expiresInSeconds: expiresSeconds,
      refreshEnabled: !!Number(settings.refresh_enabled),
      accessibilityEnabled: !!Number(settings.accessibility_enabled),
      instructionText: settings.instruction_text || 'Please solve the verification challenge before submitting the form.',
    }
  });
});

async function verifyCaptcha({ challengeId, answer, ip }) {
  const settings = await getCaptchaSettingsRow();
  if (!settings || !Number(settings.enabled) || !Number(settings.enable_for_enquiry)) return { ok: true, skipped: true };
  if (!challengeId || !answer) {
    return { ok: false, message: settings.error_message || 'Verification is required.' };
  }
  const rows = await query('SELECT *, (expires_at < NOW()) AS is_expired FROM publisher_policy_captcha_challenges WHERE challenge_id=? LIMIT 1', [challengeId]);
  if (!rows.length) return { ok: false, message: settings.error_message || 'Verification challenge is invalid. Please refresh and try again.' };
  const ch = rows[0];
  if (ch.used_at) return { ok: false, message: settings.error_message || 'This verification challenge was already used. Please refresh.' };
  if (Number(ch.is_expired) === 1) {
    return { ok: false, message: settings.expired_message || 'The verification challenge has expired. Please refresh and try again.', expired: true };
  }
  if (Number(ch.attempts) >= Number(ch.max_attempts || 5)) {
    return { ok: false, message: settings.error_message || 'Too many incorrect attempts. Please refresh the challenge.' };
  }
  const expected = hashAnswer(challengeId, answer);
  const ok = crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(String(ch.answer_hash)));
  if (!ok) {
    await query('UPDATE publisher_policy_captcha_challenges SET attempts = attempts + 1 WHERE id=?', [ch.id]);
    return { ok: false, message: settings.error_message || 'The verification answer is incorrect. Please try again.' };
  }
  await query('UPDATE publisher_policy_captcha_challenges SET used_at = NOW() WHERE id=?', [ch.id]);
  return { ok: true };
}

// Public enquiry submit
exports.submitEnquiry = asyncHandler(async (req, res) => {
  const page = await getPageSettingsRow();
  const formSettings = await getFormSettingsRow();
  const captchaSettings = await getCaptchaSettingsRow();
  if (!page || !Number(page.page_enabled)) throw new AppError('Publisher policies page is currently unavailable.', 404);
  if (!formSettings || !Number(formSettings.enabled)) throw new AppError('The enquiry form is currently disabled.', 400);
  if (captchaSettings && !Number(captchaSettings.form_enabled)) throw new AppError('The enquiry form is currently disabled.', 400);

  const ip = (req.headers['x-forwarded-for'] || req.ip || '').toString().split(',')[0].trim().slice(0,80);
  const body = req.body || {};

  // Rate limit submissions by IP
  const windowSeconds = clampInt(captchaSettings?.rate_limit_window_seconds, 60, 86400, 600);
  const maxSubs = clampInt(captchaSettings?.rate_limit_max, 1, 500, 20);
  const recentSubs = await query(
    `SELECT COUNT(*) AS c FROM publisher_policy_enquiries WHERE ip_address=? AND created_at >= DATE_SUB(NOW(), INTERVAL ${windowSeconds} SECOND)`,
    [ip || 'unknown']
  );
  if (Number(recentSubs[0].c || 0) >= maxSubs) {
    throw new AppError('Too many submissions from this network. Please try again later.', 429);
  }

  const captchaResult = await verifyCaptcha({ challengeId: body.captcha_challenge_id, answer: body.captcha_answer, ip });
  if (!captchaResult.ok) throw new AppError(captchaResult.message, 400);

  const fields = await query('SELECT * FROM publisher_policy_form_fields WHERE is_active=1 ORDER BY sort_order ASC, id ASC');
  const data = {};
  const errors = [];
  for (const field of fields) {
    const key = field.field_key;
    const raw = body[key] ?? body.fields?.[key] ?? '';
    const val = typeof raw === 'string' ? raw.trim() : String(raw ?? '').trim();
    if (Number(field.required) === 1 && !val) errors.push(`${field.label} is required.`);
    if (val && field.field_type === 'email' && !isValidEmail(val)) errors.push(`${field.label} must be a valid email address.`);
    if (val && field.field_type === 'dropdown') {
      const options = parseJSON(field.options_json, []).map(String);
      if (options.length && !options.includes(val)) errors.push(`${field.label} contains an invalid selection.`);
    }
    data[key] = val.slice(0, field.field_type === 'textarea' ? 5000 : 255);
  }
  // basic honeypot
  if (body.website_url_hp) {
    return res.json({ success: true, message: formSettings.success_message || 'Thank you. Your enquiry has been received.' });
  }
  if (errors.length) throw new AppError(errors[0], 400);

  const name = sanitizePlain(data.full_name || data.name || body.name, 180);
  const email = sanitizeEmail(data.email || body.email);
  const subject = sanitizePlain(data.subject || body.subject, 255);
  const message = (data.message || body.message || '').toString().trim().slice(0, 5000);
  if (!name || !email || !message) throw new AppError('Name, email, and message are required.', 400);
  if (!isValidEmail(email)) throw new AppError('A valid email address is required.', 400);

  const result = await query(
    `INSERT INTO publisher_policy_enquiries (name,email,subject,message,form_data_json,status,is_read,ip_address,user_agent)
     VALUES (?,?,?,?,?, 'New', 0, ?, ?)`,
    [name, email, subject, message, JSON.stringify(data), ip || null, String(req.headers['user-agent'] || '').slice(0,500)]
  );

  // Notify (best-effort)
  const notifyTo = formSettings.notification_email || page.contact_email || process.env.SMTP_FROM || null;
  if (notifyTo) {
    const lines = Object.entries(data).map(([k,v]) => `<p><strong>${k}:</strong> ${String(v || '').replace(/</g,'&lt;')}</p>`).join('');
    try {
      await sendMail({
        to: notifyTo,
        subject: `Publisher Policy Enquiry${subject ? ': ' + subject : ''}`,
        html: `<p>A new publisher policy enquiry was submitted.</p>${lines}<p><strong>IP:</strong> ${ip || 'N/A'}</p>`,
        text: `New publisher policy enquiry from ${name} (${email})\n${subject || ''}\n\n${message}`,
      });
    } catch (e) {
      console.error('Publisher enquiry email failed:', e.message);
    }
  }

  res.status(201).json({ success: true, message: formSettings.success_message || 'Thank you. Your enquiry has been received.', id: result.insertId });
});
