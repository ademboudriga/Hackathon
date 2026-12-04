/**
 * db.js — Base de données SQLite (module natif node:sqlite, Node >= 22).
 * -----------------------------------------------------------------------------
 * SQLite est réservé aux DONNÉES DYNAMIQUES (utilisateurs, panier, commandes,
 * sessions de surf, favoris). Les produits restent exclusivement dans les
 * fichiers JSON du dossier data/.
 *
 * La base et les tables sont créées automatiquement au premier lancement.
 */
'use strict';

const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const config = require('./env');

// S'assure que le dossier de la base existe.
fs.mkdirSync(path.dirname(config.db.file), { recursive: true });

const db = new DatabaseSync(config.db.file);

// Bonnes pratiques SQLite.
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

/** Création automatique du schéma (idempotent). */
function createSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      name           TEXT    NOT NULL,
      email          TEXT    NOT NULL UNIQUE,
      password       TEXT    NOT NULL,
      sport_level    TEXT    DEFAULT 'débutant',
      preferred_sport TEXT   DEFAULT 'surf',
      created_at     TEXT    NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS cart (
      id             INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id        INTEGER NOT NULL,
      product_id     TEXT    NOT NULL,
      quantity       INTEGER NOT NULL DEFAULT 1,
      selected_size  TEXT,
      selected_color TEXT,
      created_at     TEXT    NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS orders (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER NOT NULL,
      total      REAL    NOT NULL DEFAULT 0,
      status     TEXT    NOT NULL DEFAULT 'en attente',
      created_at TEXT    NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id   INTEGER NOT NULL,
      product_id TEXT    NOT NULL,
      quantity   INTEGER NOT NULL DEFAULT 1,
      unit_price REAL    NOT NULL DEFAULT 0,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS surf_sessions (
      id               INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id          INTEGER NOT NULL,
      start_time       TEXT    NOT NULL DEFAULT (datetime('now')),
      end_time         TEXT,
      duration         INTEGER DEFAULT 0,
      status           TEXT    NOT NULL DEFAULT 'active',
      environment_data TEXT,
      spot             TEXT,
      rating           INTEGER,
      feeling          TEXT,
      wave_count       INTEGER,
      notes            TEXT,
      gear             TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS favorites (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER NOT NULL,
      product_id TEXT    NOT NULL,
      created_at TEXT    NOT NULL DEFAULT (datetime('now')),
      UNIQUE (user_id, product_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_cart_user ON cart(user_id);
    CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
    CREATE INDEX IF NOT EXISTS idx_surf_user ON surf_sessions(user_id);
    CREATE INDEX IF NOT EXISTS idx_fav_user ON favorites(user_id);
  `);
}

createSchema();

/**
 * Migration idempotente : ajoute les colonnes enrichies des sessions de surf
 * (note, ressenti, nombre de vagues, notes libres, matériel, spot) aux bases
 * créées avant la Phase 2. N'a aucun effet sur une base déjà à jour.
 */
function migrate() {
  const existing = new Set(
    db.prepare('PRAGMA table_info(surf_sessions)').all().map((c) => c.name)
  );
  const columns = {
    spot: 'TEXT',
    rating: 'INTEGER',
    feeling: 'TEXT',
    wave_count: 'INTEGER',
    notes: 'TEXT',
    gear: 'TEXT'
  };
  for (const [name, type] of Object.entries(columns)) {
    if (!existing.has(name)) {
      db.exec(`ALTER TABLE surf_sessions ADD COLUMN ${name} ${type}`);
    }
  }
}

migrate();

module.exports = { db, createSchema, migrate };
