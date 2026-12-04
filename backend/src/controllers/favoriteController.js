/**
 * favoriteController.js — Produits favoris (SQLite) pour le dashboard.
 */
'use strict';

const favoriteModel = require('../models/favoriteModel');
const catalog = require('../services/catalogService');
const { notFound } = require('../utils/errors');
const asyncHandler = require('../utils/asyncHandler');

function enrich(rows) {
  return rows.map((r) => {
    const p = catalog.getProductById(r.product_id);
    return {
      id: r.id,
      productId: r.product_id,
      createdAt: r.created_at,
      name: p ? p.name : 'Produit',
      brand: p ? p.brand : null,
      price: p ? p.pricing.price : null,
      image: p && p.images[0] ? p.images[0] : null,
      productType: p ? p.productType : null
    };
  });
}

/** GET /api/favorites */
const list = asyncHandler((req, res) => {
  const rows = favoriteModel.listByUser(req.userId);
  res.json({ count: rows.length, favorites: enrich(rows) });
});

/** POST /api/favorites { productId } */
const add = asyncHandler((req, res, next) => {
  const { productId } = req.body || {};
  if (!productId) return next(notFound('productId requis'));
  if (!catalog.getProductById(productId)) return next(notFound('Produit introuvable'));
  const rows = favoriteModel.add(req.userId, String(productId));
  res.status(201).json({ count: rows.length, favorites: enrich(rows) });
});

/** DELETE /api/favorites/:productId */
const remove = asyncHandler((req, res) => {
  const rows = favoriteModel.remove(req.userId, String(req.params.productId));
  res.json({ count: rows.length, favorites: enrich(rows) });
});

module.exports = { list, add, remove };
