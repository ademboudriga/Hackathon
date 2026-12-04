/**
 * recommendation.test.js — Tests du moteur de recommandation pur.
 * Exécution : node --test src/lib/recommendation.test.js
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  RECO_WEIGHTS,
  levelRank,
  currentPrice,
  sportScore,
  levelScore,
  budgetScore,
  needScore,
  conditionScore,
  historyScore,
  scoreProduct,
  recommend,
  budgetMilestones,
  parseTempRange
} from './recommendation.js';

/** Produit fictif minimal (structure identique au catalogue normalisé). */
function product(overrides = {}) {
  return {
    id: '900101',
    name: 'Planche de surf mousse débutant',
    brand: 'OLAIAN',
    category: 'Surf',
    subCategory: '',
    productType: 'surfing_equipment',
    level: 'débutant',
    sports: ['surf'],
    pricing: { price: 279.99, promoPrice: 219.99, isPromo: true },
    surfing: { recommendedWaterTemperature: '> 16°C' },
    technicalSpecs: {},
    benefits: [],
    ...overrides
  };
}

test('levelRank normalise les libellés FR/EN', () => {
  assert.equal(levelRank('débutant'), 0);
  assert.equal(levelRank('beginner'), 0);
  assert.equal(levelRank('intermédiaire'), 1);
  assert.equal(levelRank('expert'), 2);
  assert.equal(levelRank(''), null);
  assert.equal(levelRank('inconnu'), null);
});

test('currentPrice renvoie le prix promo quand applicable', () => {
  assert.equal(currentPrice(product()), 219.99);
  assert.equal(currentPrice(product({ pricing: { price: 100, promoPrice: null, isPromo: false } })), 100);
  assert.equal(currentPrice(product({ pricing: {} })), null);
});

test('sportScore vaut 1 pour un sport déclaré, 0 sinon, null si absent', () => {
  assert.equal(sportScore(product(), 'surf'), 1);
  assert.equal(sportScore(product(), 'running'), 0);
  assert.equal(sportScore(product(), ''), null);
});

test('levelScore décroît quand le produit s’éloigne du niveau', () => {
  assert.equal(levelScore(product({ level: 'débutant' }), 'débutant'), 1);
  assert.equal(levelScore(product({ level: 'débutant' }), 'intermédiaire'), 0.66);
  assert.equal(levelScore(product({ level: 'débutant' }), 'expert'), 0.4);
  assert.equal(levelScore(product({ level: 'expert' }), 'intermédiaire'), 0.35);
  assert.equal(levelScore(product({ level: 'expert' }), 'débutant'), 0);
  assert.equal(levelScore(product({ level: null }), 'débutant'), null);
});

test('budgetScore vaut 1 dans le budget, 0 au-dessus, null si indéfini', () => {
  assert.equal(budgetScore(product(), 300), 1);
  assert.equal(budgetScore(product(), 100), 0);
  assert.equal(budgetScore(product(), null), null);
});

test('needScore détecte les mots-clés et les synonymes', () => {
  const board = product({ name: 'Planche mousse débutant', description: 'Idéale pour apprendre' });
  assert.ok(needScore(board, 'débuter') > 0);
  assert.equal(needScore(board, ''), null);
  assert.equal(needScore(product({ name: 'Wax', description: '' }), 'zzzz'), 0);
});

test('parseTempRange comprend les plages et seuils', () => {
  assert.deepEqual(parseTempRange('12 à 16 °C'), [12, 16]);
  assert.deepEqual(parseTempRange('> 16°C'), [16, 99]);
  assert.deepEqual(parseTempRange('< 18 °C'), [-99, 18]);
  assert.equal(parseTempRange('toutes températures'), null);
});

test('conditionScore évalue la compatibilité combinaison/eau', () => {
  const combi = product({ name: 'Combinaison de surf homme 4/3 mm', level: 'intermédiaire', surfing: { recommendedWaterTemperature: '11 à 17 °C' } });
  assert.equal(conditionScore(combi, { water: 14 }), 1);
  assert.ok(conditionScore(combi, { water: 6 }) < 0.5);
  assert.equal(conditionScore(combi, {}), null);
});

