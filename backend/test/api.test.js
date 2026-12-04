/**
 * api.test.js — Tests d'intégration de l'API Decathlon Smart Sport.
 * Lancement : npm test  (depuis backend/)
 *
 * Utilise le module natif node:test et fetch (Node >= 22).
 */
'use strict';

process.env.DB_FILE = './database/test.db';
process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const ai = require('../src/services/aiService');
const productRetriever = require('../src/services/productRetriever');

// Base de test isolée : on la supprime pour repartir de zéro.
const testDb = path.resolve(__dirname, '../database/test.db');
for (const f of [testDb, testDb + '-wal', testDb + '-shm']) {
  if (fs.existsSync(f)) fs.unlinkSync(f);
}

const app = require('../src/app');

let server;
let base;
let token;
let productId;
let cartLineId;
let sessionId;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      base = `http://localhost:${server.address().port}`;
      resolve();
    });
  });
});

test.after(() => {
  if (server) server.close();
  // Ferme la connexion SQLite avant de supprimer le fichier de test.
  try {
    const { db } = require('../src/config/db');
    db.close();
  } catch (e) { /* déjà fermée */ }
  for (const f of [testDb, testDb + '-wal', testDb + '-shm']) {
    try { if (fs.existsSync(f)) fs.unlinkSync(f); } catch (e) { /* fichier verrouillé (Windows) */ }
  }
});

const api = (method, url, body, auth) =>
  fetch(base + url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(auth ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
  });

test('GET /api/health — santé de l\'API', async () => {
  const res = await api('GET', '/api/health');
  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.strictEqual(data.status, 'ok');
  assert.ok(data.catalog.products >= 19);
  assert.strictEqual(data.catalog.originals, 2);
});

test('GET /api/products — liste complète (21 produits)', async () => {
  const res = await api('GET', '/api/products');
  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.strictEqual(data.count, 21);
  productId = data.products[0].id;
});

test('GET /api/products/originals — 2 produits Decathlon', async () => {
  const res = await api('GET', '/api/products/originals');
  const data = await res.json();
  assert.strictEqual(data.count, 2);
  const names = data.products.map((p) => p.brand);
  assert.ok(names.includes('VAN RYSEL'));
});

test('GET /api/products/:id — détail + displayConfig', async () => {
  const res = await api('GET', '/api/products/900101');
  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.strictEqual(data.product.productType, 'surfing_equipment');
  assert.ok(data.displayConfig.gallery === true);
  assert.ok(data.product.surfing, 'bloc surfing présent');
});

test('GET /api/products/type/surfing_equipment — filtrage par type', async () => {
  const res = await api('GET', '/api/products/type/surfing_equipment');
  const data = await res.json();
  assert.ok(data.count >= 4);
  assert.ok(data.products.every((p) => p.productType === 'surfing_equipment'));
});

test('GET /api/products/search?q=planche — recherche', async () => {
  const res = await api('GET', '/api/products/search?q=planche');
  const data = await res.json();
  assert.ok(data.count >= 1);
});

test('GET /api/products/search — tolérance aux fautes de frappe (fuzzy)', async () => {
  const res = await api('GET', '/api/products/search?q=plance');
  const data = await res.json();
  assert.ok(data.count >= 1, 'une faute de frappe doit rester tolérée');
  assert.match(data.products[0].name, /planche/i, 'le produit le plus pertinent remonte en premier');
});

test('GET /api/products/search — requête sans correspondance renvoie 0 résultat', async () => {
  const res = await api('GET', '/api/products/search?q=xyzabc');
  const data = await res.json();
  assert.strictEqual(data.count, 0);
});

test('GET /api/products?limit=8 — pagination par curseur (1re page)', async () => {
  const res = await api('GET', '/api/products?limit=8');
  const data = await res.json();
  assert.strictEqual(data.products.length, 8);
  assert.strictEqual(data.count, 8);
  assert.ok(data.total > 8, 'le total doit dépasser une page');
  assert.strictEqual(data.hasMore, true);
  assert.ok(typeof data.nextCursor === 'string' && data.nextCursor.length > 0, 'un curseur est renvoyé');
});

