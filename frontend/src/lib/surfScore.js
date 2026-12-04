/**
 * surfScore.js — Calcul PUR du score de surf (0-100).
 * -----------------------------------------------------------------------------
 * Fonction testable (aucun effet de bord, aucune dépendance DOM/réseau).
 *
 * FORMULE (documentée, transparente) :
 *   Chaque facteur produit un sous-score normalisé dans [0, 1].
 *   Le score final est la moyenne pondérée des facteurs *disponibles* :
 *
 *     score = 100 × Σ (poids_i / Σ poids_disponibles) × sous_score_i
 *
 *   Les facteurs indisponibles (valeur nulle / absente) ne sont pas comptés et
 *   leur poids est redistribué proportionnellement : aucune donnée n'est inventée.
 *
 * POIDS DE BASE :
 *   - vagues (hauteur)     : 0.30
 *   - période              : 0.20
 *   - vent (vitesse)       : 0.18
 *   - vent (orientation)   : 0.14  (offshore/onshore, requiert l'orientation du spot)
 *   - eau (température)    : 0.10  (confort)
 *   - UV                   : 0.08  (confort/sécurité)
 *
 * SOUS-SCORES :
 *   - vagues    : 1 dans la bande idéale [min, max] du niveau, décroît linéairement
 *                 hors bande jusqu'à 0 (bande = [0.3,1.2]/[0.6,1.8]/[1.0,2.6] selon niveau).
 *   - période   : clamp((période − 4) / 6, 0, 1) → 4 s = 0, 10 s et + = 1.
 *   - vent vit. : 1 si ≤ 12 km/h, puis décroît jusqu'à 0 à 45 km/h.
 *   - vent dir. : 1 si aligné offshore (± 0°), 0 si plein onshore (180°) :
 *                 score = clamp(1 − écart/140, 0, 1).
 *   - eau       : 1 si ≥ 16 °C, sinon clamp(0.3 + (T − 8)/8 × 0.7, 0.3, 1).
 *   - UV        : 1 si ≤ 6, puis décroît : clamp(1 − (UV − 6) × 0.08, 0.5, 1).
 */

/** Poids de chaque facteur (avant redistribution). */
export const FACTOR_WEIGHTS = {
  waves: 0.30,
  period: 0.20,
  wind: 0.18,
  offshore: 0.14,
  water: 0.10,
  uv: 0.08
};

/** Bandes idéales de hauteur de vagues (m) : [min, max, hauteur "rédhibitoire"]. */
const WAVE_BANDS = {
  beginner: [0.3, 1.2, 1.8],
  intermediate: [0.6, 1.8, 2.8],
  expert: [1.0, 2.6, 4.0]
};

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const num = (v) => (v == null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));

/** Normalise un libellé de niveau (FR/EN) vers une clé interne. */
export function normalizeLevel(level) {
  const l = String(level || '').toLowerCase();
  if (l.includes('debut') || l.includes('début') || l.includes('beginner') || l.includes('novice')) return 'beginner';
  if (l.includes('expert') || l.includes('avanc') || l.includes('pro')) return 'expert';
  if (l.includes('inter') || l.includes('confirm')) return 'intermediate';
  return 'intermediate';
}

const LEVEL_LABEL_FR = { beginner: 'débutant', intermediate: 'intermédiaire', expert: 'expert' };

/** Écart angulaire minimal entre deux caps (0-180°). */
function angularDistance(a, b) {
  const d = Math.abs((((a - b) % 360) + 360) % 360);
  return d > 180 ? 360 - d : d;
}

/** Sous-score « hauteur des vagues » selon le niveau. */
export function waveScore(height, level) {
  const h = num(height);
  if (h == null) return null;
  const [lo, hi, hardMax] = WAVE_BANDS[normalizeLevel(level)];
  if (h < lo) return clamp(h / lo, 0, 1);
  if (h <= hi) return 1;
  return clamp(1 - (h - hi) / Math.max(hardMax - hi, 0.1), 0, 1);
}

export function periodScore(period) {
  const p = num(period);
  if (p == null) return null;
  return clamp((p - 4) / 6, 0, 1);
}

export function windScore(speed) {
  const w = num(speed);
  if (w == null) return null;
  if (w <= 12) return 1;
  return clamp((45 - w) / (45 - 12), 0, 1);
}

/**
 * Sous-score « orientation du vent » (offshore favorable).
 * @param {number} windDirection cap du vent (d'où il vient), en degrés.
 * @param {number} spotOrientationDeg cap « vers la mer » du spot.
 */
export function offshoreScore(windDirection, spotOrientationDeg) {
  const dir = num(windDirection);
  const ori = num(spotOrientationDeg);
  if (dir == null || ori == null) return null;
  const offshoreCap = (ori + 180) % 360; // le vent offshore vient de la terre
  const diff = angularDistance(dir, offshoreCap);
  return clamp(1 - diff / 140, 0, 1);
}

export function waterScore(temp) {
  const t = num(temp);
  if (t == null) return null;
  if (t >= 16) return 1;
  return clamp(0.3 + (t - 8) * (0.7 / 8), 0.3, 1);
}

export function uvScore(uv) {
  const u = num(uv);
  if (u == null) return null;
  if (u <= 6) return 1;
  return clamp(1 - (u - 6) * 0.08, 0.5, 1);
}

/** Libellé de niveau de conditions à partir du score. */
export function scoreLabel(score) {
  if (score >= 80) return 'Excellent';
  if (score >= 60) return 'Bon';
  if (score >= 40) return 'Moyen';
  if (score >= 20) return 'Faible';
  return 'Déconseillé';
}

