/**
 * index.js — Point d'entrée du serveur backend.
 */
'use strict';

const app = require('./app');
const config = require('./config/env');
const catalog = require('./services/catalogService');

const server = app.listen(config.port, () => {
  const index = catalog.loadIndex();
  console.log('───────────────────────────────────────────────');
  console.log('  Decathlon Smart Sport — API REST');
  console.log('───────────────────────────────────────────────');
  console.log(`  Environnement : ${config.env}`);
  console.log(`  URL           : http://localhost:${config.port}`);
  console.log(`  API           : http://localhost:${config.port}/api`);
  console.log(`  Catalogue     : ${index.products.length} produits démo + ${index.originalFiles.length} originaux`);
  console.log(`  IA (LLM)      : ${config.ai.enabled ? 'activée' : 'mode fallback (aucune clé)'}`);
  console.log('───────────────────────────────────────────────');
});

// Arrêt propre.
function shutdown() {
  console.log('\nArrêt du serveur...');
  server.close(() => process.exit(0));
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

module.exports = server;
