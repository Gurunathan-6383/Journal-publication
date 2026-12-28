const router = require('express').Router();
const ctrl = require('../controllers/publicController');
const exportCtrl = require('../controllers/journalExportController');
const policyCtrl = require('../controllers/policyController');
const { uploadDocument } = require('../middleware/upload');

router.get('/settings', ctrl.getSettings);
router.get('/home', ctrl.getHome);
router.get('/journals', ctrl.listJournals);
router.get('/journals/:slug', ctrl.getJournalBySlug);
router.get('/journals/:slug/export/pdf', exportCtrl.exportJournalPdf);
router.get('/journals/:slug/export/word', exportCtrl.exportJournalDocx);
router.get('/journals/:slug/export/docx', exportCtrl.exportJournalDocx);
router.get('/journals/:slug/page/:pageSlug', ctrl.getJournalPage);
router.get('/journals/:slug/volumes/:volumeId', ctrl.getVolumeArchive);
router.get('/articles/:slug', ctrl.getArticleBySlug);
router.get('/articles/:id/export/pdf', exportCtrl.exportArticlePdf);

// Publisher policies (dynamic)
router.get('/publisher-policies', policyCtrl.getPublicPage);
router.get('/publisher-policies/captcha', policyCtrl.generateCaptcha);
router.post('/publisher-policies/enquiry', policyCtrl.submitEnquiry);
// Backward-compatible policy endpoints
router.get('/policies', policyCtrl.getPublicPage);
router.get('/policies/:slug', policyCtrl.getPublicPolicy);

router.get('/announcements', ctrl.listAnnouncements);
router.post('/submissions', uploadDocument.single('manuscript_file'), ctrl.createSubmission);
router.get('/track-submission', ctrl.trackSubmission);
router.post('/editor-applications', uploadDocument.single('cv_file'), ctrl.createEditorApplication);
router.post('/contact', ctrl.createContactEnquiry);

module.exports = router;
