// Allowlist-based HTML sanitizer for rich-text content (no external deps).
// Email addresses are always plain text: mailto links, underlines and custom
// email colours are stripped while all other links and formatting are kept.
const ALLOWED_TAGS = new Set([
  'p','br','strong','b','em','i','u','s','strike','h1','h2','h3','h4','ul','ol','li','blockquote','a','code','pre','hr','span'
]);
const ALLOWED_ATTRS = {
  a: new Set(['href','title','target','rel']),
  p: new Set(['style']),
  h1: new Set(['style']),
  h2: new Set(['style']),
  h3: new Set(['style']),
  h4: new Set(['style']),
  blockquote: new Set(['style']),
  li: new Set(['style']),
  ul: new Set(['style']),
  ol: new Set(['style']),
  span: new Set(['style']),
};

const EMAIL_ONLY_RE = /^\s*[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\s*$/i;

function escapeAttr(v) {
  return String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function decodeEntities(v) {
  return String(v || '')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&(colon|sol|at|amp|nbsp);/gi, (_, n) => ({ colon: ':', sol: '/', at: '@', amp: '&', nbsp: ' ' }[n.toLowerCase()] || n));
}

function stripTags(html) {
  return String(html || '').replace(/<[^>]*>/g, '');
}

function cleanUrl(url) {
  const s = decodeEntities(String(url || '').trim());
  // mailto: is intentionally disallowed; email addresses must stay plain text.
  if (/^(https?:|\/|#)/i.test(s)) return s;
  return null;
}

function cleanColor(value) {
  const c = String(value || '').trim();
  if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(c)) return c;
  if (/^rgb\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}\s*\)$/i.test(c)) return c;
  return null;
}

function cleanStyle(value) {
  const parts = String(value || '').split(';');
  const kept = [];
  for (const part of parts) {
    const m = part.trim().match(/^(text-align|color)\s*:\s*([^;!]+)$/i);
    if (!m) continue;
    const prop = m[1].toLowerCase();
    const val = m[2].trim();
    if (prop === 'text-align' && /^(left|center|right|justify)$/i.test(val)) {
      kept.push(`text-align: ${val.toLowerCase()}`);
    } else if (prop === 'color') {
      const safe = cleanColor(val);
      if (safe) kept.push(`color: ${safe}`);
    }
  }
  return kept.length ? kept.join('; ') : null;
}

// Convert any mailto hyperlink / underline / colour applied specifically to an
// email address back to ordinary plain text without touching other links.
function stripEmailLinks(input) {
  let html = String(input ?? '');

  // Unwrap <a href="mailto:...">content</a> -> content
  html = html.replace(/<a\b[^>]*>([\s\S]*?)<\/a\s*>/gi, (match, inner) => {
    const hrefMatch = match.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const href = decodeEntities(hrefMatch?.[1] ?? hrefMatch?.[2] ?? hrefMatch?.[3] ?? '');
    return /^\s*mailto:/i.test(href) ? inner : match;
  });

  // Unwrap <u>email@domain.com</u>
  html = html.replace(/<u\b[^>]*>([\s\S]*?)<\/u\s*>/gi, (match, inner) => {
    return EMAIL_ONLY_RE.test(decodeEntities(stripTags(inner))) ? inner : match;
  });

  // Remove underline / colour styles on elements containing only an email address
  html = html.replace(/<(span|u|font)\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi, (match, tag, attrs, inner) => {
    if (!EMAIL_ONLY_RE.test(decodeEntities(stripTags(inner)))) return match;
    const cleanedAttrs = attrs
      .replace(/\s*style\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/\s*(?:color|text-decoration|text-decoration-line)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    return `<${tag}${cleanedAttrs}>${inner}</${tag}>`;
  });

  return html;
}

function sanitizeHtml(input) {
  if (input === null || input === undefined) return '';
  let html = stripEmailLinks(String(input));
  // Remove dangerous blocks entirely
  html = html.replace(/<(script|style|iframe|object|embed|svg|math|form|input|button|template|noscript)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  html = html.replace(/<!\s*(doctype|entity)[^>]*>/gi, '');

  // Tokenise tags and sanitise
  html = html.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (match, rawTag, rawAttrs) => {
    const tag = rawTag.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return '';
    if (match.startsWith('</')) return `</${tag}>`;

    let attrs = '';
    if (ALLOWED_ATTRS[tag]) {
      const attrMatches = rawAttrs.matchAll(/([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g);
      for (const m of attrMatches) {
        const name = m[1].toLowerCase();
        if (!ALLOWED_ATTRS[tag].has(name)) continue;
        const value = m[2] ?? m[3] ?? m[4] ?? '';
        if (name === 'href') {
          const safe = cleanUrl(value);
          if (!safe) continue;
          attrs += ` href="${escapeAttr(safe)}" rel="noopener noreferrer"`;
        } else if (name === 'target') {
          if (value === '_blank') attrs += ' target="_blank"';
        } else if (name === 'style') {
          const safeStyle = cleanStyle(value);
          if (!safeStyle) continue;
          attrs += ` style="${escapeAttr(safeStyle)}"`;
        } else {
          attrs += ` ${name}="${escapeAttr(value)}"`;
        }
      }
    }
    // strip dangerous inline attributes (on*, style, etc.) implicitly by allowlist
    return `<${tag}${attrs}>`;
  });

  return stripEmailLinks(html.trim());
}

// Plain-text content stored before rich text support is converted to a single
// paragraph (or multiple paragraphs on blank lines) without losing any text.
function plainTextToHtml(text) {
  const value = String(text ?? '').trim();
  if (!value) return '';
  if (/<[a-z][\s\S]*>/i.test(value)) return sanitizeHtml(value);
  const escaped = value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
  return escaped.split(/\r?\n\s*\r?\n/).map(p => `<p>${p.replace(/\r?\n/g, '<br>')}</p>`).join('');
}

module.exports = { sanitizeHtml, stripEmailLinks, plainTextToHtml, cleanStyle, cleanUrl };
