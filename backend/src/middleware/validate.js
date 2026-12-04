/**
 * validate.js — Validation minimale des entrées (sans dépendance externe).
 */
'use strict';

const { badRequest } = require('../utils/errors');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Valide et normalise un enregistrement. */
function validateRegister(req, res, next) {
  const { name, email, password, sportLevel, preferredSport } = req.body || {};
  const errors = [];
  if (!name || typeof name !== 'string' || name.trim().length < 2) errors.push('Le nom doit contenir au moins 2 caractères.');
  if (!email || !EMAIL_RE.test(String(email))) errors.push('Adresse email invalide.');
  if (!password || String(password).length < 6) errors.push('Le mot de passe doit contenir au moins 6 caractères.');
  if (errors.length) return next(badRequest('Données invalides', errors));
  req.body = {
    name: name.trim(),
    email: String(email).toLowerCase().trim(),
    password: String(password),
    sportLevel: sportLevel ? String(sportLevel) : 'débutant',
    preferredSport: preferredSport ? String(preferredSport) : 'surf'
  };
  next();
}

/** Valide une connexion. */
function validateLogin(req, res, next) {
  const { email, password } = req.body || {};
  if (!email || !password) return next(badRequest('Email et mot de passe requis'));
  req.body = { email: String(email).toLowerCase().trim(), password: String(password) };
  next();
}

/** Valide l'ajout au panier. */
function validateCartItem(req, res, next) {
  const { productId, quantity, size, color } = req.body || {};
  const qty = Number(quantity);
  const errors = [];
  if (!productId) errors.push('productId requis.');
  if (!Number.isInteger(qty) || qty < 1 || qty > 99) errors.push('quantité invalide (1 à 99).');
  if (errors.length) return next(badRequest('Données invalides', errors));
  req.body = { productId: String(productId), quantity: qty, size: size ?? null, color: color ?? null };
  next();
}

module.exports = { validateRegister, validateLogin, validateCartItem, EMAIL_RE };
