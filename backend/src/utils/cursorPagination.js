/**
 * cursorPagination.js — Pagination par curseur (cursor-based / « keyset »).
 * -----------------------------------------------------------------------------
 * Le curseur est un jeton opaque (base64url) qui encode l'identifiant du DERNIER
 * élément de la page précédente. On reprend la liste déjà filtrée et triée, on
 * retrouve la position de cet identifiant, puis on renvoie les `limit` éléments
 * suivants.
 *
 * Avantages par rapport à l'offset (`?page=2`) :
 *   - stable si un élément est inséré/supprimé en amont de la page courante ;
 *   - coût constant : on ne parcourt jamais les pages précédentes ;
 *   - pas de doublon ni d'élément manqué lors d'un défilement séquentiel.
 *
 * Aucune dépendance externe. Module pur (facilement testable).
 */
'use strict';

const DEFAULT_LIMIT = 8;
const MAX_LIMIT = 100;

/** Encode l'identifiant du dernier élément en curseur opaque (base64url). */
function encodeCursor(id) {
  return Buffer.from(String(id), 'utf8').toString('base64url');
}

/** Décode un curseur opaque ; renvoie `null` si absent ou illisible. */
function decodeCursor(cursor) {
  if (!cursor) return null;
  try {
    const decoded = Buffer.from(String(cursor), 'base64url').toString('utf8');
    return decoded || null;
  } catch {
    return null;
  }
}

/** Normalise la taille de page demandée (borne [1, MAX_LIMIT], défaut 8). */
function normalizeLimit(limit) {
  const n = Number(limit);
  if (!Number.isFinite(n) || n <= 0) return DEFAULT_LIMIT;
  return Math.min(Math.floor(n), MAX_LIMIT);
}

/**
 * Renvoie une page d'éléments à partir d'un curseur.
 * @param {Array<object>} items liste complète, déjà filtrée et triée
 * @param {{cursor?: string|null, limit?: number, cursorField?: string}} [options]
 * @returns {{items: Array, nextCursor: string|null, hasMore: boolean, total: number}}
 */
function paginate(items, { cursor = null, limit = DEFAULT_LIMIT, cursorField = 'id' } = {}) {
  const list = Array.isArray(items) ? items : [];
  const size = normalizeLimit(limit);

  let start = 0;
  const key = decodeCursor(cursor);
  if (key != null) {
    const index = list.findIndex((item) => String(item && item[cursorField]) === String(key));
    // Si le curseur pointe vers un élément disparu, on repart du début.
    start = index === -1 ? 0 : index + 1;
  }

  const page = list.slice(start, start + size);
  const hasMore = start + page.length < list.length;
  const last = page.length ? page[page.length - 1] : null;
  const nextCursor = hasMore && last ? encodeCursor(last[cursorField]) : null;

  return { items: page, nextCursor, hasMore, total: list.length };
}

module.exports = { DEFAULT_LIMIT, MAX_LIMIT, encodeCursor, decodeCursor, normalizeLimit, paginate };
