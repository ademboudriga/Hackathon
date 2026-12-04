/**
 * sessionInsights.js — Insights, badges, objectifs hebdomadaires et passage de
 * niveau — FONCTIONS PURES, testables.
 * -----------------------------------------------------------------------------
 * RÈGLE FONDAMENTALE : aucune donnée n'est inventée. Tous les calculs reposent
 * EXCLUSIVEMENT sur les sessions réellement enregistrées (durée, note, ressenti,
 * nombre de vagues) et sur les conditions réellement capturées au démarrage
 * (`session.environment`). Quand une donnée manque, l'élément concerné n'est pas
 * produit.
 *
 * FORMULES DOCUMENTÉES
 * - Insight « fenêtre de vagues » : on ne retient que les sessions BIEN NOTÉES
 *   (note ≥ 4). S'il y en a au moins 3 avec une hauteur de vagues connue et que
 *   l'écart max-min ≤ 1,5 m (échantillon homogène), on affiche l'intervalle
 *   [min, max]. Au-delà, l'échantillon est trop dispersé : aucun insight.
 * - Insight « température d'eau » : même logique, dispersion tolérée ≤ 4 °C.
 * - Insight « vent » : sur les sessions bien notées, si le vent maximal est
 *   ≤ 30 km/h, on affiche ce plafond.
 * - Insight « moment de la journée » : on regroupe par tranche (matin < 12 h,
 *   après-midi 12-17 h, soir ≥ 17 h), on ne considère que les tranches d'au
 *   moins 2 sessions, et on retient la meilleure si sa note moyenne ≥ 4.
 * - Objectif hebdomadaire : nombre de sessions terminées depuis lundi 00:00
 *   (heure locale) rapporté à une cible (10 par défaut).
 * - Passage de niveau : 15 sessions terminées et bien notées (note ≥ 4) font
 *   passer au niveau suivant (débutant → intermédiaire → expert).
 */

import { evaluateGearRules, conditionsFromEnvironment } from './gearRules.js';

/** Nombre minimum de sessions terminées pour débloquer les insights. */
export const MIN_SESSIONS_FOR_INSIGHTS = 5;
/** Seuil de « bonne » note (sur 5). */
export const WELL_RATED_THRESHOLD = 4;
/** Sessions bien notées nécessaires pour proposer un passage de niveau. */
export const WELL_RATED_FOR_LEVEL_UP = 15;
/** Objectif hebdomadaire par défaut (nombre de sessions). */
export const WEEKLY_SESSION_GOAL = 10;

const LEVEL_ORDER = ['débutant', 'intermédiaire', 'expert'];

/** Convertit une date SQLite/ISO en timestamp (ms) ou null. */
function parseTs(value) {
  if (!value) return null;
  const iso = String(value).includes('T') ? String(value) : `${String(value).replace(' ', 'T')}Z`;
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? null : t;
}

/** Nombre fini sinon null. */
function num(v) {
  const n = Number(v);
  return v == null || Number.isNaN(n) ? null : n;
}

/** Arrondi à une décimale. */
function fmt1(v) {
  return Math.round(Number(v) * 10) / 10;
}

/** Normalise un niveau vers 'débutant' | 'intermédiaire' | 'expert'. */
export function normalizeLevelKey(level) {
  if (!level) return null;
  const l = String(level).toLowerCase();
  if (l.includes('début') || l.includes('debut') || l.includes('begin')) return 'débutant';
  if (l.includes('inter') || l.includes('confirm')) return 'intermédiaire';
  if (l.includes('expert') || l.includes('avanc') || l.includes('pro')) return 'expert';
  return null;
}

/** Une session est-elle « terminée » (exploitable pour les statistiques) ? */
function isFinished(session) {
  return Boolean(session && (session.status === 'finished' || Number(session.duration) > 0));
}

/**
 * Extrait les métriques numériques d'une session (fonction pure).
 * @returns {{id:*, startedAt:number|null, hour:number|null, rating:number|null,
 *   feeling:string|null, waveCount:number|null, duration:number, spot:string|null,
 *   waveHeight:number|null, wavePeriod:number|null, waterTemperature:number|null,
 *   airTemperature:number|null, windSpeed:number|null, windDirection:number|null,
 *   uvIndex:number|null}}
 */
