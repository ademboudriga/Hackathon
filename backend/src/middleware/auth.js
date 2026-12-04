/**
 * auth.js — Middleware d'authentification JWT.
 */
'use strict';

const jwt = require('jsonwebtoken');
const config = require('../config/env');
const { unauthorized } = require('../utils/errors');
const userModel = require('../models/userModel');

/** Génère un token JWT pour un utilisateur. */
function signToken(user) {
  return jwt.sign({ sub: user.id, email: user.email }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn
  });
}

/** Extrait le token du header Authorization: Bearer <token>. */
function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

/** Middleware obligatoire : bloque si non authentifié. */
function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) return next(unauthorized('Token manquant'));
  try {
    const payload = jwt.verify(token, config.jwt.secret);
    const user = userModel.findById(payload.sub);
    if (!user) return next(unauthorized('Utilisateur introuvable'));
    req.user = userModel.toPublic(user);
    req.userId = user.id;
    next();
  } catch (err) {
    next(unauthorized('Token invalide ou expiré'));
  }
}

/** Middleware optionnel : renseigne req.user si un token valide est présent. */
function optionalAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) return next();
  try {
    const payload = jwt.verify(token, config.jwt.secret);
    const user = userModel.findById(payload.sub);
    if (user) {
      req.user = userModel.toPublic(user);
      req.userId = user.id;
    }
  } catch (err) { /* ignore : mode anonyme */ }
  next();
}

module.exports = { signToken, requireAuth, optionalAuth };
