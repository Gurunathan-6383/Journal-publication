const router = require('express').Router();
const ctrl = require('../controllers/journalController');
const { authenticate, authorize } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

router.use(authenticate);

router.get('/', ctrl.list);
router.post('/', uploadImage.single('cover_image'), ctrl.create);
router.get('/:id', ctrl.getOne);
router.put('/:id', uploadImage.single('cover_image'), ctrl.update);
router.delete('/:id', authorize('Super Admin', 'Admin'), ctrl.remove);

// Menu
router.get('/:journalId/menu', ctrl.listMenu);
router.post('/:journalId/menu', ctrl.createMenuItem);
router.put('/:journalId/menu/reorder', ctrl.reorderMenuItems);
router.put('/:journalId/menu/:menuId', ctrl.updateMenuItem);
router.delete('/:journalId/menu/:menuId', ctrl.deleteMenuItem);

// Pages
router.get('/:journalId/pages', ctrl.listPages);
router.post('/:journalId/pages', ctrl.upsertPage);
router.put('/:journalId/pages', ctrl.upsertPage);
router.delete('/:journalId/pages/:pageId', ctrl.deletePage);

// Editorial board
router.get('/:journalId/editorial-board', ctrl.listBoard);
router.post('/:journalId/editorial-board', uploadImage.single('photo'), ctrl.createBoardMember);
router.put('/:journalId/editorial-board/:memberId', uploadImage.single('photo'), ctrl.updateBoardMember);
router.delete('/:journalId/editorial-board/:memberId', ctrl.deleteBoardMember);

// Volumes
router.get('/:journalId/volumes', ctrl.listVolumes);
router.post('/:journalId/volumes', uploadImage.single('cover_image'), ctrl.createVolume);
router.put('/:journalId/volumes/reorder', ctrl.reorderVolumes);
router.put('/:journalId/volumes/:volumeId', uploadImage.single('cover_image'), ctrl.updateVolume);
router.delete('/:journalId/volumes/:volumeId', ctrl.deleteVolume);

// Issues
router.get('/:journalId/issues', ctrl.listAllIssues);
router.put('/:journalId/issues/reorder', ctrl.reorderIssues);
router.get('/:journalId/volumes/:volumeId/issues', ctrl.listIssues);
router.post('/:journalId/volumes/:volumeId/issues', ctrl.createIssue);
router.put('/:journalId/volumes/:volumeId/issues/:issueId', ctrl.updateIssue);
router.delete('/:journalId/volumes/:volumeId/issues/:issueId', ctrl.deleteIssue);

module.exports = router;
