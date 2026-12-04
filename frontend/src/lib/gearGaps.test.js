/**
 * gearGaps.test.js — Tests unitaires des règles « Compléter mon équipement ».
 * Lancement : npm test (voir scripts de package.json).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gearProfile, findGearGaps, GEAR_GAP_RULES } from './gearGaps.js';

const PRODUCTS = {
  '900301': { id: '900301', name: 'Leash Surf 7 mm' },
  '900302': { id: '900302', name: 'Ailerons de surf' },
  '900303': { id: '900303', name: 'Wax d\u2019adhérence' },
  '900304': { id: '900304', name: 'Poncho microfibre' },
  '900305': { id: '900305', name: 'Sac de transport planche' },
  '900403': { id: '900403', name: 'Crème solaire SPF 50+' }
};

const product = (name, id = 'x') => ({ id, name });

test('gearProfile détecte les catégories à partir des noms', () => {
  const profile = gearProfile([
    product('Planche de surf mousse', '900101'),
    product('Combinaison surf 4/3 homme', '900201'),
    product('Crème solaire SPF 50+', '900403')
  ]);
  assert.equal(profile.hasBoard, true);
  assert.equal(profile.hasWetsuit, true);
  assert.equal(profile.hasSun, true);
  assert.equal(profile.hasLeash, false);
  assert.equal(profile.isSurfer, true);
});

test('équipement vide : aucune suggestion et profil neutre', () => {
  const profile = gearProfile([]);
  assert.equal(profile.isSurfer, false);
  assert.deepEqual(findGearGaps([], PRODUCTS), []);
});

test('une planche seule déclenche leash, wax, sac, ailerons et protection solaire', () => {
  const gaps = findGearGaps([product('Planche de surf mousse', '900101')], PRODUCTS);
  const ids = gaps.map((g) => g.id).sort();
  assert.deepEqual(ids, ['board-no-bag', 'board-no-fins', 'board-no-leash', 'board-no-wax', 'surfer-no-sun']);
  // Chaque suggestion est résolue vers un produit réel.
  for (const gap of gaps) assert.ok(gap.product && gap.product.id);
});

test('équipement complet : aucune suggestion', () => {
  const owned = [
    product('Planche de surf', '900101'),
    product('Leash Surf 7 mm', '900301'),
    product('Wax d\u2019adhérence', '900303'),
    product('Sac de transport planche', '900305'),
    product('Ailerons de surf', '900302'),
    product('Crème solaire SPF 50+', '900403')
  ];
  assert.deepEqual(findGearGaps(owned, PRODUCTS), []);
});

test('une combinaison sans planche suggère poncho et protection solaire', () => {
  const gaps = findGearGaps([product('Combinaison surf 4/3', '900201')], PRODUCTS);
  const ids = gaps.map((g) => g.id).sort();
  assert.deepEqual(ids, ['surfer-no-sun', 'wetsuit-no-poncho']);
});

test('une suggestion dont le produit est absent du catalogue est ignorée', () => {
  const index = { ...PRODUCTS };
  delete index['900303']; // wax introuvable
  const gaps = findGearGaps([product('Planche de surf', '900101')], index);
  assert.equal(gaps.some((g) => g.id === 'board-no-wax'), false);
});

test('findGearGaps accepte un index sous forme de Map', () => {
  const map = new Map(Object.entries(PRODUCTS));
  const gaps = findGearGaps([product('Planche de surf', '900101')], map);
  assert.ok(gaps.length > 0);
  assert.ok(gaps.every((g) => g.product));
});

test('chaque règle référence un produitId et un reason non vides', () => {
  for (const rule of GEAR_GAP_RULES) {
    assert.ok(rule.id && rule.productId && rule.label && rule.reason);
    assert.equal(typeof rule.when, 'function');
  }
});
