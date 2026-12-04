/**
 * Tests unitaires — sessionInsights.js (node --test).
 * Vérifie les formules d'insights, badges, objectifs et passage de niveau.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeInsights,
  computeBadges,
  computeWeeklyGoal,
  suggestLevelUp,
  sessionMetrics,
  helpedSuggestions,
  normalizeLevelKey,
  MIN_SESSIONS_FOR_INSIGHTS
} from './sessionInsights.js';

/** Crée une session de test (terminée) avec conditions. */
function session(overrides = {}) {
  const {
    id = 1,
    rating = 5,
    waveHeight = 1.0,
    waterTemperature = 18,
    windSpeed = 10,
    hour = 19,
    duration = 3600,
    waveCount = 5,
    feeling = 'bien',
    spot = 'Biarritz',
    gear = [],
    status = 'finished'
  } = overrides;
  const date = new Date();
  date.setHours(hour, 0, 0, 0);
  return {
    id,
    status,
    duration,
    rating,
    feeling,
    wave_count: waveCount,
    spot,
    gear,
    start_time: date.toISOString().slice(0, 19).replace('T', ' '),
    environment: {
      weather: { airTemperature: 20, windSpeed, windDirection: 270, uvIndex: 7 },
      marine: { waveHeight, wavePeriod: 9, waterTemperature }
    }
  };
}

test('normalizeLevelKey — variantes FR/EN', () => {
  assert.equal(normalizeLevelKey('débutant'), 'débutant');
  assert.equal(normalizeLevelKey('Beginner'), 'débutant');
  assert.equal(normalizeLevelKey('intermédiaire'), 'intermédiaire');
  assert.equal(normalizeLevelKey('avancé'), 'expert');
  assert.equal(normalizeLevelKey('inconnu'), null);
});

test('sessionMetrics — extrait les valeurs, null si manquantes', () => {
  const m = sessionMetrics(session({ rating: 4, waveHeight: 1.2 }));
  assert.equal(m.rating, 4);
  assert.equal(m.waveHeight, 1.2);
  assert.equal(m.spot, 'Biarritz');
  const empty = sessionMetrics({ id: 9, status: 'finished', duration: 100 });
  assert.equal(empty.waveHeight, null);
  assert.equal(empty.rating, null);
});

test('computeInsights — non prêt en dessous du minimum', () => {
  const sessions = [session({ id: 1 }), session({ id: 2 })];
  const res = computeInsights(sessions);
  assert.equal(res.ready, false);
  assert.equal(res.remaining, MIN_SESSIONS_FOR_INSIGHTS - 2);
  assert.equal(res.insights.length, 0);
});

test('computeInsights — fenêtre de vagues sur échantillon homogène', () => {
  const sessions = [
    session({ id: 1, rating: 5, waveHeight: 0.8 }),
    session({ id: 2, rating: 4, waveHeight: 1.0 }),
    session({ id: 3, rating: 5, waveHeight: 1.2 }),
    session({ id: 4, rating: 3, waveHeight: 2.5 }),
    session({ id: 5, rating: 2, waveHeight: 2.8 })
  ];
  const res = computeInsights(sessions);
  assert.equal(res.ready, true);
  const wave = res.insights.find((i) => i.id === 'wave-band');
  assert.ok(wave, 'insight fenêtre de vagues attendu');
  assert.match(wave.detail, /0\.8/);
  assert.match(wave.detail, /1\.2/);
});

test('computeInsights — pas d\'insight vagues si échantillon dispersé', () => {
  const sessions = [
    session({ id: 1, rating: 5, waveHeight: 0.5 }),
    session({ id: 2, rating: 4, waveHeight: 1.5 }),
    session({ id: 3, rating: 5, waveHeight: 3.2 }),
    session({ id: 4, rating: 4, waveHeight: 2.8 }),
    session({ id: 5, rating: 4, waveHeight: 2.0 })
  ];
  const res = computeInsights(sessions);
  assert.equal(res.insights.some((i) => i.id === 'wave-band'), false);
});

test('computeInsights — aucune note = aucun insight de tendance', () => {
  const sessions = Array.from({ length: 6 }, (_, i) =>
    session({ id: i + 1, rating: null })
  );
  const res = computeInsights(sessions);
  assert.equal(res.ready, true);
  assert.equal(res.insights.length, 0);
});

test('computeBadges — déblocages uniquement sur données réelles', () => {
  const sessions = [
    session({ id: 1, hour: 6, windSpeed: 30, waveCount: 20, duration: 8000 }),
    session({ id: 2, spot: 'Hossegor', waveCount: 40, duration: 3600, rating: 5 })
  ];
  const badges = computeBadges(sessions);
  const byId = Object.fromEntries(badges.map((b) => [b.id, b]));
  assert.equal(byId.first.unlocked, true);
  assert.equal(byId['early-bird'].unlocked, true);
  assert.equal(byId['storm-rider'].unlocked, true);
  assert.equal(byId.marathon.unlocked, true);
  assert.equal(byId.explorer.unlocked, true);
  assert.equal(byId['wave-collector'].unlocked, true); // 60 vagues ≥ 50
  assert.equal(byId.regular.unlocked, false); // 2 sessions < 10
  assert.equal(byId.regular.progress, 2);
});

test('computeWeeklyGoal — compte les sessions depuis lundi', () => {
  const sessions = [session({ id: 1 }), session({ id: 2 })];
  const goal = computeWeeklyGoal(sessions, 10);
  assert.equal(goal.target, 10);
  assert.equal(goal.count, 2);
  assert.equal(goal.done, false);
  assert.ok(goal.progress > 0 && goal.progress < 1);
});

test('suggestLevelUp — progression puis éligibilité', () => {
  const few = [session({ id: 1, rating: 5 })];
  const s1 = suggestLevelUp(few, 'débutant');
  assert.equal(s1.to, 'intermédiaire');
  assert.equal(s1.eligible, false);
  assert.equal(s1.remaining, 14);

  const many = Array.from({ length: 15 }, (_, i) => session({ id: i + 1, rating: 4 }));
  const s2 = suggestLevelUp(many, 'débutant');
  assert.equal(s2.eligible, true);
  assert.equal(s2.remaining, 0);

  // Expert = niveau max → aucune proposition.
  assert.equal(suggestLevelUp(many, 'expert'), null);
});

test('helpedSuggestions — exclut le matériel déjà journalisé', () => {
  const s = session({ waterTemperature: 13, gear: ['900201', '900301'] });
  const suggestions = helpedSuggestions(s, { level: 'intermediate' });
  const ids = suggestions.map((x) => x.productId);
  assert.ok(!ids.includes('900201'), 'combinaison déjà journalisée');
  assert.ok(!ids.includes('900301'), 'leash déjà journalisé');
  assert.ok(ids.includes('900303'), 'wax toujours suggéré');

  // Session sans conditions → aucune suggestion (pas d'invention).
  assert.deepEqual(helpedSuggestions({ id: 1 }, { level: 'beginner' }), []);
});
