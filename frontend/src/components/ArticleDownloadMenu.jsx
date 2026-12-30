import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download, FileText } from 'lucide-react';
import { assetUrl } from '../api/client';

function fileExt(path = '') {
  const clean = String(path).split('?')[0].split('#')[0];
  const m = clean.match(/\.([a-zA-Z0-9]+)$/);
  return m ? m[1].toLowerCase() : '';
}

function downloadName(article, path, fallbackExt) {
  const ext = fileExt(path) || fallbackExt;
  const base = String(article?.slug || article?.title || `article-${article?.id || 'download'}`)
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '') || `article-${article?.id || 'download'}`;
  return ext ? `${base}.${ext}` : base;
}

async function triggerDownload(url, filename) {
  try {
    const res = await fetch(url, { credentials: 'omit' });
    if (!res.ok) throw new Error('Download failed');
    const blob = await res.blob();
    const obj = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = obj;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(obj);
  } catch {
    // Fallback: open the file directly (still lets user save it).
    const a = document.createElement('a');
    a.href = url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    if (filename) a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }
}

export default function ArticleDownloadMenu({ article, globalAllowExport = false, variant = 'primary', size = 'md', className = '' }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const allowed = Number(article?.allow_export) === 1 || article?.allow_export === true || globalAllowExport;
  const pdfPath = article?.pdf_path ? String(article.pdf_path).trim() : '';
  const wordPath = article?.word_path ? String(article.word_path).trim() : '';
  if (!allowed) return null;

  const options = [];
  if (pdfPath) options.push({ key: 'pdf', label: 'Download PDF', url: assetUrl(pdfPath), filename: downloadName(article, pdfPath, 'pdf') });
  if (wordPath) options.push({ key: 'word', label: 'Download Word', url: assetUrl(wordPath), filename: downloadName(article, wordPath, 'docx') });
  if (options.length === 0) return null;

  const sizeClass = size === 'lg' ? 'px-5 py-3 text-sm' : 'px-4 py-2 text-sm';
  const btnBase = `inline-flex items-center gap-2 rounded-md ${sizeClass} font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-500 focus:ring-offset-1`;
  const btnClass = variant === 'outline'
    ? `${btnBase} border border-brand-800 text-brand-800 hover:bg-brand-50`
    : `${btnBase} bg-brand-800 text-white hover:bg-brand-900`;

  return (
    <div ref={ref} className={`relative inline-block text-left ${className}`}>
      <button type="button" className={btnClass} onClick={() => setOpen((v) => !v)} aria-haspopup="menu" aria-expanded={open}>
        <Download size={15} />
        <span>Download</span>
        <ChevronDown size={15} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute left-0 z-30 mt-2 w-52 rounded-md border border-brand-100 bg-white shadow-lg ring-1 ring-black/5 overflow-hidden" role="menu">
          <div className="py-1">
            {options.map((opt) => (
              <button
                key={opt.key}
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2.5 px-4 py-2.5 text-sm text-gray-700 hover:bg-brand-50 hover:text-brand-800"
                onClick={async () => { setOpen(false); await triggerDownload(opt.url, opt.filename); }}
              >
                <FileText size={15} className="text-brand-700 shrink-0" />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
