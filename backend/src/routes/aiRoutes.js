/**
 * aiRoutes.js — Routes du module IA (limitées en débit).
 */
'use strict';

const express = require('express');
const ctrl = require('../controllers/aiController');
const { aiLimiter } = require('../middleware/rateLimiters');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

router.use(aiLimiter, optionalAuth);

router.get('/status', ctrl.status);
router.post('/product-description', ctrl.productDescription);
router.post('/recommendations', ctrl.recommendations);
router.post('/surf-assistant', ctrl.surfAssistant);
router.post('/reviews-summary', ctrl.reviewsSummary);
router.post('/product-question', ctrl.productQuestion);

module.exports = router;
