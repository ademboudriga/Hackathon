/**
 * cartController.js — Panier utilisateur (SQLite).
 * Enrichit chaque ligne avec les données produit issues du catalogue JSON.
 */
'use strict';

const cartModel = require('../models/cartModel');
const catalog = require('../services/catalogService');
const { notFound, badRequest } = require('../utils/errors');
const asyncHandler = require('../utils/asyncHandler');

/** Enrichit les lignes du panier avec le produit + le sous-total. */
function enrich(items) {
  let total = 0;
  const lines = items.map((it) => {
    const product = catalog.getProductById(it.product_id);
    const unitPrice = product ? (product.pricing.price ?? 0) : 0;
    const subtotal = unitPrice * it.quantity;
    total += subtotal;
    return {
      id: it.id,
      productId: it.product_id,
      quantity: it.quantity,
      selectedSize: it.selected_size,
      selectedColor: it.selected_color,
      unitPrice,
      subtotal: Math.round(subtotal * 100) / 100,
      name: product ? product.name : 'Produit indisponible',
      brand: product ? product.brand : null,
      image: product && product.images[0] ? product.images[0] : null,
      available: !!product
    };
  });
  return { items: lines, total: Math.round(total * 100) / 100, count: lines.reduce((n, l) => n + l.quantity, 0) };
}

/** GET /api/cart */
const get = asyncHandler((req, res) => {
  res.json(enrich(cartModel.listByUser(req.userId)));
});

/** POST /api/cart */
const add = asyncHandler((req, res, next) => {
  const { productId, quantity, size, color } = req.body;
  const product = catalog.getProductById(productId);
  if (!product) return next(notFound('Produit introuvable'));
  // Contrôle de disponibilité côté backend.
  if (!product.availableOnline && product.sellableOnline === false) {
    return next(badRequest('Ce produit n\'est pas disponible en ligne.'));
  }
  // Contrôle de la taille choisie si un sélecteur de taille existe.
  if (size && product.sizes.length && !product.sizes.some((s) => s.label === size)) {
    return next(badRequest('Taille non disponible pour ce produit.'));
  }
  cartModel.add(req.userId, { productId, quantity, size, color });
  res.status(201).json(enrich(cartModel.listByUser(req.userId)));
});

/** PUT /api/cart/:id */
const update = asyncHandler((req, res, next) => {
  const quantity = Number(req.body.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
    return next(badRequest('Quantité invalide (1 à 99).'));
  }
  if (!cartModel.findItem(req.userId, req.params.id)) return next(notFound('Ligne de panier introuvable'));
  cartModel.updateQuantity(req.userId, req.params.id, quantity);
  res.json(enrich(cartModel.listByUser(req.userId)));
});

/** DELETE /api/cart/:id */
const remove = asyncHandler((req, res, next) => {
  const changes = cartModel.remove(req.userId, req.params.id);
  if (!changes) return next(notFound('Ligne de panier introuvable'));
  res.json(enrich(cartModel.listByUser(req.userId)));
});

/** DELETE /api/cart — vide le panier. */
const clear = asyncHandler((req, res) => {
  cartModel.clear(req.userId);
  res.json(enrich([]));
});

module.exports = { get, add, update, remove, clear, enrich };
