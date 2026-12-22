const slugify = require('slugify');

function makeSlug(text, fallback = 'item') {
  const base = slugify(String(text || ''), { lower: true, strict: true, trim: true });
  return base || fallback;
}

module.exports = { makeSlug };
