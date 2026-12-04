/**
 * surfController.js — SURFING EXPERIENCE : sessions + environnement + stats.
 */
'use strict';

const surfModel = require('../models/surfModel');
const env3 = require('../services/surfEnvironmentService');
const config = require('../config/env');
const { notFound, badRequest } = require('../utils/errors');
const asyncHandler = require('../utils/asyncHandler');

/** Parse les champs JSON d'une ligne de session (environment_data, gear). */
function parseEnv(row) {
  if (!row) return row;
  let env = null;
  if (row.environment_data) {
    try { env = JSON.parse(row.environment_data); } catch (e) { env = null; }
  }
  let gear = null;
  if (row.gear) {
    try { gear = JSON.parse(row.gear); } catch (e) { gear = null; }
  }
  return { ...row, environment: env, gear: gear || [] };
}

/** Valide et normalise les détails de session fournis par le client. */
function normalizeDetails(body) {
  const b = body || {};
  const details = {};
  if (b.rating !== undefined) {
    const rating = b.rating === null ? null : Number(b.rating);
    if (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5)) {
      return { error: 'La note doit être un entier de 1 à 5.' };
    }
    details.rating = rating;
  }
  if (b.feeling !== undefined) {
    const allowed = ['excellent', 'bien', 'moyen', 'difficile'];
    if (b.feeling !== null && !allowed.includes(b.feeling)) {
      return { error: 'Ressenti invalide.' };
    }
    details.feeling = b.feeling;
  }
  if (b.waveCount !== undefined) {
    const waveCount = b.waveCount === null ? null : Number(b.waveCount);
    if (waveCount !== null && (!Number.isInteger(waveCount) || waveCount < 0 || waveCount > 999)) {
      return { error: 'Le nombre de vagues doit être un entier de 0 à 999.' };
    }
    details.waveCount = waveCount;
  }
  if (b.notes !== undefined) {
    details.notes = b.notes === null ? null : String(b.notes).slice(0, 2000);
  }
  if (b.gear !== undefined) {
    details.gear = Array.isArray(b.gear) ? b.gear.slice(0, 50).map(String) : [];
  }
  return { details };
}

/** POST /api/surf/sessions/start */
const start = asyncHandler(async (req, res, next) => {
  const active = surfModel.findActive(req.userId);
  if (active && active.status === 'active') return next(badRequest('Une session est déjà en cours.'));
  const { latitude, longitude, spot } = req.body || {};
  const environment = await env3.getEnvironment(latitude, longitude, spot);
  const session = surfModel.start(req.userId, environment, spot || environment.spot);
  res.status(201).json({ session: parseEnv(session) });
});

/** PUT /api/surf/sessions/:id/pause */
const pause = asyncHandler((req, res, next) => {
  const s = surfModel.findById(req.userId, req.params.id);
  if (!s) return next(notFound('Session introuvable'));
  if (s.status !== 'active') return next(badRequest('Seule une session active peut être mise en pause.'));
  res.json({ session: parseEnv(surfModel.setStatus(req.userId, s.id, 'paused')) });
});

/** PUT /api/surf/sessions/:id/resume */
const resume = asyncHandler((req, res, next) => {
  const s = surfModel.findById(req.userId, req.params.id);
  if (!s) return next(notFound('Session introuvable'));
  if (s.status !== 'paused') return next(badRequest('Seule une session en pause peut être reprise.'));
  res.json({ session: parseEnv(surfModel.setStatus(req.userId, s.id, 'active')) });
});

/** PUT /api/surf/sessions/:id/finish */
const finish = asyncHandler((req, res, next) => {
  const s = surfModel.findById(req.userId, req.params.id);
  if (!s) return next(notFound('Session introuvable'));
  if (s.status === 'finished') return next(badRequest('Cette session est déjà terminée.'));

  const { details, error } = normalizeDetails(req.body);
  if (error) return next(badRequest(error));

  // Durée calculée côté serveur si non fournie.
  let duration = Number(req.body && req.body.duration);
  if (!Number.isFinite(duration) || duration <= 0) {
    const startedAt = new Date((s.start_time || '').replace(' ', 'T') + 'Z').getTime();
    duration = Number.isFinite(startedAt) ? Math.max(0, Math.round((Date.now() - startedAt) / 1000)) : 0;
  }
  let session = surfModel.finish(req.userId, s.id, duration, null);
  if (Object.keys(details).length) session = surfModel.updateDetails(req.userId, s.id, details);
  res.json({ session: parseEnv(session) });
});

/** PUT /api/surf/sessions/:id/details — sauvegarde des détails (fin de session). */
const details = asyncHandler((req, res, next) => {
  const s = surfModel.findById(req.userId, req.params.id);
  if (!s) return next(notFound('Session introuvable'));
  const { details: normalized, error } = normalizeDetails(req.body);
  if (error) return next(badRequest(error));
  res.json({ session: parseEnv(surfModel.updateDetails(req.userId, s.id, normalized)) });
});

/** GET /api/surf/sessions */
const list = asyncHandler((req, res) => {
  const sessions = surfModel.listByUser(req.userId).map(parseEnv);
  res.json({ count: sessions.length, sessions });
});

/** DELETE /api/surf/sessions/:id */
const remove = asyncHandler((req, res, next) => {
  const changes = surfModel.remove(req.userId, req.params.id);
  if (!changes) return next(notFound('Session introuvable'));
  res.json({ success: true });
});

/** GET /api/surf/statistics */
const statistics = asyncHandler((req, res) => {
  res.json(surfModel.statistics(req.userId));
});

/** GET /api/surf/environment?lat=&lon=&spot= */
const environment = asyncHandler(async (req, res) => {
  const lat = req.query.lat != null ? parseFloat(req.query.lat) : config.surf.lat;
  const lon = req.query.lon != null ? parseFloat(req.query.lon) : config.surf.lon;
  const env = await env3.getEnvironment(lat, lon, req.query.spot);
  res.json(env);
});

/** GET /api/surf/forecast?lat=&lon=&spot= — prévision horaire (~24 h). */
const forecast = asyncHandler(async (req, res) => {
  const lat = req.query.lat != null ? parseFloat(req.query.lat) : config.surf.lat;
  const lon = req.query.lon != null ? parseFloat(req.query.lon) : config.surf.lon;
  const data = await env3.getHourlyForecast(lat, lon, req.query.spot);
  res.json(data);
});

module.exports = { start, pause, resume, finish, details, list, remove, statistics, environment, forecast };
