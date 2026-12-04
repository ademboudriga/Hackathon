/**
 * authController.js — Inscription, connexion, profil.
 */
'use strict';

const bcrypt = require('bcryptjs');
const userModel = require('../models/userModel');
const { signToken } = require('../middleware/auth');
const { conflict, unauthorized } = require('../utils/errors');
const asyncHandler = require('../utils/asyncHandler');

/** POST /api/auth/register */
const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, sportLevel, preferredSport } = req.body;
  if (userModel.findByEmail(email)) return next(conflict('Un compte existe déjà avec cet email.'));
  const hash = await bcrypt.hash(password, 10);
  const user = userModel.create({ name, email, password: hash, sportLevel, preferredSport });
  const token = signToken(user);
  res.status(201).json({ token, user: userModel.toPublic(user) });
});

/** POST /api/auth/login */
const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;
  const user = userModel.findByEmail(email);
  if (!user) return next(unauthorized('Email ou mot de passe incorrect.'));
  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return next(unauthorized('Email ou mot de passe incorrect.'));
  const token = signToken(user);
  res.json({ token, user: userModel.toPublic(user) });
});

/** GET /api/auth/me */
const me = asyncHandler((req, res) => {
  res.json({ user: req.user });
});

/** PUT /api/auth/me — met à jour le profil (nom, niveau, sport préféré). */
const updateMe = asyncHandler((req, res) => {
  const { name, sportLevel, preferredSport } = req.body || {};
  const updated = userModel.updateProfile(req.userId, { name, sportLevel, preferredSport });
  res.json({ user: userModel.toPublic(updated) });
});

module.exports = { register, login, me, updateMe };
