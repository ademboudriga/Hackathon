/**
 * rateLimiters.js — Limitation de débit (globale + endpoints IA).
 */
'use strict';

const rateLimit = require('express-rate-limit');

// Limiteur global raisonnable.
const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de requêtes, veuillez réessayer dans une minute.' }
});

// Limiteur renforcé pour les endpoints IA (coûteux).
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Limite d\'utilisation de l\'IA atteinte, veuillez patienter.' }
});

// Limiteur pour l'authentification (anti-bruteforce).
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Trop de tentatives, veuillez réessayer plus tard.' }
});

module.exports = { globalLimiter, aiLimiter, authLimiter };
