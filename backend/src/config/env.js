/**
 * env.js — Chargement et validation des variables d'environnement.
 * Centralise toute la configuration du backend.
 */
'use strict';

const path = require('path');
const fs = require('fs');

// Charge backend/.env s'il existe (sans échouer si absent).
const dotenv = require('dotenv');
const envPath = path.resolve(__dirname, '../../.env');
if (fs.existsSync(envPath)) {
  dotenv.config({ path: envPath });
} else {
  dotenv.config();
}

const ROOT_DIR = path.resolve(__dirname, '../../..'); // racine du projet

function bool(value, fallback) {
  if (value == null || value === '') return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
}

const config = {
  env: process.env.NODE_ENV || 'development',
  isProd: (process.env.NODE_ENV || 'development') === 'production',
  port: parseInt(process.env.PORT || '4000', 10),

  jwt: {
    secret: process.env.JWT_SECRET || 'dev-secret-change-me',
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  },

  cors: {
    origin: (process.env.CORS_ORIGIN || 'http://localhost:5173')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
  },

  db: {
    file: path.isAbsolute(process.env.DB_FILE || '')
      ? process.env.DB_FILE
      : path.resolve(__dirname, '../../', process.env.DB_FILE || './database/decathlon.db')
  },

  catalog: {
    // Dossier data/ contenant products-index.json (surchargeable via CATALOG_DIR)
    dir: process.env.CATALOG_DIR
      ? path.resolve(ROOT_DIR, process.env.CATALOG_DIR)
      : path.resolve(ROOT_DIR, 'data')
  },

  ai: {
    apiUrl: process.env.AI_API_URL || '',
    apiKey: process.env.AI_API_KEY || '',
    model: process.env.AI_MODEL || 'gpt-4o-mini',
    get enabled() {
      return Boolean(process.env.AI_API_URL && process.env.AI_API_KEY);
    }
  },

  surf: {
    lat: parseFloat(process.env.DEFAULT_SURF_LAT || '43.4832'),
    lon: parseFloat(process.env.DEFAULT_SURF_LON || '-1.5586'),
    spot: process.env.DEFAULT_SURF_SPOT || 'Biarritz - Grande Plage'
  }
};

module.exports = config;
