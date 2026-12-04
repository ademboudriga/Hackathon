/**
 * errors.js — Erreurs applicatives standardisées.
 */
'use strict';

class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details || null;
  }
}

const badRequest = (msg, details) => new ApiError(400, msg || 'Requête invalide', details);
const unauthorized = (msg) => new ApiError(401, msg || 'Non authentifié');
const forbidden = (msg) => new ApiError(403, msg || 'Accès refusé');
const notFound = (msg) => new ApiError(404, msg || 'Ressource introuvable');
const conflict = (msg) => new ApiError(409, msg || 'Conflit');

module.exports = { ApiError, badRequest, unauthorized, forbidden, notFound, conflict };