export function sessionMetrics(session) {
  const env = (session && session.environment) || {};
  const weather = env.weather || {};
  const marine = env.marine || {};
  const startedAt = parseTs(session && session.start_time);
  return {
    id: session ? session.id : null,
    startedAt,
    hour: startedAt != null ? new Date(startedAt).getHours() : null,
    rating: num(session && session.rating),
    feeling: (session && session.feeling) || null,
    waveCount: num(session && session.wave_count),
    duration: Number(session && session.duration) || 0,
    spot: (session && (session.spot || env.spot)) || null,
    waveHeight: num(marine.waveHeight),
    wavePeriod: num(marine.wavePeriod),
    waterTemperature: num(marine.waterTemperature),
    airTemperature: num(weather.airTemperature),
    windSpeed: num(weather.windSpeed),
    windDirection: num(weather.windDirection),
    uvIndex: num(weather.uvIndex)
  };
}

/** Insight « fenêtre de vagues » (voir FORMULES en tête de fichier). */
function waveBandInsight(rated) {
  const list = rated.filter((m) => m.waveHeight != null);
  if (list.length < 3) return null;
  const values = list.map((m) => m.waveHeight);
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max - min > 1.5) return null;
  const range = fmt1(min) === fmt1(max) ? `≈ ${fmt1(min)} m` : `de ${fmt1(min)} à ${fmt1(max)} m`;
  return {
    id: 'wave-band',
    metric: 'waveHeight',
    title: 'Ta fenêtre de vagues idéale',
    detail: `Tes sessions les mieux notées ont lieu avec des vagues ${range}.`
  };
}

/** Insight « température d'eau ». */
function waterTempInsight(rated) {
  const list = rated.filter((m) => m.waterTemperature != null);
  if (list.length < 3) return null;
  const values = list.map((m) => m.waterTemperature);
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max - min > 4) return null;
  const range = fmt1(min) === fmt1(max) ? `≈ ${fmt1(min)} °C` : `de ${fmt1(min)} à ${fmt1(max)} °C`;
  return {
    id: 'water-temp',
    metric: 'waterTemperature',
    title: 'Ta température d\'eau préférée',
    detail: `Tu notes tes meilleures sessions avec une eau ${range}.`
  };
}

/** Insight « vent ». */
function windInsight(rated) {
  const list = rated.filter((m) => m.windSpeed != null);
  if (list.length < 3) return null;
  const max = Math.max(...list.map((m) => m.windSpeed));
  if (max > 30) return null;
  return {
    id: 'wind',
    metric: 'windSpeed',
    title: 'Ta limite de vent',
    detail: `Tes meilleures sessions se jouent avec un vent sous ${Math.round(max)} km/h.`
  };
}

/** Insight « moment de la journée ». */
function timeOfDayInsight(rated) {
  if (rated.length < 3) return null;
  const buckets = {
    matin: { label: 'du matin', sum: 0, n: 0 },
    apresmidi: { label: 'de l\'après-midi', sum: 0, n: 0 },
    soir: { label: 'du soir', sum: 0, n: 0 }
  };
  for (const m of rated) {
    if (m.hour == null) continue;
    const b = m.hour < 12 ? buckets.matin : m.hour < 17 ? buckets.apresmidi : buckets.soir;
    b.sum += m.rating;
    b.n += 1;
  }
  const entries = Object.values(buckets).filter((b) => b.n >= 2);
  if (!entries.length) return null;
  entries.sort((a, b) => b.sum / b.n - a.sum / a.n);
  const best = entries[0];
  const avg = best.sum / best.n;
  if (avg < 4) return null;
  return {
    id: 'time-of-day',
    metric: 'hour',
    title: 'Ton moment préféré',
    detail: `Tes sessions ${best.label} sont les mieux notées (moyenne ${fmt1(avg)}/5).`
  };
}

/**
 * Calcule les insights à partir de l'historique réel.
 * @param {Array<object>} sessions sessions renvoyées par l'API
 * @param {{minSessions?:number}} [options]
 * @returns {{ready:boolean,total:number,required:number,remaining:number,insights:Array}}
 */
export function computeInsights(sessions, options = {}) {
  const required = options.minSessions ?? MIN_SESSIONS_FOR_INSIGHTS;
  const metrics = (sessions || []).filter(isFinished).map(sessionMetrics);
  if (metrics.length < required) {
    return {
      ready: false,
      total: metrics.length,
      required,
      remaining: required - metrics.length,
      insights: []
    };
  }
  const rated = metrics.filter((m) => m.rating != null && m.rating >= WELL_RATED_THRESHOLD);
  const insights = [
    waveBandInsight(rated),
    waterTempInsight(rated),
    windInsight(rated),
    timeOfDayInsight(rated)
  ].filter(Boolean);
  return { ready: true, total: metrics.length, required, remaining: 0, insights };
}

/**
 * Calcule les badges débloqués/à progresser à partir des données réelles.
 * Chaque badge n'est débloqué que sur des faits constatés dans l'historique.
 * @returns {Array<{id:string,label:string,description:string,icon:string,
 *   progress:number,target:number,unlocked:boolean}>}
 */
