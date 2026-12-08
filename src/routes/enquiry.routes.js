const express = require('express');
const enquiryController = require('../controllers/enquiry.controller');
const adminController = require('../controllers/admin.controller');
const validate = require('../middleware/validate.middleware');
const { authenticate, authorizeRoles } = require('../middleware/auth.middleware');
const { createEnquirySchema, newsletterSchema } = require('../validators/public.validator');

const router = express.Router();

router.post('/', validate({ body: createEnquirySchema }), enquiryController.createEnquiry);
router.post('/newsletter', validate({ body: newsletterSchema }), enquiryController.subscribeNewsletter);
router.get('/', authenticate, authorizeRoles('admin'), adminController.listEnquiries);

module.exports = router;
