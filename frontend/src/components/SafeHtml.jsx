import { useMemo } from 'react';

const ALLOWED_TAGS = new Set([
  'P','BR','STRONG','B','EM','I','U','S','STRIKE','H1','H2','H3','H4','UL','OL','LI','BLOCKQUOTE','A','CODE','PRE','HR','SPAN','DIV'
]);
const ALLOWED_ATTRS = { A: new Set(['href', 'title', 'target', 'rel']) };

function cleanUrl(url) {
  const s = String(url || '').trim();
  if (/^(https?:|mailto:|\/|#)/i.test(s)) return s;
  return null;
}

function sanitize(input) {
  if (!input) return '';
  if (typeof document === 'undefined') return String(input).replace(/<[^>]*>/g, '');
  const doc = new DOMParser().parseFromString(String(input), 'text/html');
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
        }
      }
      walk(child);
    }
  };
  walk(doc.body);
  return doc.body.innerHTML;
}

export default function SafeHtml({ html, className = '' }) {
  const clean = useMemo(() => sanitize(html), [html]);
  return <div className={className} dangerouslySetInnerHTML={{ __html: clean }} />;
}
