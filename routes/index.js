const express = require('express');
const applicantController = require('../controllers/applicantController');
const upload = require('../middleware/upload');
const router = express.Router();

router.get('/', applicantController.showForm);
router.post('/', upload.any(), applicantController.submitApplication);
router.get('/success/:applicationId', applicantController.successPage);

module.exports = router;
