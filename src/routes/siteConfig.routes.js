const express = require('express');
const siteConfigController = require('../controllers/siteConfig.controller');

const router = express.Router();

router.get('/', siteConfigController.getSiteConfig);
router.get('/pages/:slug', siteConfigController.getCmsPageBySlug);

module.exports = router;
