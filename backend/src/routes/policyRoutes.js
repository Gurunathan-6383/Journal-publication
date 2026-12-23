const router = require('express').Router();
const ctrl = require('../controllers/policyController');
const { authenticate, authorize } = require('../middleware/auth');

router.use(authenticate);
const manage = authorize('Super Admin', 'Admin');

// Page/CAPTCHA/form settings
router.get('/bundle', ctrl.adminGetBundle);
router.put('/settings', manage, ctrl.updatePageSettings);
router.put('/captcha-settings', manage, ctrl.updateCaptchaSettings);
router.put('/form-settings', manage, ctrl.updateFormSettings);

// Form fields
router.get('/form-fields', ctrl.listFormFields);
router.post('/form-fields', manage, ctrl.createFormField);
router.put('/form-fields/reorder', manage, ctrl.reorderFormFields);
router.put('/form-fields/:id', manage, ctrl.updateFormField);
router.delete('/form-fields/:id', manage, ctrl.deleteFormField);

// Enquiries
router.put('/enquiries/mark-read', manage, ctrl.markEnquiriesRead);
router.get('/enquiries/export', manage, ctrl.exportEnquiries);
router.get('/enquiries', manage, ctrl.listEnquiries);
router.get('/enquiries/:id', manage, ctrl.getEnquiry);
router.put('/enquiries/:id', manage, ctrl.updateEnquiry);
router.delete('/enquiries/:id', manage, ctrl.deleteEnquiry);

// Policy sections
router.get('/', ctrl.list);
router.post('/', manage, ctrl.create);
router.put('/reorder', manage, ctrl.reorder);
router.put('/:id/publish', manage, ctrl.publish);
router.put('/:id/unpublish', manage, ctrl.unpublish);
router.put('/:id', manage, ctrl.update);
router.delete('/:id', manage, ctrl.remove);

module.exports = router;
