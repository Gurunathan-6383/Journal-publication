// Parse optional mark-as-read cutoff from request body into Unix epoch seconds.
// SQL comparisons use UNIX_TIMESTAMP(<created column>) so they are immune to
// differences between the client's timezone, Node's timezone and MySQL's session timezone.
function parseReadCutoff(body) {
  const raw = body?.before;
  if (!raw) return null;
  const date = raw instanceof Date ? raw : new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  return Math.floor(date.getTime() / 1000);
}

module.exports = { parseReadCutoff };