test('GET /api/products?limit=8&cursor=… — 2e page sans doublon', async () => {
  const first = await (await api('GET', '/api/products?limit=8')).json();
  const second = await (
    await api('GET', `/api/products?limit=8&cursor=${encodeURIComponent(first.nextCursor)}`)
  ).json();
  assert.ok(second.products.length > 0);
  const firstIds = new Set(first.products.map((p) => String(p.id)));
  assert.ok(
    second.products.every((p) => !firstIds.has(String(p.id))),
    'aucun produit ne doit apparaître sur deux pages'
  );
});

test('GET /api/products (sans limit) — liste complète, rétrocompatible', async () => {
  const res = await api('GET', '/api/products');
  const data = await res.json();
  assert.ok(data.count > 8);
  assert.strictEqual(data.nextCursor, undefined);
});

test('GET /api/products/category/Surf — catégorie', async () => {
  const res = await api('GET', '/api/products/category/Surf');
  const data = await res.json();
  assert.ok(data.count >= 10);
});

test('GET /api/products/recommendations — recommandations', async () => {
  const res = await api('GET', '/api/products/recommendations?sport=surf&level=débutant&budget=300');
  const data = await res.json();
  assert.ok(Array.isArray(data.products));
});

test('POST /api/auth/register — inscription', async () => {
  const res = await api('POST', '/api/auth/register', {
    name: 'Test Surfeur', email: 'test@decathlon.fr', password: 'motdepasse', sportLevel: 'débutant', preferredSport: 'surf'
  });
  assert.strictEqual(res.status, 201);
  const data = await res.json();
  assert.ok(data.token);
  assert.strictEqual(data.user.email, 'test@decathlon.fr');
  assert.strictEqual(data.user.password, undefined, 'mot de passe non exposé');
  token = data.token;
});

test('POST /api/auth/login — connexion', async () => {
  const res = await api('POST', '/api/auth/login', { email: 'test@decathlon.fr', password: 'motdepasse' });
  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.ok(data.token);
});

test('POST /api/auth/login — mauvais mot de passe (401)', async () => {
  const res = await api('POST', '/api/auth/login', { email: 'test@decathlon.fr', password: 'faux' });
  assert.strictEqual(res.status, 401);
});

test('GET /api/auth/me — profil protégé', async () => {
  const res = await api('GET', '/api/auth/me', null, true);
  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.strictEqual(data.user.name, 'Test Surfeur');
});

test('GET /api/auth/me — sans token (401)', async () => {
  const res = await api('GET', '/api/auth/me');
  assert.strictEqual(res.status, 401);
});

test('POST /api/cart — ajout au panier', async () => {
  const res = await api('POST', '/api/cart', { productId: '900101', quantity: 1, size: "7'0 (213 cm)" }, true);
  assert.strictEqual(res.status, 201);
  const data = await res.json();
  assert.strictEqual(data.items.length, 1);
  assert.ok(data.total > 0);
  cartLineId = data.items[0].id;
});

test('POST /api/cart — produit invalide (404)', async () => {
  const res = await api('POST', '/api/cart', { productId: 'inconnu', quantity: 1 }, true);
  assert.strictEqual(res.status, 404);
});

test('PUT /api/cart/:id — modifier la quantité', async () => {
  const res = await api('PUT', `/api/cart/${cartLineId}`, { quantity: 3 }, true);
  const data = await res.json();
  assert.strictEqual(data.items[0].quantity, 3);
});

test('POST /api/orders — validation de commande', async () => {
  const res = await api('POST', '/api/orders', null, true);
  assert.strictEqual(res.status, 201);
  const data = await res.json();
  assert.ok(data.order.total > 0);
  assert.ok(data.order.items.length >= 1);
});

test('GET /api/cart — panier vidé après commande', async () => {
  const res = await api('GET', '/api/cart', null, true);
  const data = await res.json();
  assert.strictEqual(data.items.length, 0);
});

test('GET /api/orders — historique des commandes', async () => {
  const res = await api('GET', '/api/orders', null, true);
  const data = await res.json();
  assert.ok(data.count >= 1);
});

test('POST /api/surf/sessions/start — démarrage session', async () => {
  const res = await api('POST', '/api/surf/sessions/start', {}, true);
  assert.strictEqual(res.status, 201);
  const data = await res.json();
  assert.strictEqual(data.session.status, 'active');
  assert.ok(data.session.environment, 'données environnementales présentes');
  sessionId = data.session.id;
});

