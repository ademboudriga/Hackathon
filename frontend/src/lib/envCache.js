/**
 * envCache.js — Cache mémoire court (par défaut 10 min) pour les appels
 * d'environnement Open-Meteo relayés par l'API.
 * -----------------------------------------------------------------------------
 * Utilisé par <HourlyTimeline/> et <SpotComparator/> afin d'éviter de multiplier
 * les appels réseau lors de la comparaison de plusieurs spots (appels parallèles
 * + cache court). Purement frontend, aucun effet de bord global.
 */

const DEFAULT_TTL = 10 * 60 * 1000;
const store = new Map();

/** Construit une clé de cache stable pour un type d'appel et des paramètres. */
export function cacheKey(kind, params = {}) {
  const { lat, lon, spot } = params;
  return `${kind}|${lat ?? ''}|${lon ?? ''}|${spot ?? ''}`;
}

/**
 * Renvoie la valeur en cache si encore valide, sinon exécute `loader`.
 * @param {string} key
 * @param {() => Promise<any>} loader
 * @param {number} [ttl] durée de validité en ms
 */
export async function cachedFetch(key, loader, ttl = DEFAULT_TTL) {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && now - hit.time < ttl) return hit.value;
  const value = await loader();
  store.set(key, { time: now, value });
  return value;
}

/** Vide le cache (utile pour un rafraîchissement manuel). */
export function clearEnvCache() {
  store.clear();
}
