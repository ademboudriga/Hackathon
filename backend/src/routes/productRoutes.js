/**
 * productRoutes.js — Routes du catalogue produits.
 * IMPORTANT : les routes statiques sont déclarées AVANT /:id.
 */
'use strict';

const express = require('express');
const ctrl = require('../controllers/productController');

const router = express.Router();

router.get('/', ctrl.list);
router.get('/originals', ctrl.originals);
router.get('/meta/types', ctrl.metaTypes);
router.get('/search', ctrl.search);
router.get('/recommendations', ctrl.recommendations);
router.get('/category/:category', ctrl.byCategory);
router.get('/type/:type', ctrl.byType);
router.get('/:id', ctrl.getOne);

module.exports = router;