test('historyScore favorise favoris puis matériel puis marque', () => {
  assert.equal(historyScore(product(), { favorites: ['900101'] }), 1);
  assert.equal(historyScore(product(), { gear: ['900101'] }), 0.85);
  assert.equal(historyScore(product(), { brands: ['OLAIAN'] }), 0.6);
  assert.equal(historyScore(product(), {}), null);
});

test('scoreProduct : contexte vide → aucun critère disponible → score 0', () => {
  const r = scoreProduct(product(), {});
  assert.equal(r.score, 0);
  assert.equal(r.criteria.length, 0);
  assert.equal(r.excluded, null);
});

test('scoreProduct : les poids des critères disponibles totalisent 1', () => {
  const r = scoreProduct(product(), { sport: 'surf', level: 'débutant', budget: 300 });
  const sum = r.criteria.reduce((s, c) => s + c.weight, 0);
  assert.ok(Math.abs(sum - 1) < 0.02, `somme des poids = ${sum}`);
  assert.ok(r.score >= 0 && r.score <= 100);
});

test('scoreProduct : un produit hors budget est exclu avec raison', () => {
  const r = scoreProduct(product(), { sport: 'surf', budget: 100 });
  assert.equal(r.excluded.code, 'out-of-budget');
  assert.equal(r.score, 0);
});

test('scoreProduct : un produit deux rangs au-dessus du niveau est exclu', () => {
  const expert = product({ id: '900102', name: 'Planche performance shortboard expert', level: 'expert', pricing: { price: 449.99 } });
  const r = scoreProduct(expert, { sport: 'surf', level: 'débutant', budget: 1000 });
  assert.equal(r.excluded.code, 'level-too-advanced');
});

test('scoreProduct : meilleur contexte → score supérieur', () => {
  const board = product({ level: 'débutant' });
  const weak = scoreProduct(board, { sport: 'surf', level: 'expert', budget: 1000 });
  const strong = scoreProduct(board, { sport: 'surf', level: 'débutant', budget: 1000 });
  assert.ok(strong.score > weak.score);
});

test('recommend filtre le sport, trie par score et retourne les exclus', () => {
  const board = product({ id: '900101', level: 'débutant', pricing: { price: 219.99 } });
  const combi = product({ id: '900201', name: 'Combinaison de surf homme 4/3 mm', level: 'intermédiaire', pricing: { price: 159.99 } });
  const run = { id: '900501', name: 'Chaussures running', category: 'Autres sports', sports: ['running'], level: 'débutant', pricing: { price: 69.99 } };
  const expensive = product({ id: '900102', name: 'Planche expert', level: 'expert', pricing: { price: 449.99 } });

  const out = recommend([board, combi, run, expensive], { sport: 'surf', level: 'débutant', budget: 500 });
  // Le produit running est ignoré (mauvais sport).
  assert.ok(!out.all.some((r) => r.productId === '900501'));
  // Le produit expert est exclu (niveau trop avancé).
  assert.ok(out.excluded.some((e) => e.code === 'level-too-advanced'));
  // Résultats triés par score décroissant.
  for (let i = 1; i < out.recommended.length; i += 1) {
    assert.ok(out.recommended[i - 1].score >= out.recommended[i].score);
  }
  assert.ok(out.recommended.length >= 1);
});

test('budgetMilestones indique le gain et le meilleur produit par palier', () => {
  const products = [
    product({ id: 'a', pricing: { price: 50 } }),
    product({ id: 'b', pricing: { price: 150 } }),
    product({ id: 'c', pricing: { price: 450 } })
  ];
  const tiers = budgetMilestones(products, { sport: 'surf' }, [100, 200, 500]);
  assert.equal(tiers[0].count, 1);
  assert.equal(tiers[0].best.price, 50);
  assert.equal(tiers[1].count, 2);
  assert.equal(tiers[1].gain, 1);
  assert.equal(tiers[2].count, 3);
  assert.equal(tiers[2].best.price, 450);
  assert.equal(RECO_WEIGHTS.sport > 0, true);
});
