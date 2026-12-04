/**
 * surfScore.test.js — Tests unitaires du calcul de score de surf.
 * Lancement : npm test  (depuis frontend/)
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSurfScore,
  findBestWindow,
  normalizeLevel,
  waveScore,
  periodScore,
  windScore,
  offshoreScore,
  waterScore,
  uvScore,
  scoreLabel,
  FACTOR_WEIGHTS
} from './surfScore.js';

test('normalizeLevel — normalise les libellés FR/EN', () => {
  assert.equal(normalizeLevel('débutant'), 'beginner');
  assert.equal(normalizeLevel('Beginner'), 'beginner');
  assert.equal(normalizeLevel('intermédiaire'), 'intermediate');
  assert.equal(normalizeLevel('expert'), 'expert');
  assert.equal(normalizeLevel(''), 'intermediate'); // valeur par défaut
});

test('waveScore — 1 dans la bande, décroît hors bande', () => {
  assert.equal(waveScore(1, 'beginner'), 1); // dans [0.3, 1.2]
  assert.ok(Math.abs(waveScore(0.15, 'beginner') - 0.5) < 1e-9); // 0.15/0.3
  assert.ok(waveScore(1.5, 'beginner') < 1);
  assert.ok(waveScore(2.0, 'beginner') <= 1);
  assert.equal(waveScore(null, 'beginner'), null);
});

test('periodScore — clampé entre 0 et 1', () => {
  assert.equal(periodScore(4), 0);
  assert.equal(periodScore(10), 1);
  assert.equal(periodScore(20), 1);
  assert.equal(periodScore(null), null);
});

test('windScore — 1 sous 12 km/h puis décroît', () => {
  assert.equal(windScore(5), 1);
  assert.equal(windScore(12), 1);
  assert.ok(windScore(30) < 1 && windScore(30) > 0);
  assert.equal(windScore(45), 0);
});

test('offshoreScore — vent offshore (venant de la terre) favorisé', () => {
  // Spot orienté 270° (ouest) → offshore = ~90° (est).
  assert.equal(offshoreScore(90, 270), 1);
  assert.ok(offshoreScore(270, 270) < 0.2); // plein onshore
  assert.equal(offshoreScore(null, 270), null);
});

test('waterScore et uvScore — pénalisent les conditions extrêmes', () => {
  assert.equal(waterScore(20), 1);
  assert.ok(waterScore(10) < 1);
  assert.equal(uvScore(4), 1);
  assert.ok(uvScore(11) < 1);
});

test('scoreLabel — bandes de libellés', () => {
  assert.equal(scoreLabel(90), 'Excellent');
  assert.equal(scoreLabel(65), 'Bon');
  assert.equal(scoreLabel(45), 'Moyen');
  assert.equal(scoreLabel(25), 'Faible');
  assert.equal(scoreLabel(5), 'Déconseillé');
});

test('computeSurfScore — conditions complètes', () => {
  const env = {
    weather: { windSpeed: 10, windDirection: 90, uvIndex: 5 },
    marine: { waveHeight: 1, wavePeriod: 9, waterTemperature: 18 }
  };
  const r = computeSurfScore(env, { level: 'beginner', spotOrientationDeg: 270 });
  assert.ok(r.score >= 0 && r.score <= 100);
  assert.equal(r.factors.length, 6);
  assert.equal(r.level, 'beginner');
  // La somme des poids normalisés doit être ≈ 1.
  const sum = r.factors.reduce((s, f) => s + f.weight, 0);
  assert.ok(Math.abs(sum - 1) < 0.05);
  assert.equal(typeof r.summary, 'string');
  assert.equal(r.label, scoreLabel(r.score));
});

test('computeSurfScore — redistribution des poids pour données manquantes', () => {
  const partial = { marine: { waveHeight: 1, wavePeriod: 9 } };
  const r = computeSurfScore(partial, { level: 'beginner' });
  assert.equal(r.factors.length, 2);
  const wave = r.factors.find((f) => f.key === 'waves');
  // Le poids de la vague doit dépasser son poids de base (0.30) car les autres manquent.
  assert.ok(wave.weight > FACTOR_WEIGHTS.waves);
  const sum = r.factors.reduce((s, f) => s + f.weight, 0);
  assert.ok(Math.abs(sum - 1) < 0.05);
});

test('computeSurfScore — aucune donnée → score 0 et aucune invention', () => {
  const r = computeSurfScore({}, { level: 'beginner' });
  assert.equal(r.score, 0);
  assert.equal(r.factors.length, 0);
  assert.match(r.summary, /insuffisantes/i);
});

test('findBestWindow — sélectionne la meilleure fenêtre contiguë', () => {
  const hours = [
    { time: '2026-12-04T08:00', score: 20 },
    { time: '2026-12-04T09:00', score: 30 },
    { time: '2026-12-04T10:00', score: 85 },
    { time: '2026-12-04T11:00', score: 90 },
    { time: '2026-12-04T12:00', score: 40 }
  ];
  const w = findBestWindow(hours, { minLen: 2 });
  assert.ok(w);
  assert.equal(w.startIndex, 2);
  assert.equal(w.endIndex, 3);
  assert.ok(w.avgScore >= 85);
  assert.equal(w.startTime, '2026-12-04T10:00');
  assert.equal(w.endTime, '2026-12-04T11:00');
});

test('findBestWindow — null si série trop courte', () => {
  assert.equal(findBestWindow([{ time: 'x', score: 50 }], { minLen: 2 }), null);
});
