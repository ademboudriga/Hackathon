/**
 * reminders.js — Planification des rappels de session — FONCTIONS PURES.
 * -----------------------------------------------------------------------------
 * Les rappels sont STRICTEMENT opt-in (l'appelant doit avoir explicitement
 * activé `enabled`). Formules :
 *   - crème solaire : rappel toutes les 2 h, UNIQUEMENT si l'indice UV est élevé
 *     (≥ 6) — aucune donnée UV = aucun rappel solaire ;
 *   - hydratation : rappel toutes les heures.
 * Le déclenchement est déterministe : un rappel est « dû » lorsque le nombre de
 * minutes écoulées est un multiple non nul de son intervalle.
 */

/** Seuil d'UV au-delà duquel le rappel solaire s'active. */
export const SUNSCREEN_UV_THRESHOLD = 6;

/** Intervalles des rappels, en minutes. */
export const REMINDER_INTERVALS = {
  sunscreen: 120,
  hydration: 60
};

/**
 * Construit le plan de rappels à partir des conditions et des préférences.
 * @param {{uvIndex?:number|null, sunscreen?:boolean, hydration?:boolean,
 *   enabled?:boolean}} opts
 * @returns {Array<{id:string,label:string,icon:string,intervalMinutes:number}>}
 */
export function buildReminderPlan(opts = {}) {
  const { uvIndex = null, sunscreen = true, hydration = true, enabled = false } = opts;
  if (!enabled) return [];
  const plan = [];
  if (sunscreen && uvIndex != null && Number(uvIndex) >= SUNSCREEN_UV_THRESHOLD) {
    plan.push({
      id: 'sunscreen',
      label: 'Renouveler la crème solaire (SPF 50+)',
      icon: 'Sun',
      intervalMinutes: REMINDER_INTERVALS.sunscreen
    });
  }
  if (hydration) {
    plan.push({
      id: 'hydration',
      label: 'Penser à vous hydrater',
      icon: 'Droplet',
      intervalMinutes: REMINDER_INTERVALS.hydration
    });
  }
  return plan;
}

/**
 * Renvoie les rappels dus pour un temps écoulé donné.
 * @param {number} elapsedSeconds secondes écoulées depuis le début de session
 * @param {Array<{id:string,intervalMinutes:number,label:string}>} plan
 * @returns {Array} sous-ensemble du plan dû à cet instant
 */
export function dueReminders(elapsedSeconds, plan = []) {
  const minutes = Math.floor(Math.max(0, Number(elapsedSeconds) || 0) / 60);
  if (minutes <= 0) return [];
  return plan.filter((r) => r.intervalMinutes > 0 && minutes % r.intervalMinutes === 0);
}
