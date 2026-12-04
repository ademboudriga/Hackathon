/**
 * errorMessage.js — Extraction d'un message d'erreur AFFICHABLE (chaîne).
 * -----------------------------------------------------------------------------
 * FONCTION PURE, sans dépendance : garantit qu'aucun objet ne soit jamais
 * transmis à JSX (cause de l'erreur React #31 « Objects are not valid as a
 * React child »).
 *
 * Contexte : une API peut renvoyer des formes d'erreur très variées :
 *   - une chaîne                     { error: "Données invalides" }
 *   - un objet imbriqué              { error: { code, message } }   (ex. Vercel, Google)
 *   - un tableau de détails          { error: "…", details: ["champ invalide"] }
 *   - un objet AxiosError            { message, code, config, request }
 * Cette fonction normalise TOUS ces cas vers une chaîne.
 *
 * Règle de priorité : on descend récursivement dans les clés porteuses de sens
 * (`message`, `error`, `reason`, `detail`, `details`, `description`) avant de
 * retomber sur `code`, puis sur le libellé de repli.
 */

export const DEFAULT_ERROR_MESSAGE = 'Une erreur est survenue. Veuillez réessayer.';

/** Clés susceptibles de contenir un message lisible, par ordre de préférence. */
const MESSAGE_KEYS = ['message', 'error', 'reason', 'detail', 'details', 'description'];

/**
 * Convertit n'importe quelle valeur d'erreur en chaîne affichable.
 *
 * @param {unknown} value valeur brute (string, objet, tableau, Error…)
 * @param {string} [fallback] texte renvoyé si rien d'exploitable n'est trouvé
 * @returns {string} toujours une chaîne
 */
export function toErrorMessage(value, fallback = DEFAULT_ERROR_MESSAGE) {
  if (value == null) return fallback;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed || fallback;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  // Tableaux : on assemble les messages exploitables (ex. liste de champs invalides).
  if (Array.isArray(value)) {
    const parts = value.map((item) => toErrorMessage(item, '')).filter(Boolean);
    return parts.length ? parts.join(' ') : fallback;
  }

  if (typeof value === 'object') {
    for (const key of MESSAGE_KEYS) {
      if (key in value) {
        const nested = toErrorMessage(value[key], '');
        if (nested) return nested;
      }
    }
    // Dernier recours : un code technique reste plus utile qu'un message générique.
    if (typeof value.code === 'string' && value.code.trim()) return value.code.trim();
    if (typeof value.code === 'number') return `Erreur ${value.code}`;
  }

  return fallback;
}

/** Vrai si la valeur est déjà un message exploitable (chaîne non vide). */
export function isDisplayableMessage(value) {
  return typeof value === 'string' && value.trim().length > 0;
}
