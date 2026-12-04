/**
 * index.js (routes) — Agrégation de toutes les routes de l'API.
 */
'use strict';

const express = require('express');
const catalog = require('../services/catalogService');

const router = express.Router();

router.get('/health', (req, res) => {
  const index = catalog.loadIndex();
  res.json({
    status: 'ok',
    project: 'Decathlon Smart Sport',
    theme: index.theme,
    catalog: { version: index.version, products: index.products.length, originals: index.originalFiles.length }
  });
});

router.use('/products', require('./productRoutes'));
router.use('/auth', require('./authRoutes'));
router.use('/cart', require('./cartRoutes'));
router.use('/orders', require('./orderRoutes'));
router.use('/surf', require('./surfRoutes'));
router.use('/ai', require('./aiRoutes'));
router.use('/favorites', require('./favoriteRoutes'));

module.exports = router;
