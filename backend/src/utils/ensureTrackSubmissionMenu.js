const { query } = require('../config/db');

let ensured = false;
let ensurePromise = null;

async function doEnsure() {
  try {
    const existing = await query(
      "SELECT id FROM navigation_menus WHERE path = '/track-submission' LIMIT 1"
    );
    if (existing.length) return true;

    const submission = await query(
      "SELECT sort_order FROM navigation_menus WHERE path = '/submit-article' AND location = 'header' LIMIT 1"
    );
    const targetOrder = submission.length ? Number(submission[0].sort_order) + 1 : 4;

    await query(
      "UPDATE navigation_menus SET sort_order = sort_order + 1 WHERE location = 'header' AND sort_order >= ?",
      [targetOrder]
    );
    await query(
      `INSERT INTO navigation_menus (label, path, parent_id, sort_order, is_active, open_in_new_tab, location)
       VALUES (?, ?, NULL, ?, 1, 0, 'header')`,
      ['TRACK SUBMISSION', '/track-submission', targetOrder]
    );
    console.log('Added Track Submission navigation menu item.');
    return true;
  } catch (err) {
    if (err?.code === 'ER_NO_SUCH_TABLE') return false;
    console.error('ensureTrackSubmissionMenu failed:', err.message);
    return false;
  }
}

async function ensureTrackSubmissionMenu() {
  if (ensured) return true;
  if (ensurePromise) return ensurePromise;
  ensurePromise = doEnsure()
    .then((ok) => {
      ensured = ok;
      return ok;
    })
    .finally(() => {
      ensurePromise = null;
    });
  return ensurePromise;
}

module.exports = { ensureTrackSubmissionMenu };