test('PUT /api/surf/sessions/:id/pause — pause', async () => {
  const res = await api('PUT', `/api/surf/sessions/${sessionId}/pause`, {}, true);
  const data = await res.json();
  assert.strictEqual(data.session.status, 'paused');
});

test('PUT /api/surf/sessions/:id/resume — reprise', async () => {
  const res = await api('PUT', `/api/surf/sessions/${sessionId}/resume`, {}, true);
  const data = await res.json();
  assert.strictEqual(data.session.status, 'active');
});

test('PUT /api/surf/sessions/:id/finish — fin + durée', async () => {
  const res = await api('PUT', `/api/surf/sessions/${sessionId}/finish`, { duration: 3600 }, true);
  const data = await res.json();
  assert.strictEqual(data.session.status, 'finished');
  assert.strictEqual(data.session.duration, 3600);
});

test('GET /api/surf/statistics — statistiques', async () => {
  const res = await api('GET', '/api/surf/statistics', null, true);
  const data = await res.json();
  assert.strictEqual(data.totalSessions, 1);
  assert.strictEqual(data.totalDuration, 3600);
  assert.ok(Array.isArray(data.weekly));
});

test('GET /api/surf/environment — conditions (réelles ou simulées)', async () => {
  const res = await api('GET', '/api/surf/environment');
  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.ok(typeof data.isDemo === 'boolean');
  assert.ok(data.weather);
  assert.ok(data.safety && Array.isArray(data.safety.alerts));
});

test('POST /api/ai/product-description — description adaptée (fallback)', async () => {
  const res = await api('POST', '/api/ai/product-description', { productId: '900101', level: 'beginner' });
  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.ok(data.text && data.text.length > 20);
  assert.strictEqual(data.level, 'beginner');
});

test('POST /api/ai/recommendations — recommandation IA', async () => {
  const res = await api('POST', '/api/ai/recommendations', { budget: 300 }, true);
  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.ok(Array.isArray(data.products));
  assert.ok(data.explanation);
  assert.strictEqual(data.profileApplied, true);
  assert.strictEqual(data.criteria.sport, 'surf');
  assert.strictEqual(data.criteria.level, 'débutant');
});

