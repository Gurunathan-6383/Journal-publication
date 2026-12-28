import { useMemo } from 'react';

const ALLOWED_TAGS = new Set([
  'P','BR','STRONG','B','EM','I','U','S','STRIKE','H1','H2','H3','H4','UL','OL','LI','BLOCKQUOTE','A','CODE','PRE','HR','SPAN','DIV'
]);
const ALLOWED_ATTRS = {
  A: new Set(['href', 'title', 'target', 'rel']),
  P: new Set(['style']),
  H1: new Set(['style']),
  H2: new Set(['style']),
  H3: new Set(['style']),
  H4: new Set(['style']),
  BLOCKQUOTE: new Set(['style']),
  LI: new Set(['style']),
  UL: new Set(['style']),
  OL: new Set(['style']),
  SPAN: new Set(['style']),
  DIV: new Set(['style']),
};

const EMAIL_ONLY_RE = /^\s*[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\s*$/i;

function decodeEntities(v) {
  const el = typeof document !== 'undefined' ? document.createElement('textarea') : null;
  if (el) { el.innerHTML = String(v || ''); return el.value; }
  return String(v || '').replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)));
}

function cleanUrl(url) {
  const s = decodeEntities(String(url || '').trim());
  // mailto: is intentionally disallowed; email addresses must render as plain text.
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
  const kept = [];
  for (const part of String(value || '').split(';')) {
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

// Unwrap any mailto hyperlinks and remove underline/colour applied specifically
// to email addresses, leaving every other link and formatting untouched.
function normalizeEmailText(html) {
  let out = String(html ?? '');
  out = out.replace(/<a\b[^>]*>([\s\S]*?)<\/a\s*>/gi, (match, inner) => {
    const hrefMatch = match.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i);
    const href = decodeEntities(hrefMatch?.[1] ?? hrefMatch?.[2] ?? hrefMatch?.[3] ?? '');
    return /^\s*mailto:/i.test(href) ? inner : match;
  });
  out = out.replace(/<u\b[^>]*>([\s\S]*?)<\/u\s*>/gi, (match, inner) => {
    return EMAIL_ONLY_RE.test(decodeEntities(inner.replace(/<[^>]*>/g, ''))) ? inner : match;
  });
  out = out.replace(/<(span|font)\b([^>]*)>([\s\S]*?)<\/\1\s*>/gi, (match, tag, attrs, inner) => {
    if (!EMAIL_ONLY_RE.test(decodeEntities(inner.replace(/<[^>]*>/g, '')))) return match;
    const cleanedAttrs = attrs.replace(/\s*style\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
    return `<${tag}${cleanedAttrs}>${inner}</${tag}>`;
  });
  return out;
}

export function sanitizeContentHtml(input) {
  if (!input) return '';
  if (typeof document === 'undefined') return String(input).replace(/<[^>]*>/g, '');
  const doc = new DOMParser().parseFromString(normalizeEmailText(String(input)), 'text/html');
  const walk = (node) => {
    for (const child of Array.from(node.childNodes || [])) {
      if (child.nodeType === 8) { child.remove(); continue; } // comments
      if (child.nodeType !== 1) continue;
      const tag = child.tagName.toUpperCase();
      if (!ALLOWED_TAGS.has(tag)) { child.replaceWith(...Array.from(child.childNodes || [])); continue; }
      for (const attr of Array.from(child.attributes || [])) {
        const name = attr.name.toLowerCase();
        if (!ALLOWED_ATTRS[tag]?.has(name)) { child.removeAttribute(attr.name); continue; }
        if (name === 'href') {
          const safe = cleanUrl(attr.value);
          if (!safe) { child.removeAttribute(attr.name); continue; }
          child.setAttribute('href', safe);
          child.setAttribute('rel', 'noopener noreferrer');
        } else if (name === 'style') {
          const safeStyle = cleanStyle(attr.value);
          if (!safeStyle) { child.removeAttribute(attr.name); continue; }
          child.setAttribute('style', safeStyle);
        }
      }
      walk(child);
    }
  };
  walk(doc.body);
  return normalizeEmailText(doc.body.innerHTML);
}

export default function SafeHtml({ html, className = '' }) {
  const clean = useMemo(() => sanitizeContentHtml(html), [html]);
  return <div className={className} dangerouslySetInnerHTML={{ __html: clean }} />;
}
