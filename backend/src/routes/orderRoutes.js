/**
 * orderRoutes.js — Routes des commandes (protégées).
 */
'use strict';

const express = require('express');
const ctrl = require('../controllers/orderController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);

router.post('/', ctrl.create);
router.get('/', ctrl.list);
router.get('/:id', ctrl.getOne);

module.exports = router;