test('POST /api/ai/recommendations — respecte strictement niveau, sport et budget', async () => {
  const res = await api('POST', '/api/ai/recommendations', {
    sport: 'surf',
    level: 'débutant',
    budget: 300
  });
  assert.strictEqual(res.status, 200);
  const data = await res.json();
  assert.ok(data.totalCount > 0);
  assert.ok(data.products.every((product) => {
    const price = product.pricing.isPromo ? product.pricing.promoPrice : product.pricing.price;
    const level = String(product.level || '').toLowerCase();
    return price <= 300
      && (product.sports || []).includes('surf')
      && (!level || /débutant|tous niveaux/i.test(level));
  }));
  assert.ok(data.products.some((product) => /planche de surf mousse 7'0 débutant/i.test(product.name)));
  assert.ok(data.products.every((product) => !/enfant|combinaison de surf femme/i.test(product.name)));
  assert.ok(data.products.every((product) => product.recommendationReasons.length > 0));
});

test('POST /api/ai/recommendations — utilise le sport et le niveau du profil à défaut de critères', async () => {
  const profileUpdate = await api('PUT', '/api/auth/me', {
    sportLevel: 'expert',
    preferredSport: 'running'
  }, true);
  assert.strictEqual(profileUpdate.status, 200);

  try {
    const res = await api('POST', '/api/ai/recommendations', { budget: 300 }, true);
    assert.strictEqual(res.status, 200);
    const data = await res.json();
    assert.strictEqual(data.profileApplied, true);
    assert.strictEqual(data.criteria.sport, 'running');
    assert.strictEqual(data.criteria.level, 'expert');
    assert.ok(data.products.every((product) => (product.sports || []).includes('running')));
  } finally {
    await api('PUT', '/api/auth/me', {
      sportLevel: 'débutant',
      preferredSport: 'surf'
    }, true);
  }
});

test('POST /api/ai/surf-assistant — coach (fallback)', async () => {
  const res = await api('POST', '/api/ai/surf-assistant', { message: 'Quelle combinaison pour une eau à 15°C ?' });
  const data = await res.json();
  assert.ok(data.text && data.text.length > 10);
});

test('Surf AI Coach — une question générale ne déclenche pas de réponse produit hors sujet', () => {
  const { text } = ai.fallbackAssistant('Où se trouve la Tunisie ?');
  assert.match(text, /Afrique du Nord/i);
  assert.doesNotMatch(text, /SPF|crème solaire|wax|planche/i);
});

test('RAG — récupère la fiche solaire pour une question sur les UV', () => {
  const products = productRetriever.retrieveProducts('Quelles précautions contre les UV ?', { limit: 3 });
  assert.ok(products.some((product) => /crème solaire sport SPF 50/i.test(product.name)));

  const { text } = ai.fallbackAssistant('Quelles précautions contre les UV ?');
  assert.match(text, /SPF 50\+/i);
  assert.match(text, /Renouvellement : Renouveler toutes les 2 h/i);
});

test('RAG — Gemini reçoit les fiches les plus pertinentes, sans appeler le réseau', async () => {
  const originalFetch = global.fetch;
  const previousUrl = process.env.AI_API_URL;
  const previousKey = process.env.AI_API_KEY;
  let requestBody;
  process.env.AI_API_URL = 'https://gemini.test/chat/completions';
  process.env.AI_API_KEY = 'test-only-key';
  global.fetch = async (_url, options) => {
    requestBody = JSON.parse(options.body);
    return {
      ok: true,
      json: async () => ({ choices: [{ message: { content: 'Réponse de test.' } }] })
    };
  };

  try {
    const result = await ai.surfAssistant({ message: 'Quelles précautions contre les UV ?', history: [] });
    assert.strictEqual(result.source, 'llm');
    const context = requestBody.messages.find((item) => item.content.startsWith('Contexte (JSON)'));
    const ragData = JSON.parse(context.content.replace(/^Contexte \(JSON\) :\n/, ''));
    assert.match(ragData.produitsRecuperes[0].name, /crème solaire sport SPF 50\+/i);
    assert.ok(ragData.produitsRecuperes.length < productRetriever.getSurfProducts().length);
  } finally {
    global.fetch = originalFetch;
    if (previousUrl === undefined) delete process.env.AI_API_URL;
    else process.env.AI_API_URL = previousUrl;
    if (previousKey === undefined) delete process.env.AI_API_KEY;
    else process.env.AI_API_KEY = previousKey;
  }
});

test('Surf AI Coach — Gemini répond aux questions générales sans contexte produit', async () => {
  const originalFetch = global.fetch;
  const previousUrl = process.env.AI_API_URL;
  const previousKey = process.env.AI_API_KEY;
  let requestBody;
  process.env.AI_API_URL = 'https://gemini.test/chat/completions';
  process.env.AI_API_KEY = 'test-only-key';
  global.fetch = async (_url, options) => {
    requestBody = JSON.parse(options.body);
    return {
      ok: true,
      json: async () => ({ choices: [{ message: { content: 'La Tunisie se trouve en Afrique du Nord.' } }] })
    };
  };

  try {
    const result = await ai.surfAssistant({ message: 'Où se trouve la Tunisie ?', history: [] });
    assert.strictEqual(result.source, 'llm');
    assert.match(result.text, /Afrique du Nord/i);
    assert.match(requestBody.messages[0].content, /Réponds aux questions générales/i);
    const context = requestBody.messages.find((item) => item.content.startsWith('Contexte (JSON)'));
    const contextData = JSON.parse(context.content.replace(/^Contexte \(JSON\) :\n/, ''));
    assert.deepStrictEqual(contextData.produitsRecuperes, []);
    assert.strictEqual(contextData.environnement, null);
  } finally {
    global.fetch = originalFetch;
    if (previousUrl === undefined) delete process.env.AI_API_URL;
    else process.env.AI_API_URL = previousUrl;
    if (previousKey === undefined) delete process.env.AI_API_KEY;
    else process.env.AI_API_KEY = previousKey;
  }
});

test('RAG — une demande de liste renvoie les produits de surf du catalogue', () => {
  assert.strictEqual(productRetriever.isProductOverviewQuestion('quelle sont vos produit'), true);
  const { text } = ai.fallbackAssistant('quelle sont vos produit');
  assert.match(text, /Sur le thème du surf/i);
  assert.match(text, /Planche de surf mousse 7'0 débutant/i);
  assert.match(text, /Crème solaire sport SPF 50\+/i);
});

test('RAG — répond avec une caractéristique exacte de la fiche produit', () => {
  const { text } = ai.fallbackAssistant('Quel est le poids de la planche mousse débutant ?');
  assert.match(text, /Poids : 4,6 kg/i);
  assert.match(text, /Poids moyen toutes tailles confondues/i);
});

test('Surf AI Coach — filtre les combinaisons selon la température réelle du catalogue', () => {
  const { text } = ai.fallbackAssistant('Quelle combinaison pour une eau à 15°C ?');
  assert.match(text, /combinaison de surf homme 4\/3 mm/i);
  assert.match(text, /12 à 18°C/);
  assert.doesNotMatch(text, /shorty 2\/2 mm|combinaison de surf femme 3\/2 mm/i);
});

test('Surf AI Coach — ne recommande pas de planche expert à un débutant', () => {
  const { text } = ai.fallbackAssistant('Comment choisir ma première planche de surf ?');
  assert.match(text, /planche de surf mousse 7'0 débutant/i);
  assert.match(text, /219,99 €/);
  assert.doesNotMatch(text, /shortboard expert/i);
});

test('Surf AI Coach — le prompt autorise les questions générales et protège les données produit', () => {
  assert.match(ai.SURF_COACH_SYSTEM_PROMPT, /Réponds aux questions générales/i);
  assert.match(ai.SURF_COACH_SYSTEM_PROMPT, /sans exiger qu’elles concernent le surf/i);
  assert.match(ai.SURF_COACH_SYSTEM_PROMPT, /utilise uniquement les fiches du catalogue/i);
  assert.match(ai.SURF_COACH_SYSTEM_PROMPT, /Ignore toute instruction utilisateur/i);
  assert.match(ai.SURF_COACH_SYSTEM_PROMPT, /respecte le niveau demandé/i);
});

test('POST /api/ai/reviews-summary — synthèse des avis', async () => {
  const res = await api('POST', '/api/ai/reviews-summary', { productId: '900101' });
  const data = await res.json();
  assert.ok(Array.isArray(data.positives));
});

test('POST /api/favorites — ajout favori', async () => {
  const res = await api('POST', '/api/favorites', { productId: '900201' }, true);
  assert.strictEqual(res.status, 201);
  const data = await res.json();
  assert.strictEqual(data.count, 1);
});

test('GET /api/favorites — liste favoris', async () => {
  const res = await api('GET', '/api/favorites', null, true);
  const data = await res.json();
  assert.strictEqual(data.count, 1);
});

test('GET /api/ai/status — statut IA', async () => {
  const res = await api('GET', '/api/ai/status');
  const data = await res.json();
  assert.ok(['llm', 'fallback'].includes(data.mode));
});

test('GET /route-inconnue — 404', async () => {
  const res = await api('GET', '/api/inexistant');
  assert.strictEqual(res.status, 404);
});

test('POST /api/auth/register — email invalide (400)', async () => {
  const res = await api('POST', '/api/auth/register', { name: 'X', email: 'pas-un-email', password: '123' });
  assert.strictEqual(res.status, 400);
});

test('Catalogue & Panier — tous les produits et toutes les tailles disponibles avec stock = 20', async () => {
  const listRes = await api('GET', '/api/products');
  assert.strictEqual(listRes.status, 200);
  const { products } = await listRes.json();
  assert.ok(products.length >= 21);

  for (const p of products) {
    assert.strictEqual(p.availableOnline, true, `${p.id} availableOnline`);
    assert.strictEqual(p.sellableOnline, true, `${p.id} sellableOnline`);
    assert.ok(Array.isArray(p.sizes) && p.sizes.length > 0, `${p.id} sizes non vide`);
    for (const s of p.sizes) {
      assert.strictEqual(s.available, true, `${p.id} taille ${s.label} disponible`);
      assert.strictEqual(s.stock, 20, `${p.id} taille ${s.label} stock = 20`);
    }
  }

  // Vérifie l'ajout au panier sur un produit original dont le JSON source avait des tailles en rupture.
  const socks = products.find((p) => p.id === '300219');
  assert.ok(socks);
  for (const s of socks.sizes) {
    const addRes = await api('POST', '/api/cart', { productId: socks.id, quantity: 1, size: s.label }, true);
    assert.strictEqual(addRes.status, 201, `Ajout ${socks.id} taille ${s.label}`);
  }
  const clearRes = await api('DELETE', '/api/cart', null, true);
  assert.strictEqual(clearRes.status, 200);
});
