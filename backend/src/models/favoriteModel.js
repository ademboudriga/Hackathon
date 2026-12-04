/**
 * favoriteModel.js — Produits favoris (SQLite).
 */
'use strict';

const { db } = require('../config/db');

function listByUser(userId) {
  return db.prepare('SELECT * FROM favorites WHERE user_id = ? ORDER BY id DESC').all(userId);
}

function add(userId, productId) {
  db.prepare(
    'INSERT OR IGNORE INTO favorites (user_id, product_id) VALUES (?, ?)'
  ).run(userId, productId);
  return listByUser(userId);
}

function remove(userId, productId) {
  db.prepare('DELETE FROM favorites WHERE user_id = ? AND product_id = ?').run(userId, productId);
  return listByUser(userId);
}

function isFavorite(userId, productId) {
  return !!db.prepare('SELECT 1 FROM favorites WHERE user_id = ? AND product_id = ?').get(userId, productId);
}

module.exports = { listByUser, add, remove, isFavorite };
