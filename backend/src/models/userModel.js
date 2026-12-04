/**
 * userModel.js — Accès aux données utilisateurs (SQLite, requêtes préparées).
 */
'use strict';

const { db } = require('../config/db');

function create({ name, email, password, sportLevel, preferredSport }) {
  const stmt = db.prepare(
    `INSERT INTO users (name, email, password, sport_level, preferred_sport)
     VALUES (?, ?, ?, ?, ?)`
  );
  const info = stmt.run(name, email, password, sportLevel || 'débutant', preferredSport || 'surf');
  return findById(info.lastInsertRowid);
}

function findByEmail(email) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email) || null;
}

function findById(id) {
  return db.prepare('SELECT * FROM users WHERE id = ?').get(id) || null;
}

function updateProfile(id, { name, sportLevel, preferredSport }) {
  db.prepare(
    `UPDATE users SET
       name = COALESCE(?, name),
       sport_level = COALESCE(?, sport_level),
       preferred_sport = COALESCE(?, preferred_sport)
     WHERE id = ?`
  ).run(name ?? null, sportLevel ?? null, preferredSport ?? null, id);
  return findById(id);
}

/** Retire le mot de passe avant exposition. */
function toPublic(user) {
  if (!user) return null;
  const { password, ...rest } = user;
  return {
    id: rest.id,
    name: rest.name,
    email: rest.email,
    sportLevel: rest.sport_level,
    preferredSport: rest.preferred_sport,
    createdAt: rest.created_at
  };
}

module.exports = { create, findByEmail, findById, updateProfile, toPublic };
