/**
 * packRules.test.js — Tests des packs de recommandation (fonctions pures).
 * Exécution : node --test src/lib/packRules.test.js
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { SURF_PACKS, VARIANT_ORDER, buildPack, buildPackVariants } from './packRules.js';

/** Index de produits fictifs. */
const PRODUCTS = {
  900101: { id: '900101', name: 'Planche mousse', pricing: { price: 219.99, isPromo: true, promoPrice: 219.99 } },
  900301: { id: '900301', name: 'Leash', pricing: { price: 22.99 } },
  900303: { id: '900303', name: 'Wax', pricing: { price: 4.99 } },
  900201: { id: '900201', name: 'Combinaison 4/3', pricing: { price: 139.99, isPromo: true, promoPrice: 139.99 } },
  900304: { id: '900304', name: 'Poncho', pricing: { price: 34.99 } },
  900305: { id: '900305', name: 'Sac', pricing: { price: 49.99, isPromo: true, promoPrice: 49.99 } },
  900402: { id: '900402', name: 'Lunettes', pricing: { price: 19.99 } },
  900403: { id: '900403', name: 'Crème', pricing: { price: 12.99 } },
  900404: { id: '900404', name: 'Casque', pricing: { price: 49.99 } }
};

test('SURF_PACKS déclare 3 packs de 3 variantes ordonnées', () => {
  assert.equal(SURF_PACKS.length, 3);
  for (const pack of SURF_PACKS) {
    assert.equal(pack.variants.length, 3);
    assert.deepEqual(pack.variants.map((v) => v.id), VARIANT_ORDER);
    for (const variant of pack.variants) {
      assert.ok(Array.isArray(variant.productIds) && variant.productIds.length > 0);
      assert.ok(variant.productIds.every((id) => typeof id === 'string'));
    }
  }
});

test('buildPack résout les produits et calcule le total', () => {
  const variant = { id: 'essentiel', title: 'Essentiel', productIds: ['900101', '900301'] };
  const pack = buildPack(variant, PRODUCTS);
  assert.equal(pack.items.length, 2);
  assert.equal(pack.missing.length, 0);
  assert.equal(pack.total, 242.98);
});

test('buildPack signale les produits manquants sans inventer de données', () => {
  const variant = { id: 'x', title: 'X', productIds: ['900101', '999999'] };
  const pack = buildPack(variant, PRODUCTS);
  assert.equal(pack.items.length, 1);
  assert.deepEqual(pack.missing, ['999999']);
  assert.equal(pack.total, 219.99);
});

test('buildPack accepte un Map comme index', () => {
  const map = new Map(Object.entries(PRODUCTS));
  const pack = buildPack({ id: 'e', title: 'E', productIds: ['900303'] }, map);
  assert.equal(pack.items[0].id, '900303');
  assert.equal(pack.total, 4.99);
});

test('les variantes sont croissantes en prix (essentiel → premium)', () => {
  for (const pack of SURF_PACKS) {
    const variants = buildPackVariants(pack, PRODUCTS);
    for (let i = 1; i < variants.length; i += 1) {
      assert.ok(variants[i].total >= variants[i - 1].total, `${pack.id} : ${variants[i].title} >= ${variants[i - 1].title}`);
    }
  }
});

test('buildPackVariants renvoie les variantes triées dans l’ordre attendu', () => {
  const variants = buildPackVariants(SURF_PACKS[0], PRODUCTS);
  assert.deepEqual(variants.map((v) => v.id), VARIANT_ORDER);
});
