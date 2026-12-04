/**
 * cartModel.js — Panier persistant (SQLite).
 */
'use strict';

const { db } = require('../config/db');

function listByUser(userId) {
  return db.prepare('SELECT * FROM cart WHERE user_id = ? ORDER BY id DESC').all(userId);
}

function findItem(userId, id) {
  return db.prepare('SELECT * FROM cart WHERE id = ? AND user_id = ?').get(id, userId) || null;
}

function findMatching(userId, productId, size, color) {
  return db.prepare(
    `SELECT * FROM cart
     WHERE user_id = ? AND product_id = ?
       AND COALESCE(selected_size,'') = COALESCE(?,'')
       AND COALESCE(selected_color,'') = COALESCE(?,'')`
  ).get(userId, productId, size ?? null, color ?? null) || null;
}

function add(userId, { productId, quantity, size, color }) {
  const existing = findMatching(userId, productId, size, color);
  if (existing) {
    db.prepare('UPDATE cart SET quantity = quantity + ? WHERE id = ?').run(quantity, existing.id);
    return findItem(userId, existing.id);
  }
  const info = db.prepare(
    `INSERT INTO cart (user_id, product_id, quantity, selected_size, selected_color)
     VALUES (?, ?, ?, ?, ?)`
  ).run(userId, productId, quantity, size ?? null, color ?? null);
  return findItem(userId, info.lastInsertRowid);
}

function updateQuantity(userId, id, quantity) {
  db.prepare('UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?').run(quantity, id, userId);
  return findItem(userId, id);
}

function remove(userId, id) {
  return db.prepare('DELETE FROM cart WHERE id = ? AND user_id = ?').run(id, userId).changes;
}

function clear(userId) {
  return db.prepare('DELETE FROM cart WHERE user_id = ?').run(userId).changes;
}

module.exports = { listByUser, findItem, add, updateQuantity, remove, clear };
