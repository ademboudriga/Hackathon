/**
 * gearRules.test.js — Tests unitaires des règles déclaratives de matériel.
 * Lancement : npm test  (depuis frontend/)
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GEAR_RULES,
  matchesCondition,
  formatReason,
  evaluateGearRules,
  conditionsFromEnvironment
} from './gearRules.js';

test('matchesCondition — comparaisons numériques et appartenance', () => {
  assert.equal(matchesCondition({ water: { lt: 16 } }, { water: 13 }), true);
  assert.equal(matchesCondition({ water: { lt: 16 } }, { water: 18 }), false);
  assert.equal(matchesCondition({ uv: { gte: 6 } }, { uv: 6 }), true);
  assert.equal(matchesCondition({ level: { in: ['beginner'] } }, { level: 'beginner' }), true);
  assert.equal(matchesCondition({ level: { in: ['beginner'] } }, { level: 'expert' }), false);
  // Clés multiples = ET logique.
  assert.equal(matchesCondition({ water: { lt: 16 }, uv: { gte: 6 } }, { water: 13, uv: 7 }), true);
  assert.equal(matchesCondition({ water: { lt: 16 }, uv: { gte: 6 } }, { water: 13, uv: 3 }), false);
  // Donnée manquante → jamais satisfait (pas d'invention).
  assert.equal(matchesCondition({ water: { lt: 16 } }, { water: null }), false);
  // when vide = toujours vrai.
  assert.equal(matchesCondition({}, {}), true);
});

test('formatReason — remplit les gabarits {clé}', () => {
  assert.equal(formatReason('Eau à {water} °C.', { water: 13 }), 'Eau à 13 °C.');
  assert.equal(formatReason('UV {uv}', { uv: null }), 'UV —');
});

test('evaluateGearRules — ligne de base toujours présente', () => {
  const items = evaluateGearRules({}, { level: 'beginner' });
  const ids = items.map((i) => i.id);
  assert.ok(ids.includes('leash'));
  assert.ok(ids.includes('wax'));
});

test('evaluateGearRules — combinaison déclenchée par eau < 16 °C', () => {
  const items = evaluateGearRules({ water: 13 }, { level: 'intermediate' });
  const wetsuit = items.find((i) => i.id === 'wetsuit-4-3');
  assert.ok(wetsuit, 'la règle combinaison doit se déclencher');
  assert.equal(wetsuit.productId, '900201');
  assert.match(wetsuit.reason, /13/);

  // Eau chaude : pas de combinaison déclenchée.
  const warm = evaluateGearRules({ water: 20 }, { level: 'intermediate' });
  assert.equal(warm.find((i) => i.id === 'wetsuit-4-3'), undefined);
});

test('evaluateGearRules — protection solaire si UV ≥ 6', () => {
  const items = evaluateGearRules({ uv: 8 }, { level: 'beginner' });
  const ids = items.map((i) => i.id);
  assert.ok(ids.includes('sunscreen'));
  assert.ok(ids.includes('sunglasses'));
});

test('evaluateGearRules — planche débutant et montre par niveau', () => {
  const beginner = evaluateGearRules({}, { level: 'beginner' }).map((i) => i.id);
  assert.ok(beginner.includes('board-beginner'));
  assert.ok(!beginner.includes('watch'));

  const expert = evaluateGearRules({}, { level: 'expert' }).map((i) => i.id);
  assert.ok(expert.includes('watch'));
  assert.ok(!expert.includes('board-beginner'));
});

test('evaluateGearRules — déduplication par produit (poncho)', () => {
  // Froid ET vent fort matchent la même ligne « poncho ».
  const items = evaluateGearRules({ airTemp: 10, windSpeed: 30 }, { level: 'intermediate' });
  const ponchos = items.filter((i) => i.productId === '900304');
  assert.equal(ponchos.length, 1);
});

test('evaluateGearRules — aucune donnée météo → pas de fausse recommandation', () => {
  const items = evaluateGearRules({ water: null, uv: null, waveHeight: null, airTemp: null }, { level: 'beginner' });
  const ids = items.map((i) => i.id);
  assert.ok(!ids.includes('wetsuit-4-3'));
  assert.ok(!ids.includes('sunscreen'));
  assert.ok(!ids.includes('helmet'));
});

test('conditionsFromEnvironment — extrait le contexte numérique', () => {
  const ctx = conditionsFromEnvironment({
    weather: { uvIndex: 7, windSpeed: 20, airTemperature: 17 },
    marine: { waterTemperature: 14, waveHeight: 1.2, wavePeriod: 9 }
  });
  assert.deepEqual(ctx, { water: 14, uv: 7, windSpeed: 20, waveHeight: 1.2, wavePeriod: 9, airTemp: 17 });
  // Environnement vide → toutes les valeurs à null.
  assert.deepEqual(conditionsFromEnvironment(null), { water: null, uv: null, windSpeed: null, waveHeight: null, wavePeriod: null, airTemp: null });
});

test('GEAR_RULES — chaque règle cible un produit du catalogue', () => {
  const knownIds = new Set([
    '900101', '900201', '900202', '900203', '900301', '900302', '900303', '900304', '900305',
    '900401', '900402', '900403', '900404', '900501', '900502', '900503', '900504', '900505',
    '300219', '342976'
  ]);
  for (const rule of GEAR_RULES) {
    assert.ok(knownIds.has(rule.productId), `produit inconnu pour la règle ${rule.id}`);
  }
});
