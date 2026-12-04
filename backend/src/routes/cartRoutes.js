/**
 * cartRoutes.js — Routes du panier (protégées).
 */
'use strict';

const express = require('express');
const ctrl = require('../controllers/cartController');
const { requireAuth } = require('../middleware/auth');
const { validateCartItem } = require('../middleware/validate');

const router = express.Router();

router.use(requireAuth);

router.get('/', ctrl.get);
router.post('/', validateCartItem, ctrl.add);
router.put('/:id', ctrl.update);
router.delete('/:id', ctrl.remove);
router.delete('/', ctrl.clear);

module.exports = router;
