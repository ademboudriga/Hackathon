/**
 * orderModel.js — Commandes et lignes de commande (SQLite).
 */
'use strict';

const { db } = require('../config/db');

function listByUser(userId) {
  const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').all(userId);
  return orders.map((o) => ({ ...o, items: listItems(o.id) }));
}

function findById(userId, id) {
  const order = db.prepare('SELECT * FROM orders WHERE id = ? AND user_id = ?').get(id, userId);
  if (!order) return null;
  return { ...order, items: listItems(order.id) };
}

function listItems(orderId) {
  return db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(orderId);
}

function create(userId, total, items) {
  const info = db.prepare('INSERT INTO orders (user_id, total, status) VALUES (?, ?, ?)')
    .run(userId, total, 'en attente');
  const orderId = info.lastInsertRowid;
  const stmt = db.prepare(
    'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)'
  );
  for (const it of items) {
    stmt.run(orderId, it.productId, it.quantity, it.unitPrice);
  }
  return findById(userId, orderId);
}

module.exports = { listByUser, findById, create };
