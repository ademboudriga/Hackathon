/**
 * recommendation.js — Moteur de recommandation PUR (frontend).
 * -----------------------------------------------------------------------------
 * Aucune dépendance DOM/réseau : entrées = produits du catalogue + contexte
 * utilisateur ; sortie = scores, détail par critère et raison en une phrase.
 *
 * FORMULE (transparente) :
 *   Chaque critère produit un sous-score normalisé dans [0, 1].
 *   Le score final (0-100) est la moyenne pondérée des critères DISPONIBLES :
 *
 *     score = 100 × Σ (poids_i / Σ poids_disponibles) × sous_score_i
 *
 *   Un critère sans donnée exploitable (valeur absente) porte subScore = null :
 *   il est écarté et son poids est redistribué proportionnellement. Aucune donnée
 *   n'est inventée. S'il ne reste aucun critère disponible, le score est 0.
 *
 * POIDS PAR DÉFAUT :
 *   sport 0.24 · level 0.20 · budget 0.16 · conditions 0.16 · needs 0.14 · history 0.10
 *
 * SOUS-SCORES :
 *   - sport      : 1 si le produit déclare le sport demandé, sinon 0.
 *   - level      : rang produit vs rang utilisateur (0 débutant → 2 expert) :
 *                   égal 1 · un cran en dessous 0.66 · deux crans et + 0.4 ·
 *                   un cran au-dessus 0.35 · deux crans au-dessus 0 (exclu).
 *   - budget     : 1 si prix courant ≤ budget, sinon 0 (exclu « hors budget »).
 *   - needs      : score mots-clés (nom ×3, contenu ×1) normalisé par 6, borné à 1.
 *   - conditions : compatibilité avec les conditions du spot (combinaison/eau,
 *                  protection/UV, planche/hauteur de vagues — cf. waveScore).
 *   - history    : affinité favoris (1) / matériel de session (0.85) /
 *                  marque déjà utilisée (0.6) / sinon 0.3.
 *
 * EXCLUSIONS (produits « pourquoi pas celui-ci ») :
 *   - out-of-budget      : prix courant > budget demandé,
 *   - level-too-advanced : niveau produit ≥ niveau utilisateur + 2 rangs.
 */

import { waveScore } from './surfScore.js';

export const RECO_WEIGHTS = {
  sport: 0.24,
  level: 0.20,
  budget: 0.16,
  conditions: 0.16,
  needs: 0.14,
  history: 0.10
};

const SPORT_ALIASES = {
  surf: ['surf'],
  bodyboard: ['bodyboard', 'surf'],
  running: ['running', 'course a pied', 'jogging'],
  velo: ['velo', 'cyclisme', 'cycling', 'vtt'],
  natation: ['natation', 'swimming']
};

const NEED_SYNONYMS = {
  debuter: ['debutant', 'novice', 'initiation', 'premiere', 'apprendre'],
  progression: ['progresser', 'intermediaire', 'technique', 'performer'],
  entretien: ['maintenance', 'rincer', 'nettoyage', 'durabilite', 'wax'],
  securite: ['protection', 'casque', 'securisant', 'leash'],
  froid: ['hiver', 'chaud', 'isolation', 'neoprene', 'froide'],
  enfant: ['junior', 'kid', 'enfant'],
  confort: ['souple', 'leger', 'agreable', 'confort'],
  voyage: ['transport', 'sac', 'ranger', 'voyage'],
  solaire: ['solaire', 'uv', 'spf', 'protection'],
  vague: ['vague', 'houle', 'planche']
};

const LEVEL_FR = ['débutant', 'intermédiaire', 'expert'];

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const num = (v) => (v == null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));

