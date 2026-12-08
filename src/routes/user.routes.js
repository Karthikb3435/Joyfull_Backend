const express = require('express');
const userController = require('../controllers/user.controller');
const validate = require('../middleware/validate.middleware');
const { authenticate } = require('../middleware/auth.middleware');
const { updateProfileSchema, changePasswordSchema } = require('../validators/auth.validator');

const router = express.Router();

router.use(authenticate);
router.get('/profile', userController.getProfile);
router.patch('/profile', validate({ body: updateProfileSchema }), userController.updateProfile);
router.patch('/change-password', validate({ body: changePasswordSchema }), userController.changePassword);

module.exports = router;