/**
 * Calcule le score de surf complet.
 * @param {{weather?:object, marine?:object}} env Conditions (format Open-Meteo normalisé).
 * @param {{level?:string, spotOrientationDeg?:number}} [options]
 * @returns {{score:number, label:string, factors:Array, summary:string, level:string}}
 */
export function computeSurfScore(env, options = {}) {
  const level = normalizeLevel(options.level);
  const weather = (env && env.weather) || {};
  const marine = (env && env.marine) || {};

  const raw = [
    { key: 'waves', label: 'Hauteur des vagues', weight: FACTOR_WEIGHTS.waves, sub: waveScore(marine.waveHeight, level), value: num(marine.waveHeight), unit: 'm' },
    { key: 'period', label: 'Période des vagues', weight: FACTOR_WEIGHTS.period, sub: periodScore(marine.wavePeriod), value: num(marine.wavePeriod), unit: 's' },
    { key: 'wind', label: 'Vitesse du vent', weight: FACTOR_WEIGHTS.wind, sub: windScore(weather.windSpeed), value: num(weather.windSpeed), unit: 'km/h' },
    { key: 'offshore', label: 'Orientation du vent', weight: FACTOR_WEIGHTS.offshore, sub: offshoreScore(weather.windDirection, options.spotOrientationDeg), value: num(weather.windDirection), unit: '°' },
    { key: 'water', label: 'Température de l\'eau', weight: FACTOR_WEIGHTS.water, sub: waterScore(marine.waterTemperature), value: num(marine.waterTemperature), unit: '°C' },
    { key: 'uv', label: 'Indice UV', weight: FACTOR_WEIGHTS.uv, sub: uvScore(weather.uvIndex), value: num(weather.uvIndex), unit: '' }
  ];

  const available = raw.filter((f) => f.sub != null);
  const totalWeight = available.reduce((s, f) => s + f.weight, 0);

  let score = 0;
  const factors = available.map((f) => {
    const normalizedWeight = totalWeight > 0 ? f.weight / totalWeight : 0;
    const contribution = f.sub * normalizedWeight * 100;
    score += contribution;
    return {
      key: f.key,
      label: f.label,
      weight: Math.round(normalizedWeight * 100) / 100,
      value: f.value,
      unit: f.unit,
      subScore: Math.round(f.sub * 100) / 100,
      contribution: Math.round(contribution * 10) / 10
    };
  });

  const finalScore = available.length ? Math.round(score) : 0;
  return {
    score: finalScore,
    label: scoreLabel(finalScore),
    factors,
    summary: explain(finalScore, level, factors),
    level
  };
}

/** Phrase explicative adaptée au niveau, basée sur le principal frein. */
export function explain(score, level, factors) {
  const frLevel = LEVEL_LABEL_FR[normalizeLevel(level)];
  if (!factors || !factors.length) return 'Données insuffisantes pour évaluer les conditions.';
  const weakest = [...factors].sort((a, b) => a.subScore - b.subScore)[0];
  const levelPhrase = {
    beginner: 'Pour un niveau débutant, privilégiez des vagues régulières et un vent faible.',
    intermediate: 'Pour un niveau intermédiaire, des vagues bien formées et espacées offrent le meilleur terrain de progression.',
    expert: 'Pour un niveau expert, une période longue et une houle soutenue sont recherchées.'
  }[normalizeLevel(level)];

  if (score >= 80) return `Conditions idéales (${frLevel}). ${levelPhrase}`;
  if (score >= 60) return `Bonnes conditions (${frLevel}). ${levelPhrase}`;
  if (score >= 40) {
    return weakSentence('Conditions moyennes', weakest) + ` ${levelPhrase}`;
  }
  return weakSentence('Conditions peu favorables', weakest) + ' La pratique est déconseillée sans expérience adaptée.';
}

function weakSentence(prefix, weakest) {
  const frLabels = {
    waves: 'la hauteur des vagues',
    period: 'la période des vagues',
    wind: 'la vitesse du vent',
    offshore: 'l\'orientation du vent',
    water: 'la température de l\'eau',
    uv: 'l\'indice UV'
  };
  return `${prefix}. Principal facteur limitant : ${frLabels[weakest.key] || weakest.label}.`;
}

/**
 * Détecte la meilleure fenêtre contiguë (au moins `minLen` heures) dans une série
 * horaire déjà scorée. PURE.
 * @param {Array<{time:string, score:number}>} hours
 * @param {{minLen?:number}} [opts]
 * @returns {{startIndex:number,endIndex:number,startTime:string,endTime:string,avgScore:number}|null}
 */
export function findBestWindow(hours, opts = {}) {
  const minLen = Math.max(1, opts.minLen || 2);
  const list = Array.isArray(hours) ? hours.filter((h) => h && Number.isFinite(h.score)) : [];
  if (list.length < minLen) return null;

  let best = null;
  for (let i = 0; i + minLen <= list.length; i += 1) {
    for (let len = minLen; len <= Math.min(list.length - i, 4); len += 1) {
      const slice = list.slice(i, i + len);
      const avg = slice.reduce((s, h) => s + h.score, 0) / slice.length;
      if (!best || avg > best.avgScore) {
        best = { startIndex: i, endIndex: i + len - 1, avgScore: avg };
      }
    }
  }
  if (!best) return null;
  return {
    ...best,
    avgScore: Math.round(best.avgScore),
    startTime: list[best.startIndex].time,
    endTime: list[best.endIndex].time
  };
}

/** Couleur (classe Tailwind) associée à un score, cohérente avec l'UI. */
export function scoreColorClass(score) {
  if (score >= 80) return 'bg-emerald-500';
  if (score >= 60) return 'bg-lime-500';
  if (score >= 40) return 'bg-amber-500';
  if (score >= 20) return 'bg-orange-500';
  return 'bg-red-500';
}
