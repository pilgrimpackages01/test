const express = require('express');
const adminController = require('../controllers/adminController');
const { ensureAuthenticated } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

router.get('/login', adminController.loginPage);
router.post('/login', adminController.login);
router.get('/logout', adminController.logout);

router.get('/', ensureAuthenticated, adminController.dashboard);
router.get('/applicants', ensureAuthenticated, adminController.dashboard);
router.get('/applicant/:id', ensureAuthenticated, adminController.applicantDetails);
router.post('/applicant/:id/delete', ensureAuthenticated, adminController.deleteApplication);
router.get('/download/:id/:field', ensureAuthenticated, adminController.downloadFile);
router.get('/preview/:id/:field', ensureAuthenticated, adminController.previewFile);

router.get('/form-fields', ensureAuthenticated, adminController.formFieldsPage);
router.get('/form-fields/reorder', ensureAuthenticated, (req, res) => res.redirect('/admin/form-fields'));
router.post('/form-fields', ensureAuthenticated, adminController.addFormField);
router.post('/form-fields/reorder', ensureAuthenticated, adminController.reorderFormFields);
router.post('/form-fields/:id/toggle-active', ensureAuthenticated, adminController.toggleFieldActive);
router.post('/form-fields/:id/toggle-required', ensureAuthenticated, adminController.toggleFieldRequired);
router.post('/form-fields/:id/move-up', ensureAuthenticated, adminController.moveFieldUp);
router.post('/form-fields/:id/move-down', ensureAuthenticated, adminController.moveFieldDown);
router.post('/form-fields/:id/update-options', ensureAuthenticated, adminController.updateFieldOptions);
router.post('/form-fields/:id/delete', ensureAuthenticated, adminController.deleteFormField);

router.get('/settings', ensureAuthenticated, adminController.settingsPage);
router.post('/settings', ensureAuthenticated, adminController.updateSettings);

router.get('/share', ensureAuthenticated, adminController.sharePage);
router.get('/export/csv', ensureAuthenticated, adminController.exportCsv);
router.get('/export/excel', ensureAuthenticated, adminController.exportExcel);

module.exports = router;
