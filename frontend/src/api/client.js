/**
 * client.js — Client HTTP Axios centralisé.
 * -----------------------------------------------------------------------------
 * Développement : l'URL relative `/api` passe par le proxy Vite.
 * Production    : `VITE_API_URL` doit pointer vers l'API déployée.
 *
 * Robustesse : le message d'erreur exposé aux composants (`friendlyMessage`)
 * est TOUJOURS une chaîne. Les réponses non-JSON (ex. page HTML d'un hébergeur
 * statique) sont transformées en erreur explicite : c'est la cause de l'erreur
 * React #31 « Objects are not valid as a React child » lorsque l'API renvoie
 * `{ error: { code, message } }`.
 */
import axios from 'axios';
import { toErrorMessage, DEFAULT_ERROR_MESSAGE } from '../lib/errorMessage.js';

/** URL brute fournie par Vite (build-time). Peut être vide → appels relatifs. */
const RAW_BASE_URL = import.meta.env.VITE_API_URL;

/**
 * Nettoie l'URL d'API. Tolère les erreurs de configuration fréquentes :
 *   - valeur collée avec sa clé  : « VITE_API_URL=https://api.exemple.com »
 *   - guillemets autour de la valeur
 *   - « / » finaux superflus
 * @param {unknown} raw valeur brute de import.meta.env.VITE_API_URL
 * @returns {string} URL de base normalisée (peut être vide)
 */
function sanitizeBaseUrl(raw) {
  let value = String(raw ?? '').trim().replace(/^['"]|['"]$/g, '');
  // Cas « CLÉ=https://… » : on ne conserve que la partie située après le « = ».
  if (/^[A-Za-z_][A-Za-z0-9_]*=/.test(value)) {
    value = value.slice(value.indexOf('=') + 1).trim();
  }
  return value.replace(/\/+$/, '');
}

/** URL de base normalisée. */
export const API_BASE_URL = sanitizeBaseUrl(RAW_BASE_URL);

// En production, une URL vide, locale ou mal formée rendrait l'application muette
// (page blanche ou contenu vide) pour tous les visiteurs : on le signale.
if (import.meta.env.PROD && API_BASE_URL) {
  if (/localhost|127\.0\.0\.1/i.test(API_BASE_URL)) {
    console.error(
      `[api] VITE_API_URL vaut « ${API_BASE_URL} » en production. ` +
        'Les appels échoueront chez les visiteurs : configurez l’URL publique de l’API dans les variables Vercel.'
    );
  } else if (!/^https?:\/\//i.test(API_BASE_URL)) {
    console.error(
      `[api] VITE_API_URL vaut « ${API_BASE_URL} » : ce n’est pas une URL absolue (attendu : « https://… »). ` +
        'Corrigez la valeur dans les variables d’environnement Vercel puis redéployez.'
    );
  }
}

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  headers: { 'Content-Type': 'application/json' },
  timeout: 25000
});

// Injecte le token JWT s'il existe.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('dss_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** Construit une erreur « applicative » dont friendlyMessage est une chaîne. */
function friendlyError(message, extra = {}) {
  const err = new Error(message);
  err.friendlyMessage = message;
  return Object.assign(err, extra);
}

/** Vrai si la réponse ressemble à une page HTML (donc pas une API JSON). */
function looksLikeHtml(data) {
  return typeof data === 'string' && /^\s*<(?:!doctype|html)/i.test(data);
}

// Normalise les erreurs : `friendlyMessage` est toujours une chaîne affichable.
api.interceptors.response.use(
  (res) => {
    // Certains hébergeurs statiques renvoient index.html (HTTP 200) pour une
    // route inconnue. Sans ce garde-fou, les pages tenteraient d'exploiter une
    // chaîne comme un objet et lèveraient une erreur opaque.
    if (looksLikeHtml(res.data)) {
      return Promise.reject(
        friendlyError(
          'Réponse inattendue du serveur. Vérifiez la configuration de l’API.',
          { isApiMismatch: true }
        )
      );
    }
    return res;
  },
  (error) => {
    const status = error.response?.status;
    // 1) Message renvoyé par l'API (chaîne, objet imbriqué, tableau de détails…).
    let message = toErrorMessage(error.response?.data, '');

    // 2) Sinon, message adapté à la nature de la panne.
    if (!message) {
      if (error.code === 'ECONNABORTED') {
        message = 'Le serveur met trop de temps à répondre. Réessayez.';
      } else if (!error.response) {
        message = 'Impossible de contacter le serveur. Vérifiez votre connexion.';
      } else if (status === 404) {
        message = 'Ressource introuvable.';
      } else if (status >= 500) {
        message = 'Erreur serveur. Réessayez dans un instant.';
      } else {
        message = toErrorMessage(error.message, DEFAULT_ERROR_MESSAGE);
      }
    }

    return Promise.reject(
      Object.assign(error, {
        friendlyMessage: String(message),
        status,
        isNetworkError: !error.response,
        isApiMismatch: false
      })
    );
  }
);

export default api;
