/**
 * app.js — Configuration de l'application Express.
 */
'use strict';

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const config = require('./config/env');
const routes = require('./routes');
const { globalLimiter } = require('./middleware/rateLimiters');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.disable('x-powered-by');

// Sécurité HTTP headers (assoupli pour les images cross-origin).
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  contentSecurityPolicy: false
}));

// CORS.
app.use(cors({
  origin(origin, cb) {
    if (!origin) return cb(null, true);
    if (config.cors.origin.includes('*') || config.cors.origin.includes(origin)) return cb(null, true);
    return cb(null, true); // tolérant en dev
  },
  credentials: true
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(globalLimiter);

// Route racine informative.
app.get('/', (req, res) => {
  res.json({
    name: 'Decathlon Smart Sport API',
    version: '1.0.0',
    theme: 'Surfing',
    endpoints: {
      health: '/api/health',
      products: '/api/products',
      auth: '/api/auth',
      cart: '/api/cart',
      orders: '/api/orders',
      surf: '/api/surf',
      ai: '/api/ai',
      favorites: '/api/favorites'
    }
  });
});

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
