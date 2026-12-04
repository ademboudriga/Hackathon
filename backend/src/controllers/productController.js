/**
 * productController.js — Endpoints du catalogue produits (JSON).
 */
'use strict';

const catalog = require('../services/catalogService');
const { notFound } = require('../utils/errors');
const { paginate } = require('../utils/cursorPagination');

const asyncHandler = require('../utils/asyncHandler');

/** Vrai si le niveau du produit correspond au filtre sélectionné. */
function matchLevel(productLevel, selected) {
  const l = String(productLevel || '').toLowerCase();
  if (!l) return false;
  if (selected === 'débutant') return l.includes('déb') || l.includes('deb') || l.includes('beginner');
  if (selected === 'intermédiaire') return l.includes('inter') || l.includes('confirm');
  if (selected === 'expert') return l.includes('expert') || l.includes('avanc') || l.includes('advanc');
  return true;
}

/** Applique les filtres communs (sport, niveau, prix) et le tri à une liste. */
function applyFiltersAndSort(products, { sport, level, minPrice, maxPrice, sort }) {
  let list = products;

  if (sport === 'autres') {
    // « Autres sports » : tout SAUF le surf.
    list = list.filter((p) => !(p.sports || []).some((s) => String(s).toLowerCase().includes('surf')));
  } else if (sport) {
    list = list.filter((p) => (p.sports || []).some((s) => String(s).toLowerCase().includes(String(sport).toLowerCase())));
  }

  if (level) list = list.filter((p) => matchLevel(p.level, level));
  if (minPrice) list = list.filter((p) => (p.pricing.price ?? 0) >= Number(minPrice));
  if (maxPrice) list = list.filter((p) => (p.pricing.price ?? Infinity) <= Number(maxPrice));

  if (sort === 'price-asc') list.sort((a, b) => (a.pricing.price ?? 0) - (b.pricing.price ?? 0));
  else if (sort === 'price-desc') list.sort((a, b) => (b.pricing.price ?? 0) - (a.pricing.price ?? 0));
  else if (sort === 'name-asc') list.sort((a, b) => String(a.name).localeCompare(String(b.name)));
  else if (sort === 'name-desc') list.sort((a, b) => String(b.name).localeCompare(String(a.name)));

  return list;
}

/**
 * GET /api/products — liste + filtres optionnels (sport, niveau, type, prix, tri).
 * Pagination par curseur ACTIVÉE dès que `limit` est fourni :
 *   ?limit=10            → première page (10 éléments) + `nextCursor`
 *   ?limit=10&cursor=... → page suivante
 * Sans `limit`, la réponse reste la liste complète (rétrocompatible).
 */
const list = asyncHandler((req, res) => {
  const { category, type, q, sport, level, maxPrice, minPrice, sort, cursor, limit } = req.query;
  let products;
  if (q) products = catalog.searchProducts(q);
  else if (category) products = catalog.getProductsByCategory(category);
  else if (type) products = catalog.getProductsByType(type);
  else products = catalog.getAllProducts();

  products = applyFiltersAndSort(products, { sport, level, minPrice, maxPrice, sort });

  if (limit != null && limit !== '') {
    const page = paginate(products, { cursor, limit });
    return res.json({
      count: page.items.length,
      total: page.total,
      products: page.items,
      nextCursor: page.nextCursor,
      hasMore: page.hasMore
    });
  }

  res.json({ count: products.length, products });
});

/** GET /api/products/:id */
const getOne = asyncHandler((req, res, next) => {
  const product = catalog.getProductById(req.params.id);
  if (!product) return next(notFound('Produit introuvable'));
  res.json({
    product,
    displayConfig: catalog.getDisplayConfig(product)
  });
});

/** GET /api/products/category/:category */
const byCategory = asyncHandler((req, res) => {
  const products = catalog.getProductsByCategory(req.params.category);
  res.json({ count: products.length, category: req.params.category, products });
});

/** GET /api/products/search?q=...&limit=10&cursor=... (pagination par curseur optionnelle). */
const search = asyncHandler((req, res) => {
  const { q, cursor, limit } = req.query;
  const products = catalog.searchProducts(q || '');

  if (limit != null && limit !== '') {
    const page = paginate(products, { cursor, limit });
    return res.json({
      count: page.items.length,
      total: page.total,
      query: q || '',
      products: page.items,
      nextCursor: page.nextCursor,
      hasMore: page.hasMore
    });
  }

  res.json({ count: products.length, query: q || '', products });
});

/** GET /api/products/recommendations?sport=&level=&budget=&needs= */
const recommendations = asyncHandler((req, res) => {
  const { sport, level, budget, needs } = req.query;
  const criteria = {
    sport,
    level,
    needs,
    budget: budget != null && budget !== '' ? Number(budget) : undefined
  };
  const products = catalog.getRecommendations(criteria);
  res.json({ count: products.length, criteria, products });
});

/** GET /api/products/type/:type — produits par type Smart Description. */
const byType = asyncHandler((req, res) => {
  const products = catalog.getProductsByType(req.params.type);
  res.json({ count: products.length, productType: req.params.type, products });
});

/** GET /api/products/originals — les 2 produits Decathlon originaux. */
const originals = asyncHandler((req, res) => {
  const products = catalog.getOriginalProducts();
  res.json({ count: products.length, products });
});

/** GET /api/products/meta/types — libellés des types + répartition. */
const metaTypes = asyncHandler((req, res) => {
  const all = catalog.getAllProducts();
  const counts = all.reduce((acc, p) => { acc[p.productType] = (acc[p.productType] || 0) + 1; return acc; }, {});
  res.json({ types: catalog.PRODUCT_TYPE_LABELS, counts, total: all.length });
});

module.exports = { list, getOne, byCategory, search, recommendations, byType, originals, metaTypes };