export function computeBadges(sessions) {
  const metrics = (sessions || []).filter(isFinished).map(sessionMetrics);
  const count = metrics.length;
  const waveTotal = metrics.reduce((n, m) => n + (m.waveCount || 0), 0);
  const spots = new Set(metrics.map((m) => m.spot).filter(Boolean));
  const wellRated = metrics.filter((m) => m.rating != null && m.rating >= WELL_RATED_THRESHOLD).length;
  const early = metrics.some((m) => m.hour != null && m.hour < 8);
  const strongWind = metrics.some((m) => m.windSpeed != null && m.windSpeed >= 25);
  const marathon = metrics.some((m) => m.duration >= 7200);

  const badge = (id, label, description, icon, progress, target) => ({
    id,
    label,
    description,
    icon,
    progress: Math.min(progress, target),
    target,
    unlocked: progress >= target
  });

  return [
    badge('first', 'Première vague', 'Enregistrer une session.', 'Waves', count, 1),
    badge('regular', 'Surfeur régulier', 'Enregistrer 10 sessions.', 'Repeat', count, 10),
    badge('early-bird', 'Lève-tôt', 'Démarrer une session avant 8 h.', 'Sunrise', early ? 1 : 0, 1),
    badge('storm-rider', 'Vent fort', 'Surfer avec un vent ≥ 25 km/h.', 'Wind', strongWind ? 1 : 0, 1),
    badge('wave-collector', 'Chasseur de vagues', 'Cumuler 50 vagues.', 'Waves', waveTotal, 50),
    badge('marathon', 'Marathon', 'Tenir une session de 2 h minimum.', 'Timer', marathon ? 1 : 0, 1),
    badge('explorer', 'Explorateur', 'Surfer sur au moins 2 spots.', 'MapPin', spots.size, 2),
    badge('dedicated', 'Assidu', '10 sessions notées 4/5 ou plus.', 'Star', wellRated, 10)
  ];
}

/** Lundi 00:00 (heure locale) de la semaine contenant `ts`. */
function startOfWeek(ts) {
  const d = new Date(ts);
  const day = (d.getDay() + 6) % 7; // lundi = 0
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - day);
  return d.getTime();
}

/**
 * Objectif hebdomadaire : nombre de sessions terminées depuis lundi.
 * @param {Array<object>} sessions
 * @param {number} [target=10]
 * @returns {{target:number,count:number,progress:number,done:boolean}}
 */
export function computeWeeklyGoal(sessions, target = WEEKLY_SESSION_GOAL) {
  const t = target > 0 ? target : 1;
  const weekStart = startOfWeek(Date.now());
  const count = (sessions || []).filter((s) => {
    if (!isFinished(s)) return false;
    const ts = parseTs(s.start_time);
    return ts != null && ts >= weekStart;
  }).length;
  return { target: t, count, progress: Math.min(1, count / t), done: count >= t };
}

/**
 * Propose un passage de niveau si l'historique réel le justifie.
 * @param {Array<object>} sessions
 * @param {string} currentLevel
 * @returns {null|{from:string,to:string,wellRated:number,required:number,
 *   eligible:boolean,remaining:number}}
 */
export function suggestLevelUp(sessions, currentLevel) {
  const from = normalizeLevelKey(currentLevel);
  const idx = LEVEL_ORDER.indexOf(from);
  if (idx < 0 || idx >= LEVEL_ORDER.length - 1) return null;
  const required = WELL_RATED_FOR_LEVEL_UP;
  const wellRated = (sessions || []).filter(
    (s) => isFinished(s) && Number(s.rating) >= WELL_RATED_THRESHOLD
  ).length;
  return {
    from,
    to: LEVEL_ORDER[idx + 1],
    wellRated,
    required,
    eligible: wellRated >= required,
    remaining: Math.max(0, required - wellRated)
  };
}

/**
 * Suggestions de matériel « Ce qui t'aurait aidé ce jour-là » : matériel
 * recommandé par les règles pour les conditions ENREGISTRÉES, en excluant les
 * produits déjà présents dans le journal de la session.
 * @param {object} session session (avec `environment` et `gear`)
 * @param {{level?:string}} [options]
 * @returns {Array<{id:string,productId:string,label:string,priority:string,reason:string}>}
 */
export function helpedSuggestions(session, options = {}) {
  if (!session || !session.environment) return [];
  const conditions = conditionsFromEnvironment(session.environment);
  const have = new Set((session.gear || []).map(String));
  return evaluateGearRules(conditions, { level: options.level })
    .filter((item) => !have.has(String(item.productId)));
}
