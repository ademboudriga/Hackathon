/**
 * orderController.js — Commandes (SQLite).
 */
'use strict';

const orderModel = require('../models/orderModel');
const cartModel = require('../models/cartModel');
const catalog = require('../services/catalogService');
const { notFound, badRequest } = require('../utils/errors');
const asyncHandler = require('../utils/asyncHandler');

/** Enrichit une commande avec les noms de produits. */
function enrich(order) {
  const items = order.items.map((it) => {
    const product = catalog.getProductById(it.product_id);
    return {
      id: it.id,
      productId: it.product_id,
      quantity: it.quantity,
      unitPrice: it.unit_price,
      subtotal: Math.round(it.unit_price * it.quantity * 100) / 100,
      name: product ? product.name : 'Produit',
      brand: product ? product.brand : null,
      image: product && product.images[0] ? product.images[0] : null
    };
  });
  return { id: order.id, total: order.total, status: order.status, createdAt: order.created_at, items };
}

/** POST /api/orders — crée une commande à partir du panier. */
const create = asyncHandler((req, res, next) => {
  const cartItems = cartModel.listByUser(req.userId);
  if (!cartItems.length) return next(badRequest('Le panier est vide.'));

  const items = [];
  let total = 0;
  for (const it of cartItems) {
    const product = catalog.getProductById(it.product_id);
    const unitPrice = product ? (product.pricing.price ?? 0) : 0;
    total += unitPrice * it.quantity;
    items.push({ productId: it.product_id, quantity: it.quantity, unitPrice });
  }
  const order = orderModel.create(req.userId, Math.round(total * 100) / 100, items);
  cartModel.clear(req.userId);
  res.status(201).json({ order: enrich(order) });
});

/** GET /api/orders */
const list = asyncHandler((req, res) => {
  const orders = orderModel.listByUser(req.userId).map(enrich);
  res.json({ count: orders.length, orders });
});

/** GET /api/orders/:id */
const getOne = asyncHandler((req, res, next) => {
  const order = orderModel.findById(req.userId, req.params.id);
  if (!order) return next(notFound('Commande introuvable'));
  res.json({ order: enrich(order) });
});

module.exports = { create, list, getOne };
