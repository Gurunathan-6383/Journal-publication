const { query } = require('../config/db');
const asyncHandler = require('../utils/asyncHandler');

exports.stats = asyncHandler(async (req, res) => {
  const [[{ journals }]] = [await query('SELECT COUNT(*) AS journals FROM journals')];
  const [[{ articles }]] = [await query('SELECT COUNT(*) AS articles FROM articles')];
  const [[{ submissions }]] = [await query('SELECT COUNT(*) AS submissions FROM article_submissions')];
  const [[{ pendingSubmissions }]] = [await query("SELECT COUNT(*) AS pendingSubmissions FROM article_submissions WHERE status IN ('Submitted','Under Initial Review','Under Peer Review')")];
  const [[{ editorApplications }]] = [await query('SELECT COUNT(*) AS editorApplications FROM editor_applications')];
  const [[{ pendingApplications }]] = [await query("SELECT COUNT(*) AS pendingApplications FROM editor_applications WHERE status='Pending'")];
  const [[{ enquiries }]] = [await query('SELECT COUNT(*) AS enquiries FROM contact_enquiries')];
  const [[{ newEnquiries }]] = [await query("SELECT COUNT(*) AS newEnquiries FROM contact_enquiries WHERE status='New'")];
  const [[{ reviewers }]] = [await query('SELECT COUNT(*) AS reviewers FROM reviewers')];
  const [[{ announcements }]] = [await query('SELECT COUNT(*) AS announcements FROM announcements')];

  const recentSubmissions = await query(
    `SELECT s.id, s.reference_id, s.manuscript_title, s.author_name, s.status, s.submitted_at, j.name AS journal_name
     FROM article_submissions s LEFT JOIN journals j ON j.id=s.journal_id
     ORDER BY s.submitted_at DESC LIMIT 8`
  );
  const recentEnquiries = await query('SELECT id, name, email, subject, status, created_at FROM contact_enquiries ORDER BY created_at DESC LIMIT 8');

  res.json({
    success: true,
    stats: { journals, articles, submissions, pendingSubmissions, editorApplications, pendingApplications, enquiries, newEnquiries, reviewers, announcements },
    recentSubmissions,
    recentEnquiries,
  });
});
