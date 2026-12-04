/**
 * surfRoutes.js — Routes SURFING EXPERIENCE (protégées).
 */
'use strict';

const express = require('express');
const ctrl = require('../controllers/surfController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// Route publique : conditions environnementales (aucune donnée personnelle).
router.get('/environment', ctrl.environment);
// Route publique : prévision horaire (aucune donnée personnelle).
router.get('/forecast', ctrl.forecast);

// Toutes les autres routes nécessitent une authentification.
router.use(requireAuth);

router.post('/sessions/start', ctrl.start);
router.put('/sessions/:id/pause', ctrl.pause);
router.put('/sessions/:id/resume', ctrl.resume);
router.put('/sessions/:id/finish', ctrl.finish);
router.put('/sessions/:id/details', ctrl.details);
router.get('/sessions', ctrl.list);
router.delete('/sessions/:id', ctrl.remove);
router.get('/statistics', ctrl.statistics);
router.get('/environment', ctrl.environment);

module.exports = router;
