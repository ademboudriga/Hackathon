/**
 * aiController.js — Endpoints du module IA SMART SPORT.
 * Tous disposent d'un mode fallback si aucune clé API n'est configurée.
 */
'use strict';

const ai = require('../services/aiService');
const catalog = require('../services/catalogService');
const env3 = require('../services/surfEnvironmentService');
const { notFound, badRequest } = require('../utils/errors');
const asyncHandler = require('../utils/asyncHandler');

/** GET /api/ai/status — indique si l'IA (LLM) est disponible. */
const status = asyncHandler((req, res) => {
  res.json({
    llmEnabled: ai.isEnabled(),
    mode: ai.isEnabled() ? 'llm' : 'fallback',
    message: ai.isEnabled()
      ? 'Une API LLM est configurée.'
      : 'Aucune clé API configurée : le mode démo à base de règles est actif.'
  });
});

/** POST /api/ai/product-description { productId, level } */
const productDescription = asyncHandler(async (req, res, next) => {
  const { productId, level } = req.body || {};
  if (!productId) return next(badRequest('productId requis.'));
  const product = catalog.getProductById(productId);
  if (!product) return next(notFound('Produit introuvable'));
  const result = await ai.productDescription(product, level);
  res.json({ llmEnabled: ai.isEnabled(), ...result });
});

/** POST /api/ai/recommendations { sport, level, budget, needs } */
const recommendations = asyncHandler(async (req, res, next) => {
  const input = req.body || {};
  const rawBudget = input.budget;
  if (rawBudget != null && rawBudget !== ''
      && (!Number.isFinite(Number(rawBudget)) || Number(rawBudget) < 0)) {
    return next(badRequest('Le budget doit être un nombre positif.'));
  }
  const criteria = {
    ...input,
    sport: input.sport || req.user?.preferredSport,
    level: input.level || req.user?.sportLevel
  };
  const result = await ai.recommendations(criteria);
  res.json({ llmEnabled: ai.isEnabled(), profileApplied: Boolean(req.user), ...result });
});

/** POST /api/ai/surf-assistant { message, history, environment, profile } */
const surfAssistant = asyncHandler(async (req, res, next) => {
  const { message, history, profile } = req.body || {};
  if (!message || typeof message !== 'string') return next(badRequest('Le champ "message" est requis.'));
  let environment = req.body.environment || null;
  if (!environment && ai.isSurfOrProductQuestion(message)) {
    try { environment = await env3.getEnvironment(); } catch (e) { environment = null; }
  }
  const result = await ai.surfAssistant({ message, history, environment, profile });
  res.json({ llmEnabled: ai.isEnabled(), ...result });
});

/** POST /api/ai/reviews-summary { productId, level } */
const reviewsSummary = asyncHandler((req, res, next) => {
  const { productId, level } = req.body || {};
  if (!productId) return next(badRequest('productId requis.'));
  const product = catalog.getProductById(productId);
  if (!product) return next(notFound('Produit introuvable'));
  res.json(ai.summarizeReviews(product, level));
});

/** POST /api/ai/product-question { productId, question, level } */
const productQuestion = asyncHandler(async (req, res, next) => {
  const { productId, question, level } = req.body || {};
  if (!productId) return next(badRequest('productId requis.'));
  if (!question || typeof question !== 'string' || !question.trim()) {
    return next(badRequest('Le champ "question" est requis.'));
  }
  const product = catalog.getProductById(productId);
  if (!product) return next(notFound('Produit introuvable'));
  const result = await ai.productQuestion(product, question, level);
  res.json({ llmEnabled: ai.isEnabled(), ...result });
});

module.exports = { status, productDescription, recommendations, surfAssistant, reviewsSummary, productQuestion };
