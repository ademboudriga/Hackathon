/**
 * surfModel.js — Sessions de surf (SQLite).
 */
'use strict';

const { db } = require('../config/db');

function listByUser(userId) {
  return db.prepare('SELECT * FROM surf_sessions WHERE user_id = ? ORDER BY id DESC').all(userId);
}

function findActive(userId) {
  return db.prepare(
    "SELECT * FROM surf_sessions WHERE user_id = ? AND status IN ('active','paused') ORDER BY id DESC LIMIT 1"
  ).get(userId) || null;
}

function findById(userId, id) {
  return db.prepare('SELECT * FROM surf_sessions WHERE id = ? AND user_id = ?').get(id, userId) || null;
}

function start(userId, environmentData, spot) {
  const info = db.prepare(
    `INSERT INTO surf_sessions (user_id, start_time, status, environment_data, spot)
     VALUES (?, datetime('now'), 'active', ?, ?)`
  ).run(userId, environmentData ? JSON.stringify(environmentData) : null, spot || null);
  return findById(userId, info.lastInsertRowid);
}

/**
 * Enregistre les détails de fin de session (note, ressenti, vagues, notes,
 * matériel). Chaque champ est facultatif : seuls les champs fournis (non
 * `undefined`) sont mis à jour, les autres conservent leur valeur.
 */
function updateDetails(userId, id, details) {
  const fields = [];
  const values = [];
  const allowed = {
    rating: details.rating,
    feeling: details.feeling,
    wave_count: details.waveCount,
    notes: details.notes,
    gear: details.gear != null ? JSON.stringify(details.gear) : undefined
  };
  for (const [column, value] of Object.entries(allowed)) {
    if (value !== undefined) {
      fields.push(`${column} = ?`);
      values.push(value);
    }
  }
  if (fields.length) {
    db.prepare(
      `UPDATE surf_sessions SET ${fields.join(', ')} WHERE id = ? AND user_id = ?`
    ).run(...values, id, userId);
  }
  return findById(userId, id);
}

function setStatus(userId, id, status) {
  db.prepare('UPDATE surf_sessions SET status = ? WHERE id = ? AND user_id = ?').run(status, id, userId);
  return findById(userId, id);
}

function finish(userId, id, durationSeconds, environmentData) {
  const env = environmentData ? JSON.stringify(environmentData) : null;
  db.prepare(
    `UPDATE surf_sessions
       SET status = 'finished', end_time = datetime('now'), duration = ?,
           environment_data = COALESCE(?, environment_data)
     WHERE id = ? AND user_id = ?`
  ).run(durationSeconds, env, id, userId);
  return findById(userId, id);
}

function remove(userId, id) {
  return db.prepare('DELETE FROM surf_sessions WHERE id = ? AND user_id = ?').run(id, userId).changes;
}

function statistics(userId) {
  const row = db.prepare(
    `SELECT
       COUNT(*) AS totalSessions,
       COALESCE(SUM(CASE WHEN status='finished' THEN duration ELSE 0 END), 0) AS totalDuration,
       COALESCE(AVG(CASE WHEN status='finished' AND duration > 0 THEN duration END), 0) AS avgDuration,
       COALESCE(MAX(CASE WHEN status='finished' THEN duration END), 0) AS longest
     FROM surf_sessions WHERE user_id = ?`
  ).get(userId);

  // Évolution hebdomadaire (7 derniers jours).
  const weekly = db.prepare(
    `SELECT date(start_time) AS day,
            COUNT(*) AS sessions,
            COALESCE(SUM(CASE WHEN status='finished' THEN duration ELSE 0 END), 0) AS duration
     FROM surf_sessions
     WHERE user_id = ? AND start_time >= datetime('now', '-7 day')
     GROUP BY day ORDER BY day ASC`
  ).all(userId);

  return {
    totalSessions: row.totalSessions || 0,
    totalDuration: row.totalDuration || 0,
    averageDuration: Math.round(row.avgDuration || 0),
    longestSession: row.longest || 0,
    weekly
  };
}

module.exports = { listByUser, findActive, findById, start, updateDetails, setStatus, finish, remove, statistics };
