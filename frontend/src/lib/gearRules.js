/**
 * gearRules.js — Règles DÉCLARATIVES de la checklist matériel.
 * -----------------------------------------------------------------------------
 * La checklist « matériel » n'est PAS codée en dur dans les composants : elle est
 * décrite ici sous forme de données lisibles, puis évaluée par des fonctions PURES.
 *
 * Format d'une règle :
 *   {
 *     id        : identifiant unique,
 *     productId : identifiant d'un produit RÉEL du catalogue (data/products-index.json),
 *     label     : intitulé court de la ligne,
 *     priority  : 'base' | 'high' | 'normal' (impact sur l'ordre d'affichage),
 *     reason    : gabarit de phrase, {clé} remplacé par la valeur de la condition,
 *     when      : condition déclarative (voir `matchesCondition`)
 *   }
 *
 * Une condition `when` associe des clés de contexte à un test :
 *   - { lt, lte, gt, gte } : comparaison numérique,
 *   - { in: [...] }        : appartenance (utilisé pour le niveau).
 * Plusieurs clés dans un même `when` = ET logique. Un `when` vide = toujours vrai.
 *
 * CONTEXTE attendu (issu des conditions Open-Meteo / du profil) :
 *   { water, uv, windSpeed, waveHeight, wavePeriod, airTemp, level }
 * Les clés absentes (null) ne satisfont jamais une comparaison : aucune donnée
 * n'est inventée, la ligne correspondante ne s'affiche pas.
 */

/** Ordre d'affichage par priorité. */
const PRIORITY_ORDER = { base: 0, high: 1, normal: 2 };

export const GEAR_RULES = [
  {
    id: 'board-beginner',
    productId: '900101',
    label: 'Planche adaptée au niveau',
    priority: 'base',
    reason: 'Pour débuter, une planche mousse stable et sûre facilite vos premières vagues.',
    when: { level: { in: ['beginner'] } }
  },
  {
    id: 'leash',
    productId: '900301',
    label: 'Leash de sécurité',
    priority: 'base',
    reason: 'Le leash relie la planche à votre cheville : indispensable dès la première session.',
    when: {}
  },
  {
    id: 'wax',
    productId: '900303',
    label: 'Wax d\'adhérence',
    priority: 'base',
    reason: 'Le wax garantit l\'adhérence des pieds sur la planche.',
    when: {}
  },
  {
    id: 'wetsuit-4-3',
    productId: '900201',
    label: 'Combinaison intégrale 4/3 mm',
    priority: 'high',
    reason: 'Eau à {water} °C : une combinaison intégrale 4/3 mm vous garde au chaud.',
    when: { water: { lt: 16 } }
  },
  {
    id: 'sunscreen',
    productId: '900403',
    label: 'Crème solaire SPF 50+',
    priority: 'high',
    reason: 'Indice UV {uv} : une protection SPF 50+ résistante à l\'eau est indispensable.',
    when: { uv: { gte: 6 } }
  },
  {
    id: 'sunglasses',
    productId: '900402',
    label: 'Lunettes de soleil polarisées',
    priority: 'normal',
    reason: 'Indice UV {uv} : protégez vos yeux de la réverbération sur l\'eau.',
    when: { uv: { gte: 6 } }
  },
  {
    id: 'poncho-cold',
    productId: '900304',
    label: 'Poncho microfibre',
    priority: 'normal',
    reason: 'Air à {airTemp} °C : le poncho vous garde au chaud et vous permet de vous changer.',
    when: { airTemp: { lt: 18 } }
  },
  {
    id: 'poncho-wind',
    productId: '900304',
    label: 'Poncho microfibre',
    priority: 'normal',
    reason: 'Vent à {windSpeed} km/h : le poncho vous protège du refroidissement après la session.',
    when: { windSpeed: { gte: 25 } }
  },
  {
    id: 'watch',
    productId: '900401',
    label: 'Montre connectée étanche',
    priority: 'normal',
    reason: 'Suivez la durée et l\'intensité de vos sessions avec une montre étanche à la mer.',
    when: { level: { in: ['intermediate', 'expert'] } }
  },
  {
    id: 'helmet',
    productId: '900404',
    label: 'Casque nautique',
    priority: 'high',
    reason: 'Vagues à {waveHeight} m : un casque nautique limite les risques au shorebreak.',
    when: { waveHeight: { gte: 1.8 } }
  }
];

/** Évalue un test unitaire de condition sur une valeur de contexte. */
function matchField(value, cond) {
  if (value == null || cond == null) return false;
  if (Array.isArray(cond.in)) return cond.in.includes(value);
  const n = Number(value);
  if (Number.isNaN(n)) return false;
  if (cond.lt != null && !(n < cond.lt)) return false;
  if (cond.lte != null && !(n <= cond.lte)) return false;
  if (cond.gt != null && !(n > cond.gt)) return false;
  if (cond.gte != null && !(n >= cond.gte)) return false;
  return true;
}

/** Vrai si TOUTES les clés du `when` sont satisfaites par le contexte (ET logique). */
export function matchesCondition(when, ctx) {
  if (!when) return true;
  return Object.entries(when).every(([key, cond]) => matchField(ctx[key], cond));
}

/** Remplace les {clés} d'un gabarit par les valeurs du contexte. */
export function formatReason(template, ctx) {
  return String(template).replace(/\{(\w+)\}/g, (_, key) => {
    const v = ctx[key];
    return v == null ? '—' : String(v);
  });
}

/**
 * Évalue toutes les règles et renvoie la checklist triée.
 * @param {object} conditions contexte numérique (water, uv, windSpeed, …)
 * @param {{level?:string}} [options] niveau normalisé ('beginner'|'intermediate'|'expert')
 * @returns {Array<{id:string,productId:string,label:string,reason:string,priority:string}>}
 */
export function evaluateGearRules(conditions = {}, options = {}) {
  const ctx = { ...conditions, level: options.level };
  const seen = new Set();
  return GEAR_RULES
    .filter((rule) => matchesCondition(rule.when, ctx))
    .sort((a, b) => (PRIORITY_ORDER[a.priority] ?? 9) - (PRIORITY_ORDER[b.priority] ?? 9))
    // Déduplication par produit (ex. poncho froid + poncho vent) : on garde la 1re.
    .filter((rule) => {
      if (seen.has(rule.productId)) return false;
      seen.add(rule.productId);
      return true;
    })
    .map((rule) => ({
      id: rule.id,
      productId: rule.productId,
      label: rule.label,
      priority: rule.priority,
      reason: formatReason(rule.reason, ctx)
    }));
}

/** Extrait le contexte numérique exploitable depuis un objet environnement. */
export function conditionsFromEnvironment(environment) {
  const w = (environment && environment.weather) || {};
  const m = (environment && environment.marine) || {};
  return {
    water: m.waterTemperature ?? null,
    uv: w.uvIndex ?? null,
    windSpeed: w.windSpeed ?? null,
    waveHeight: m.waveHeight ?? null,
    wavePeriod: m.wavePeriod ?? null,
    airTemp: w.airTemperature ?? null
  };
}