/** Normalise un texte (sans accents, minuscules, espaces simples). */
export function normalizeText(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Rang de niveau (0 débutant, 1 intermédiaire, 2 expert) ou null si inconnu. */
export function levelRank(level) {
  const l = normalizeText(level);
  if (!l) return null;
  if (l.includes('debut') || l.includes('beginner') || l.includes('novice')) return 0;
  if (l.includes('inter') || l.includes('confirm')) return 1;
  if (l.includes('expert') || l.includes('avanc') || l.includes('pro')) return 2;
  return null;
}

/** Prix courant d'un produit (promo si applicable). */
export function currentPrice(product) {
  const pricing = (product && product.pricing) || {};
  const price = Number(pricing.price);
  const hasPromoValue = pricing.promoPrice != null && Number.isFinite(Number(pricing.promoPrice));
  const promo = hasPromoValue ? Number(pricing.promoPrice) : null;
  const hasPromo = pricing.isPromo === true
    || (hasPromoValue && Number.isFinite(price) && promo < price);
  const value = hasPromo ? promo : price;
  return Number.isFinite(value) && value > 0 ? value : null;
}

function fmtPrice(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  return `${Number(value).toFixed(2).replace('.', ',')} €`;
}

/** Liste normalisée des sports déclarés par un produit. */
function productSports(product) {
  return [...(product.sports || []), product.category, product.subCategory]
    .map(normalizeText)
    .filter(Boolean);
}

/** Sous-score sport (0/1) ou null si aucun sport demandé. */
export function sportScore(product, sport) {
  const s = normalizeText(sport);
  if (!s) return null;
  const aliases = SPORT_ALIASES[s] || [s];
  const list = productSports(product);
  const matched = aliases.some((alias) => list.some((ps) => ps === alias || ps.includes(alias)));
  return matched ? 1 : 0;
}

/** Sous-score niveau (voir barème en tête de fichier). */
export function levelScore(product, userLevel) {
  const ur = levelRank(userLevel);
  const pr = levelRank(product && product.level);
  if (ur == null || pr == null) return null;
  const diff = pr - ur;
  if (diff === 0) return 1;
  if (diff === -1) return 0.66;
  if (diff <= -2) return 0.4;
  if (diff === 1) return 0.35;
  return 0;
}

/** Sous-score budget (1 dans le budget, 0 au-dessus). */
export function budgetScore(product, budget) {
  const b = num(budget);
  const price = currentPrice(product);
  if (b == null || price == null) return null;
  return price <= b ? 1 : 0;
}

/** Sous-score besoins : correspondance mots-clés bornée à [0, 1]. */
export function needScore(product, needs) {
  const q = normalizeText(needs);
  if (!q) return null;
  const terms = [...new Set(q.split(' ').filter((t) => t.length > 2))];
  if (!terms.length) return null;
  const haystack = normalizeText([
    product.name,
    product.catchline,
    product.description,
    product.designedFor,
    product.subCategory,
    JSON.stringify(product.technicalSpecs || {}),
    JSON.stringify(product.surfing || {}),
    JSON.stringify(product.benefits || [])
  ].join(' '));
  const name = normalizeText(product.name);
  const score = terms.reduce((acc, term) => {
    const variants = [term, ...(NEED_SYNONYMS[term] || [])];
    if (variants.some((v) => name.includes(v))) return acc + 3;
    if (variants.some((v) => haystack.includes(v))) return acc + 1;
    return acc;
  }, 0);
  return clamp(score / 6, 0, 1);
}

/** Extrait une plage [min, max] de température (°C) depuis un libellé textile. */
export function parseTempRange(label) {
  const s = String(label || '');
  const range = s.match(/(\d+(?:[.,]\d+)?)\s*(?:à|a|-|–|—)\s*(\d+(?:[.,]\d+)?)/);
  if (range) return [Number(range[1].replace(',', '.')), Number(range[2].replace(',', '.'))];
  const gt = s.match(/>\s*(\d+(?:[.,]\d+)?)/);
  if (gt) return [Number(gt[1].replace(',', '.')), 99];
  const lt = s.match(/<\s*(\d+(?:[.,]\d+)?)/);
  if (lt) return [-99, Number(lt[1].replace(',', '.'))];
  return null;
}

/** Sous-score « conditions du spot » (moyenne des règles applicables) ou null. */
export function conditionScore(product, conditions) {
  if (!conditions) return null;
  const name = normalizeText(product.name);
  const water = num(conditions.water);
  const uv = num(conditions.uv);
  const waveH = num(conditions.waveHeight);
  const subs = [];

  if (/combinaison/.test(name) && water != null) {
    const range = parseTempRange(product.surfing && product.surfing.recommendedWaterTemperature);
    if (range) {
      if (water >= range[0] && water <= range[1]) subs.push(1);
      else if (water >= range[0] - 3 && water <= range[1] + 3) subs.push(0.35);
      else subs.push(0);
    }
  }
  if ((product.productType === 'protection' || /creme|lunettes|solaire|spf/.test(name)) && uv != null) {
    subs.push(uv >= 6 ? 1 : 0.5);
  }
  if (/planche|board/.test(name) && waveH != null) {
    const rank = levelRank(product.level);
    if (rank != null) subs.push(waveScore(waveH, ['beginner', 'intermediate', 'expert'][rank]));
  }

  if (!subs.length) return null;
  return subs.reduce((a, b) => a + b, 0) / subs.length;
}

/** Sous-score habitudes (favoris / sessions / marque) ou null si historique vide. */
export function historyScore(product, history) {
  if (!history) return null;
  const favs = history.favorites || [];
  const gear = history.gear || [];
  const brands = history.brands || [];
  if (!favs.length && !gear.length && !brands.length) return null;
  if (favs.includes(product.id)) return 1;
  if (gear.includes(product.id)) return 0.85;
  if (brands.includes(product.brand)) return 0.6;
  return 0.3;
}

function buildReason(product, criteria, ctx) {
  const get = (key) => criteria.find((c) => c.key === key);
  const positives = [];
  const s = get('sport');
  if (s && s.subScore >= 0.9 && ctx.sport) positives.push(`correspond au sport « ${ctx.sport} »`);
  const l = get('level');
  if (l && l.subScore >= 0.9 && ctx.level) positives.push(`adapté au niveau ${LEVEL_FR[levelRank(ctx.level)] || ctx.level}`);
  const b = get('budget');
  if (b && b.subScore >= 0.9 && ctx.budget != null) positives.push(`dans votre budget (≤ ${fmtPrice(ctx.budget)})`);
  const n = get('needs');
  if (n && n.subScore >= 0.4 && ctx.needs) positives.push(`répond à votre besoin « ${ctx.needs} »`);
  const c = get('conditions');
  if (c && c.subScore >= 0.9 && ctx.conditions) positives.push('compatible avec les conditions du jour');
  const hist = ctx.history || {};
  if ((hist.favorites || []).includes(product.id)) positives.push('déjà dans vos favoris');
  else if ((hist.gear || []).includes(product.id)) positives.push('déjà utilisé lors de vos sessions');

  if (!positives.length) {
    const top = [...criteria].sort((a, b2) => b2.contribution - a.contribution)[0];
    if (top) return `Meilleur compromis selon le critère « ${top.label.toLowerCase()} ».`;
    return 'Produit du catalogue correspondant à votre recherche.';
  }
  const sentence = positives.join(', ');
  return sentence.charAt(0).toUpperCase() + sentence.slice(1) + '.';
}

/** Libellé de niveau de pertinence à partir du score. */
export function recoLabel(score) {
  if (score >= 80) return 'Pertinence très élevée';
  if (score >= 60) return 'Bonne pertinence';
  if (score >= 40) return 'Pertinence moyenne';
  if (score >= 20) return 'Faible pertinence';
  return 'Peu adapté';
}

/**
 * Calcule le score de pertinence d'un produit.
 * @param {object} product Produit normalisé du catalogue.
 * @param {object} context { sport, level, budget, needs, conditions, history }
 * @returns {{productId, product, score, label, criteria, reason, excluded}}
 */
export function scoreProduct(product, context = {}) {
  const { sport, level, budget, needs, conditions, history } = context;
  const price = currentPrice(product);
  const ur = levelRank(level);
  const pr = levelRank(product && product.level);

  if (budget != null && num(budget) != null && price != null && price > num(budget)) {
    return {
      productId: product.id,
      product,
      score: 0,
      label: 'Hors budget',
      criteria: [],
      reason: `Ce produit coûte ${fmtPrice(price)}, au-dessus de votre budget de ${fmtPrice(num(budget))}.`,
      excluded: { code: 'out-of-budget', reason: `Hors budget (${fmtPrice(price)} > ${fmtPrice(num(budget))}).` }
    };
  }
  if (ur != null && pr != null && pr >= ur + 2) {
    return {
      productId: product.id,
      product,
      score: 0,
      label: 'Niveau trop avancé',
      criteria: [],
      reason: `Produit de niveau ${LEVEL_FR[pr] || 'avancé'}, deux rangs au-dessus de votre niveau (${LEVEL_FR[ur]}).`,
      excluded: { code: 'level-too-advanced', reason: `Niveau trop avancé (${LEVEL_FR[pr]}).` }
    };
  }

  const raw = [
    { key: 'sport', label: 'Sport', weight: RECO_WEIGHTS.sport, sub: sportScore(product, sport), value: sport || null, unit: '' },
    { key: 'level', label: 'Niveau', weight: RECO_WEIGHTS.level, sub: levelScore(product, level), value: product.level || null, unit: '' },
    { key: 'budget', label: 'Budget', weight: RECO_WEIGHTS.budget, sub: budgetScore(product, budget), value: price, unit: '€' },
    { key: 'conditions', label: 'Conditions', weight: RECO_WEIGHTS.conditions, sub: conditionScore(product, conditions), value: null, unit: '' },
    { key: 'needs', label: 'Besoins', weight: RECO_WEIGHTS.needs, sub: needScore(product, needs), value: needs || null, unit: '' },
    { key: 'history', label: 'Habitudes', weight: RECO_WEIGHTS.history, sub: historyScore(product, history), value: null, unit: '' }
  ];

  const available = raw.filter((f) => f.sub != null);
  const totalWeight = available.reduce((s2, f) => s2 + f.weight, 0);

  let score = 0;
  const criteria = available.map((f) => {
    const normalizedWeight = totalWeight > 0 ? f.weight / totalWeight : 0;
    const contribution = f.sub * normalizedWeight * 100;
    score += contribution;
    return {
      key: f.key,
      label: f.label,
      weight: Math.round(normalizedWeight * 100) / 100,
      subScore: Math.round(f.sub * 100) / 100,
      contribution: Math.round(contribution * 10) / 10,
      value: f.value,
      unit: f.unit
    };
  });

  const finalScore = available.length ? Math.round(score) : 0;
  return {
    productId: product.id,
    product,
    score: finalScore,
    label: recoLabel(finalScore),
    criteria,
    reason: buildReason(product, criteria, { sport, level, budget, needs, conditions, history }),
    excluded: null
  };
}

/**
 * Recommande les meilleurs produits pour un contexte donné.
 * @returns {{recommended:Array, excluded:Array, all:Array, total:number}}
 */
export function recommend(products, context = {}, opts = {}) {
  const limit = opts.limit || 6;
  const list = Array.isArray(products) ? products : [];
  const scored = [];
  const excluded = [];

  for (const product of list) {
    // Un produit hors du sport demandé est ignoré (et non « écarté »).
    if (context.sport && sportScore(product, context.sport) === 0) continue;
    const result = scoreProduct(product, context);
    if (result.excluded) {
      excluded.push({
        productId: result.productId,
        product: result.product,
        reason: result.excluded.reason,
        code: result.excluded.code
      });
    } else {
      scored.push(result);
    }
  }

  scored.sort((a, b) => b.score - a.score || String(a.product.name).localeCompare(String(b.product.name)));
  return {
    recommended: scored.slice(0, limit),
    excluded: excluded.slice(0, 5),
    all: scored,
    total: list.length
  };
}

/**
 * Paliers de budget : ce que chaque palier rend accessible.
 * @param {Array} products Catalogue.
 * @param {object} context { sport }
 * @param {number[]} steps Paliers (€).
 */
export function budgetMilestones(products, context = {}, steps = [100, 200, 300, 500, 800, 1500]) {
  const list = (products || []).filter((p) => !context.sport || sportScore(p, context.sport) !== 0);
  let previousCount = 0;
  return steps.map((budget) => {
    const affordable = list.filter((p) => {
      const price = currentPrice(p);
      return price != null && price <= budget;
    });
    const best = affordable
      .slice()
      .sort((a, b) => (currentPrice(b) || 0) - (currentPrice(a) || 0))[0] || null;
    const gain = affordable.length - previousCount;
    previousCount = affordable.length;
    return {
      budget,
      count: affordable.length,
      gain,
      best: best ? { productId: best.id, name: best.name, price: currentPrice(best) } : null
    };
  });
}
