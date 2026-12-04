/**
 * packRules.js — Définition DÉCLARATIVE des packs de recommandation.
 * -----------------------------------------------------------------------------
 * Chaque pack est décrit ici sous forme de données lisibles (aucun code métier
 * dans les composants). Les `productIds` référencent des produits RÉELS du
 * catalogue (data/products-index.json). Une variante = une liste ordonnée de
 * produits ; le prix total et les éventuels produits manquants sont calculés par
 * `buildPack` (fonction pure). Aucune donnée n'est inventée : un produit
 * introuvable est écarté et signalé.
 *
 * Variantes : essentiel (l'indispensable) → confort → premium (le plus complet).
 */

import { currentPrice } from './recommendation.js';

export const VARIANT_ORDER = ['essentiel', 'confort', 'premium'];

export const SURF_PACKS = [
  {
    id: 'debuter',
    title: 'Débuter le surf',
    description: 'L\'équipement pour prendre vos premières vagues en sécurité.',
    variants: [
      { id: 'essentiel', title: 'Essentiel', note: 'Le strict nécessaire pour démarrer.', productIds: ['900101', '900301'] },
      { id: 'confort', title: 'Confort', note: 'Ajoute l\'entretien et le confort après session.', productIds: ['900101', '900301', '900303', '900304'] },
      { id: 'premium', title: 'Premium', note: 'Avec combinaison 4/3 pour les eaux fraîches.', productIds: ['900101', '900201', '900301', '900303', '900304'] }
    ]
  },
  {
    id: 'session-fraiche',
    title: 'Session fraîche',
    description: 'Pour surfer dans une eau froide en restant au chaud.',
    variants: [
      { id: 'essentiel', title: 'Essentiel', note: 'La combinaison intégrale 4/3.', productIds: ['900201'] },
      { id: 'confort', title: 'Confort', note: 'Avec poncho et wax.', productIds: ['900201', '900304', '900303'] },
      { id: 'premium', title: 'Premium', note: 'Protection complète (casque + solaire).', productIds: ['900201', '900304', '900303', '900404', '900403'] }
    ]
  },
  {
    id: 'voyage',
    title: 'Voyage surf',
    description: 'Transport et entretien du matériel lors de vos déplacements.',
    variants: [
      { id: 'essentiel', title: 'Essentiel', note: 'Le sac de transport de planche.', productIds: ['900305'] },
      { id: 'confort', title: 'Confort', note: 'Avec leash et wax.', productIds: ['900305', '900301', '900303'] },
      { id: 'premium', title: 'Premium', note: 'Avec protection solaire pour les yeux et la peau.', productIds: ['900305', '900301', '900303', '900402', '900403'] }
    ]
  }
];

/**
 * Construit un pack à partir d'une variante et d'un index de produits.
 * @param {object} variant Variante déclarée ({ title, productIds, note }).
 * @param {Map|object} productsById Index des produits réels par identifiant.
 * @returns {{id,title,note,items:Array,missing:Array<string>,total:number}}
 */
export function buildPack(variant, productsById) {
  const lookup = (id) => {
    if (productsById && typeof productsById.get === 'function') return productsById.get(id);
    return (productsById || {})[id] || null;
  };
  const items = [];
  const missing = [];
  for (const id of (variant && variant.productIds) || []) {
    const product = lookup(id);
    if (product) items.push(product);
    else missing.push(id);
  }
  const total = items.reduce((sum, p) => sum + (currentPrice(p) || 0), 0);
  return {
    id: variant ? variant.id : null,
    title: variant ? variant.title : '',
    note: (variant && variant.note) || '',
    items,
    missing,
    total: Math.round(total * 100) / 100
  };
}

/** Construit les 3 variantes d'un pack, dans l'ordre essentiel → premium. */
export function buildPackVariants(pack, productsById) {
  return (pack.variants || [])
    .slice()
    .sort((a, b) => VARIANT_ORDER.indexOf(a.id) - VARIANT_ORDER.indexOf(b.id))
    .map((variant) => buildPack(variant, productsById));
}
