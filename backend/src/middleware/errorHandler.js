/**
 * errorHandler.js — Gestion centralisée des erreurs + 404.
 */
'use strict';

const { ApiError } = require('../utils/errors');
const config = require('../config/env');

function notFound(req, res, next) {
  res.status(404).json({ error: 'Route introuvable', path: req.originalUrl });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err instanceof ApiError ? err.status : 500;
  const payload = {
    error: err.message || 'Erreur serveur',
    details: err.details || undefined
  };
  if (!config.isProd && status === 500) {
    payload.stack = err.stack;
  }
  if (status >= 500) {
    console.error('[ERROR]', err);
  }
  res.status(status).json(payload);
}

module.exports = { notFound, errorHandler };
