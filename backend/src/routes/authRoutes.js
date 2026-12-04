/**
 * authRoutes.js — Routes d'authentification.
 */
'use strict';

const express = require('express');
const ctrl = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const { validateRegister, validateLogin } = require('../middleware/validate');
const { authLimiter } = require('../middleware/rateLimiters');

const router = express.Router();

router.post('/register', authLimiter, validateRegister, ctrl.register);
router.post('/login', authLimiter, validateLogin, ctrl.login);
router.get('/me', requireAuth, ctrl.me);
router.put('/me', requireAuth, ctrl.updateMe);

module.exports = router;
