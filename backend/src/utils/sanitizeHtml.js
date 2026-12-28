// Allowlist-based HTML sanitizer for rich-text policy content (no external deps).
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

function escapeAttr(v) {
  return String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

function cleanUrl(url) {
  const s = String(url || '').trim();
  if (/^(https?:|mailto:|\/|#)/i.test(s)) return s;
  return null;
}

function cleanStyle(value) {
  const m = String(value || '').match(/text-align\s*:\s*(left|center|right|justify)\s*;?/i);
  return m ? `text-align: ${m[1].toLowerCase()}` : null;
}

function sanitizeHtml(input) {
  if (input === null || input === undefined) return '';
  let html = String(input);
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

  return html.trim();
}

module.exports = { sanitizeHtml };
