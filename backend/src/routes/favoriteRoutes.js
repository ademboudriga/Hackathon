/**
 * favoriteRoutes.js — Routes des favoris (protégées).
 */
'use strict';

const express = require('express');
const ctrl = require('../controllers/favoriteController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.get('/', ctrl.list);
router.post('/', ctrl.add);
router.delete('/:productId', ctrl.remove);

module.exports = router;
