/**
 * gearGaps.js — Détection PURE des catégories de matériel manquantes.
 * -----------------------------------------------------------------------------
 * À partir des produits déjà possédés (commandes + favoris), identifie ce qui
 * manque (ex. une planche sans leash). Les règles sont DÉCLARATIVES et les
 * suggestions pointent vers des produits RÉELS du catalogue. Aucune donnée
 * inventée : une suggestion dont le produit est introuvable est ignorée.
 *
 * Signature de détection : chaque règle teste un « profil d'équipement » déduit
 * des NOMS des produits possédés (planche, leash, wax, sac, combinaison, poncho,
 * protection solaire, ailerons).
 */

const MATCHERS = {
  board: /planche|board/i,
  leash: /leash/i,
  wax: /wax/i,
  bag: /sac/i,
  wetsuit: /combinaison/i,
  poncho: /poncho/i,
  sun: /cr[eè]me|solaire|lunettes/i,
  fins: /aileron/i
};

/** Déduit un profil d'équipement à partir des noms de produits possédés. */
export function gearProfile(ownedProducts = []) {
  const names = ownedProducts.map((p) => `${p.name || ''}`).join(' | ');
  const profile = {};
  for (const [key, regex] of Object.entries(MATCHERS)) {
    profile[`has${key.charAt(0).toUpperCase()}${key.slice(1)}`] = regex.test(names);
  }
  profile.isSurfer = profile.hasBoard || profile.hasWetsuit || profile.hasLeash || profile.hasWax;
  return profile;
}

/**
 * Règles de complétion. `productId` = produit RÉEL à suggérer.
 * `when(profile)` doit être vrai pour déclencher la suggestion.
 */
export const GEAR_GAP_RULES = [
  {
    id: 'board-no-leash',
    productId: '900301',
    label: 'Leash de sécurité',
    reason: 'Vous avez une planche mais aucun leash : il est indispensable pour ne pas perdre votre planche et protéger les autres.',
    when: (p) => p.isSurfer && p.hasBoard && !p.hasLeash
  },
  {
    id: 'board-no-wax',
    productId: '900303',
    label: 'Wax d\'adhérence',
    reason: 'Une planche sans wax glisse : le wax garantit l\'adhérence des pieds sur le pont.',
    when: (p) => p.isSurfer && p.hasBoard && !p.hasWax
  },
  {
    id: 'board-no-bag',
    productId: '900305',
    label: 'Sac de transport',
    reason: 'Protégez votre planche pendant les déplacements avec un sac adapté.',
    when: (p) => p.isSurfer && p.hasBoard && !p.hasBag
  },
  {
    id: 'board-no-fins',
    productId: '900302',
    label: 'Ailerons de rechange',
    reason: 'Vous avez une planche mais pas d\'ailerons déclarés : pensez à une paire de rechange.',
    when: (p) => p.hasBoard && !p.hasFins
  },
  {
    id: 'wetsuit-no-poncho',
    productId: '900304',
    label: 'Poncho microfibre',
    reason: 'Après une session en combinaison, un poncho vous garde au chaud et facilite le changement.',
    when: (p) => p.hasWetsuit && !p.hasPoncho
  },
  {
    id: 'surfer-no-sun',
    productId: '900403',
    label: 'Protection solaire SPF 50+',
    reason: 'Aucune protection solaire dans votre équipement : indispensable pour les sessions exposées.',
    when: (p) => p.isSurfer && !p.hasSun
  }
];

/**
 * Renvoie les catégories manquantes, résolues vers des produits réels.
 * @param {Array<object>} ownedProducts Produits possédés (déjà résolus).
 * @param {Map|object} productsById Index des produits du catalogue.
 * @returns {Array<{id,label,reason,product}>}
 */
export function findGearGaps(ownedProducts = [], productsById = {}) {
  const profile = gearProfile(ownedProducts);
  const lookup = (id) => {
    if (productsById && typeof productsById.get === 'function') return productsById.get(id);
    return (productsById || {})[id] || null;
  };
  return GEAR_GAP_RULES
    .filter((rule) => rule.when(profile))
    .map((rule) => ({ id: rule.id, label: rule.label, reason: rule.reason, product: lookup(rule.productId) }))
    .filter((gap) => gap.product);
}
