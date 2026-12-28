const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');
const { toPublicPath } = require('../middleware/upload');
const { sanitizeHtml, plainTextToHtml } = require('../utils/sanitizeHtml');

exports.getSettings = asyncHandler(async (req, res) => {
  const rows = await query('SELECT setting_key, setting_value, setting_type FROM website_settings ORDER BY setting_key ASC');
  const settings = {};
  for (const r of rows) settings[r.setting_key] = r.setting_value;
  res.json({ success: true, settings, rows });
});

exports.updateSettings = asyncHandler(async (req, res) => {
  const body = req.body || {};
  // Handle uploaded files (logo, favicon, hero_image, about_image)
  if (req.files) {
    for (const [field, files] of Object.entries(req.files)) {
      if (files && files[0]) body[field] = toPublicPath(files[0]);
    }
  }
  // Rich-text About the Journal content is sanitized before storage while all
  // other Site Settings fields remain unchanged.
  if (body.about_content !== undefined) {
    body.about_content = sanitizeHtml(plainTextToHtml(body.about_content));
  }
  // body can be a flat object of key->value
  const entries = Object.entries(body).filter(([k]) => k && !['token'].includes(k));
  for (const [key, value] of entries) {
    if (typeof value === 'object') continue;
    await query(
      `INSERT INTO website_settings (setting_key, setting_value, setting_type)
       VALUES (?, ?, 'text')
       ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
      [key, String(value)]
    );
  }
  const rows = await query('SELECT setting_key, setting_value FROM website_settings');
  const settings = {};
  for (const r of rows) settings[r.setting_key] = r.setting_value;
  res.json({ success: true, settings });
});
