const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function formatArchiveDate(value) {
  if (!value) return '';
  const s = String(value).trim().slice(0, 10);
  const match = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (match) {
    const month = MONTHS[Number(match[2]) - 1];
    if (month) return `${Number(match[3])} ${month} ${match[1]}`;
  }
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function getJournalDisplayName(journal) {
  const name = String(journal?.name || '').trim();
  if (!name) return 'International Journal of Computational Techniques and Methods (IJCTM)';
  if (/\(IJCTM\)/i.test(name)) return name;
  if (/^IJCTM$/i.test(name)) return 'International Journal of Computational Techniques and Methods (IJCTM)';
  if (/computational techniques and methods/i.test(name)) return `${name} (IJCTM)`;
  return name;
}

export function volumeLabel(v) {
  if (!v) return '';
  if (v.volume_number !== undefined && v.volume_number !== null && v.volume_number !== '') {
    return `Volume ${v.volume_number}${v.year ? ` (${v.year})` : ''}`;
  }
  return v.display_name || v.display_label || 'Volume';
}

export function issueLabel(iss) {
  if (!iss) return '';
  return `Issue ${iss.issue_number}${iss.period ? ` (${iss.period})` : ''}`;
}

export function displayText(value) {
  if (value === null || value === undefined) return '';
  const s = String(value).trim();
  if (!s || s.toLowerCase() === 'null' || s.toLowerCase() === 'undefined') return '';
  return s;
}

export function resolveDoiUrl(article) {
  if (!article) return '';
  if (article.doi_url && String(article.doi_url).trim()) {
    const raw = String(article.doi_url).trim();
    return /^https?:\/\//i.test(raw) ? raw : `https://${raw.replace(/^\/+/, '')}`;
  }
  const doi = String(article.doi || '').trim();
  if (!doi) return '';
  if (/^https?:\/\//i.test(doi)) return doi;
  return `https://doi.org/${doi.replace(/^doi:\s*/i, '')}`;
}
