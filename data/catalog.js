/**
 * catalog.js — Chargement du catalogue produits Decathlon Smart Sport
 * -----------------------------------------------------------------------------
 * Nuit de l'Info 2026 — Défi Decathlon « Description Produit Caméléon ».
 *
 * Ce module charge l'ensemble du catalogue à partir de :
 *   - data/products-index.json   (liste + chemins + métadonnées)
 *   - data/original/*.json       (2 produits Decathlon fournis, NON modifiés)
 *   - data/products/**\/*.json    (19 produits de démonstration)
 *
 * Il normalise chaque produit dans une structure commune exploitable par un
 * backend Node.js + Express (et un frontend React pour la Smart Description).
 *
 * Aucune dépendance externe — Node.js >= 14 (CommonJS).
 * Les fichiers JSON sources ne sont JAMAIS modifiés : lecture seule.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const DATA_DIR = __dirname;
const INDEX_PATH = path.join(DATA_DIR, 'products-index.json');

/** Configuration d'affichage par défaut selon le type de produit. */
const DEFAULT_DISPLAY_CONFIG = {
  simple: {
    gallery: true, sizeSelector: true, colorSelector: true, technicalSpecs: false,
    sizeGuide: false, usageTips: false, careGuide: true, compatibleAccessories: false,
    environmentalInfo: true, repairabilityInfo: false, workshopAvailability: false
  },
  technical: {
    gallery: true, sizeSelector: true, colorSelector: true, technicalSpecs: true,
    sizeGuide: true, usageTips: true, careGuide: true, compatibleAccessories: true,
    environmentalInfo: true, repairabilityInfo: true, workshopAvailability: true
  },
  surfing_equipment: {
    gallery: true, sizeSelector: true, colorSelector: true, technicalSpecs: true,
    sizeGuide: true, usageTips: true, careGuide: true, compatibleAccessories: true,
    environmentalInfo: true, repairabilityInfo: true, workshopAvailability: true
  },
  wearable: {
    gallery: true, sizeSelector: false, colorSelector: true, technicalSpecs: true,
    sizeGuide: false, usageTips: true, careGuide: true, compatibleAccessories: true,
    environmentalInfo: true, repairabilityInfo: true, workshopAvailability: true
  },
  protection: {
    gallery: true, sizeSelector: true, colorSelector: true, technicalSpecs: true,
    sizeGuide: true, usageTips: true, careGuide: true, compatibleAccessories: true,
    environmentalInfo: true, repairabilityInfo: false, workshopAvailability: false
  }
};

/** Lecture sûre d'un fichier JSON. */
function readJson(filePath) {
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw);
}

/**
 * Stock de démonstration appliqué à TOUTES les tailles de TOUS les produits.
 * -----------------------------------------------------------------------------
 * Demande produit : rendre chaque taille commandable pendant la démonstration,
 * y compris les produits d'origine dont les SKUs source sont marqués
 * indisponibles ou sans stock. La valeur ci-dessous est la quantité attribuée à
 * chaque taille (20 unités « pour le moment »). Les fichiers JSON sources ne sont
 * jamais modifiés : cette normalisation n'affecte que la sortie de l'API.
 */
const DEMO_SIZE_STOCK = 20;

/** Charge l'index du catalogue. */
function loadIndex() {
  return readJson(INDEX_PATH);
}

/** Type de produit par défaut si absent (cas des fichiers originaux). */
function inferProductType(raw, meta) {
  if (raw.productType) return raw.productType;
  if (meta && meta.productType) return meta.productType;
  return 'simple';
}

/** Aplatit availableColors ([{values:[{id,label,hexa}]}]) en liste simple. */
function flattenColors(raw) {
  if (!Array.isArray(raw.availableColors)) return [];
  const out = [];
  const seen = new Set();
  for (const group of raw.availableColors) {
    for (const v of (group.values || [])) {
      if (v && v.id != null && !seen.has(String(v.id))) {
        seen.add(String(v.id));
        out.push({ id: String(v.id), label: v.label, hexa: v.hexa });
      }
    }
  }
  return out;
}

/** Extrait la liste des tailles à partir des SKUs. */
function extractSizes(raw) {
  const sizes = [];
  const seen = new Set();
  for (const model of (raw.models || [])) {
    for (const sku of (model.skus || [])) {
      if (sku.size && !seen.has(sku.size)) {
        seen.add(sku.size);
        sizes.push({
          label: sku.size,
          skuId: sku.skuId,
          // Stock de démonstration : toutes les tailles commandables avec DEMO_SIZE_STOCK.
          stock: DEMO_SIZE_STOCK,
          available: true,
          price: sku.price,
          volume: sku.volume || null,
          weight: sku.weight || null
        });
      }
    }
  }
  if (sizes.length === 0) {
    sizes.push({
      label: 'Taille unique',
      skuId: `${raw.supermodelId}-unique`,
      stock: DEMO_SIZE_STOCK,
      available: true,
      price: null,
      volume: null,
      weight: null
    });
  }
  return sizes;
}

/** Extrait les URLs d'images (dédupliquées) de tous les modèles. */
function extractImages(raw) {
  const images = [];
  const seen = new Set();
  for (const model of (raw.models || [])) {
    const product = model.medias && model.medias.images && model.medias.images.product;
    for (const img of (product || [])) {
      if (img && img.url && !seen.has(img.url)) {
        seen.add(img.url);
        images.push(img.url);
      }
    }
  }
  return images;
}

/** Calcule un bloc pricing si absent (fichiers originaux). */
function extractPricing(raw, meta) {
  if (raw.pricing) return raw.pricing;
  const prices = [];
  for (const model of (raw.models || [])) {
    for (const sku of (model.skus || [])) {
      if (typeof sku.price === 'number') prices.push(sku.price);
    }
  }
  const min = prices.length ? Math.min(...prices) : (meta && meta.price) || null;
  const max = prices.length ? Math.max(...prices) : min;
  const promo = prices.length ? null : null;
  return { price: min, priceMin: min, priceMax: max, promoPrice: promo, isPromo: false, currency: 'EUR' };
}

/** Extrait le niveau sportif depuis structurationValues. */
function extractLevel(raw) {
  for (const sv of (raw.structurationValues || [])) {
    if ((sv.structurationTypeLabel || '').toLowerCase().includes('niveau de pratique')) {
      return sv.structurationValueLabel;
    }
  }
  if (raw.technicalSpecs && raw.technicalSpecs.skillLevel) return raw.technicalSpecs.skillLevel;
  if (raw.surfing && raw.surfing.surferLevel) return raw.surfing.surferLevel;
  return null;
}

/** Extrait les libellés de sports. */
function extractSports(raw) {
  if (Array.isArray(raw.sports)) {
    return raw.sports.map((s) => s.sportLabel || s.label || s.sportId).filter(Boolean);
  }
  return [];
}

/**
 * Normalise un produit brut (Decathlon ou démo) en structure commune.
 * Ne modifie jamais l'objet source.
 */
function normalizeProduct(raw, meta) {
  const productType = inferProductType(raw, meta);
  const pricing = extractPricing(raw, meta);
  const displayConfig = raw.displayConfig || DEFAULT_DISPLAY_CONFIG[productType] || DEFAULT_DISPLAY_CONFIG.simple;

  return {
    id: String(raw.supermodelId),
    name: raw.webLabel,
    brand: raw.brandLabel,
    category: meta ? meta.category : null,
    subCategory: meta ? meta.subCategory : null,
    productType,
    catchline: raw.catchline || null,
    description: raw.description || null,
    designedFor: raw.designedFor || null,
    pricing,
    availableOnline: true,
    sellableOnline: true,
    colors: flattenColors(raw),
    sizes: extractSizes(raw),
    images: extractImages(raw),
    technicalSpecs: raw.technicalSpecs || {},
    materials: raw.materials || [],
    dimensions: raw.dimensions || null,
    weight: raw.weightSpec || raw.communicationWeight || null,
    careInstructions: raw.careInstructions || [],
    careSymbols: raw.careSymbols || [],
    benefits: raw.productBenefits || [],
    functionalities: raw.functionalities || [],
    sports: extractSports(raw),
    level: extractLevel(raw),
    relatedAccessories: raw.relatedAccessories || [],
    surfing: raw.surfing || null,
    sportSpecific: raw.sportSpecific || null,
    aiProfiles: raw.aiProfiles || null,
    displayConfig,
    reviews: raw.reviews || null,
    climateImpactKgCO2e: raw.climateImpactKgCO2e || null,
    isDemo: meta && meta.type === 'original' ? false : raw.isDemo !== false,
    isOriginal: !!(meta && meta.type === 'original'),
    sourcePath: meta ? meta.path : null
  };
}

/** Charge et normalise un produit à partir d'un chemin relatif à data/. */
function loadProductByPath(relPath, meta) {
  const abs = path.join(DATA_DIR, relPath);
  const raw = readJson(abs);
  return normalizeProduct(raw, meta);
}

// ---------------------------------------------------------------------------
// API publique
// ---------------------------------------------------------------------------

/** Retourne tous les produits normalisés (originaux + démo). */
function getAllProducts(options) {
  const opts = options || {};
  const index = loadIndex();
  const result = [];
  if (opts.includeOriginals !== false) {
    for (const o of index.originalFiles) {
      result.push(loadProductByPath(o.path, o));
    }
  }
  for (const p of index.products) {
    result.push(loadProductByPath(p.path, p));
  }
  return result;
}

/** Retourne uniquement les 2 produits Decathlon originaux. */
function getOriginalProducts() {
  const index = loadIndex();
  return index.originalFiles.map((o) => loadProductByPath(o.path, o));
}

/** Retourne un produit par son identifiant, ou null. */
function getProductById(id) {
  return getAllProducts().find((p) => p.id === String(id)) || null;
}

/** Retourne les produits d'une catégorie (Surf, Accessoires, Autres sports). */
function getProductsByCategory(category) {
  const target = String(category).toLowerCase();
  return getAllProducts().filter(
    (p) => (p.category || '').toLowerCase() === target ||
           (p.subCategory || '').toLowerCase() === target
  );
}

/** Retourne les produits d'un type Smart Description donné. */
function getProductsByType(productType) {
  return getAllProducts().filter((p) => p.productType === productType);
}

/**
 * Recherche produits tolérante aux fautes de frappe (« fuzzy search », façon
 * Elasticsearch simplifiée, sans dépendance externe).
 * -----------------------------------------------------------------------------
 * Algorithme :
 *   1. Normalisation de la requête et des champs (minuscules, accents retirés,
 *      ponctuation → espaces) via `normalizeRecommendationText`.
 *   2. Correspondance EXACTE par sous-chaîne → pertinence maximale (score = 100 × poids du champ).
 *   3. À défaut, correspondance APPROXIMATIVE jeton par jeton via la DISTANCE DE
 *      LEVENSHTEIN, avec une marge de faute proportionnelle à la longueur du mot :
 *      1 faute jusqu'à 4 lettres, 2 jusqu'à 7, 3 au-delà.
 *   4. Chaque mot « significatif » de la requête (≥ 3 lettres) doit trouver une
 *      correspondance, sinon le produit est écarté (sémantique ET, comme un bool
 *      `must`). Les mots courts sont ignorés pour ne pas bloquer la recherche.
 * Les résultats sont triés par pertinence décroissante.
 */

/** Distance de Levenshtein : nb minimal d'insertions/suppressions/substitutions. */
function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const curr = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = curr;
  }
  return prev[b.length];
}

/** Marge de fautes tolérée selon la longueur d'un mot. */
function typoMargin(word) {
  if (word.length <= 4) return 1;
  if (word.length <= 7) return 2;
  return 3;
}

/** Similarité [0,1] entre deux jetons : exact > préfixe > approximation tolérée. */
function tokenSimilarity(queryToken, fieldToken) {
  if (queryToken === fieldToken) return 1;
  if (fieldToken.startsWith(queryToken) || queryToken.startsWith(fieldToken)) return 0.9;
  const margin = typoMargin(queryToken);
  if (Math.abs(queryToken.length - fieldToken.length) > margin) return 0;
  const distance = levenshtein(queryToken, fieldToken);
  if (distance > margin) return 0;
  return 1 - distance / Math.max(queryToken.length, fieldToken.length);
}

/** Champs indexés et leur poids pour le calcul de pertinence. */
function searchableFields(product) {
  return [
    { text: product.name, weight: 3 },
    { text: product.brand, weight: 2 },
    { text: product.subCategory, weight: 1.5 },
    { text: product.catchline, weight: 1 },
    { text: (product.sports || []).join(' '), weight: 1 }
  ];
}

/** Score de pertinence d'un produit pour une requête (0 = non pertinent). */
function searchScore(query, product) {
  const q = normalizeRecommendationText(query);
  if (!q) return 0;

  const fields = searchableFields(product).map((f) => {
    const text = normalizeRecommendationText(f.text);
    return { text, tokens: text.split(' ').filter(Boolean), weight: f.weight };
  });

  // 1) Correspondance exacte par sous-chaîne.
  for (const f of fields) {
    if (f.text.includes(q)) return 100 * f.weight;
  }

  // 2) Correspondance approximative par jeton.
  const tokens = q.split(' ').filter(Boolean);
  const significant = tokens.filter((t) => t.length >= 3);
  if (!significant.length) {
    // Requête très courte : repli sur un test de sous-chaîne permissif.
    return tokens.some((t) => fields.some((f) => f.text.includes(t))) ? 10 : 0;
  }

  let total = 0;
  for (const qt of significant) {
    let best = 0;
    for (const f of fields) {
      for (const ft of f.tokens) {
        if (ft.length < 3) continue; // ignore les mots très courts (l, de, et…)
        best = Math.max(best, tokenSimilarity(qt, ft) * f.weight);
      }
    }
    if (best === 0) return 0; // un mot sans correspondance élimine le produit
    total += best;
  }
  return (total / significant.length) * 20;
}

/** Recherche tolérante aux fautes de frappe, triée par pertinence. */
function searchProducts(query) {
  const q = String(query || '').trim();
  if (!q) return getAllProducts();
  return getAllProducts()
    .map((product) => ({ product, score: searchScore(q, product) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || String(a.product.name).localeCompare(String(b.product.name)))
    .map((entry) => entry.product);
}

/**
 * Recommandations basées STRICTEMENT sur les données du catalogue.
 * Critères : sport, niveau (débutant/intermédiaire/expert), budget max, besoins.
 */
function normalizeRecommendationText(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function recommendationLevels(value) {
  const text = normalizeRecommendationText(value);
  if (!text) return [];
  if (/tous niveaux|all levels|universel/.test(text)) return ['beginner', 'intermediate', 'expert'];

  const levels = [];
  if (/debutant|beginner|novice/.test(text)) levels.push('beginner');
  if (/intermediaire|intermediate|confirme/.test(text)) levels.push('intermediate');
  if (/expert|avance|advanced|pro/.test(text)) levels.push('expert');
  return levels;
}

function recommendationSportAliases(sport) {
  const normalized = normalizeRecommendationText(sport);
  const aliases = {
    surf: ['surf'],
    bodyboard: ['bodyboard'],
    running: ['running', 'course a pied', 'jogging'],
    velo: ['velo', 'cyclisme', 'cycling', 'vtt'],
    natation: ['natation', 'swimming']
  };
  return aliases[normalized] || [normalized];
}

function recommendationProductPrice(product) {
  const pricing = product.pricing || {};
  const promoPrice = Number(pricing.promoPrice);
  const regularPrice = Number(pricing.price);
  if (Number.isFinite(promoPrice) && promoPrice > 0
      && (pricing.isPromo || !Number.isFinite(regularPrice) || promoPrice < regularPrice)) {
    return promoPrice;
  }
  return Number.isFinite(regularPrice) && regularPrice > 0 ? regularPrice : null;
}

function recommendationNeedScore(product, needs) {
  const query = normalizeRecommendationText(needs);
  if (!query) return 0;
  const terms = [...new Set(query.split(/\s+/).filter((term) => term.length > 2))];
  const searchText = normalizeRecommendationText([
    product.name,
    product.catchline,
    product.description,
    product.designedFor,
    product.subCategory,
    product.technicalSpecs,
    product.surfing,
    product.benefits,
    product.usageTips,
    product.careGuide
  ].map((value) => typeof value === 'string' ? value : JSON.stringify(value || '')).join(' '));
  const name = normalizeRecommendationText(product.name);
  const synonymGroups = {
    debuter: ['debutant', 'novice', 'initiation', 'premiere'],
    progression: ['progresser', 'intermediaire', 'technique'],
    entretien: ['maintenance', 'rincer', 'nettoyage', 'durabilite'],
    securite: ['protection', 'casque', 'securisant'],
    froid: ['hiver', 'chaud', 'isolation', 'neoprene'],
    enfant: ['junior', 'kid', 'enfant']
  };

  return terms.reduce((score, term) => {
    const variants = [term, ...(synonymGroups[term] || [])];
    const nameMatch = variants.some((variant) => name.includes(variant));
    const contentMatch = variants.some((variant) => searchText.includes(variant));
    return score + (nameMatch ? 3 : contentMatch ? 1 : 0);
  }, 0);
}

function getRecommendations(criteria) {
  const c = criteria || {};
  const sport = normalizeRecommendationText(c.sport);
  const requestedLevels = recommendationLevels(c.level);
  const hasLevel = Boolean(normalizeRecommendationText(c.level));
  const budget = c.budget == null || c.budget === '' ? Infinity : Number(c.budget);
  if ((hasLevel && !requestedLevels.length) || Number.isNaN(budget) || budget < 0) return [];
  const sportAliases = sport ? recommendationSportAliases(sport) : [];
  const needsText = normalizeRecommendationText(c.needs);

  return getAllProducts()
    .map((product) => {
      const productSports = (product.sports || [])
        .concat([product.category, product.subCategory])
        .map(normalizeRecommendationText)
        .filter(Boolean);
      const sportMatches = !sport || sportAliases.some((alias) =>
        productSports.some((productSport) => productSport === alias || productSport.includes(alias))
      );
      if (!sportMatches) return null;

      const productLevels = recommendationLevels(product.level);
      const profileLevels = productLevels.length
        ? productLevels
        : Object.keys(product.aiProfiles || {}).flatMap(recommendationLevels);
      const levelMatches = !hasLevel || !profileLevels.length
        || profileLevels.includes(requestedLevels[0]);
      if (!levelMatches) return null;

      const productName = normalizeRecommendationText(product.name);
      const wantsChild = /\b(enfant|junior|kid)\b/.test(needsText);
      const wantsWoman = /\bfemme\b/.test(needsText);
      const wantsMan = /\bhomme\b/.test(needsText);
      const allGenders = /\bhomme et femme\b/.test(productName);
      if (/\b(enfant|junior|kid)\b/.test(productName) && !wantsChild) return null;
      if (/\bfemme\b/.test(productName) && !allGenders && !wantsWoman) return null;
      if (/\bhomme\b/.test(productName) && !allGenders && !wantsMan) return null;

      const price = recommendationProductPrice(product);
      if (Number.isFinite(budget) && (price == null || price > budget)) return null;

      let score = 0;
      if (sport) score += 8;
      if (hasLevel) score += profileLevels.includes(requestedLevels[0]) ? 5 : 1;
      if (Number.isFinite(budget)) score += 2 + (budget > 0 && price != null ? (price / budget) : 0);
      score += recommendationNeedScore(product, c.needs) * 2;

      return { product, score, price };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score
      || String(a.product.name).localeCompare(String(b.product.name)))
    .map((entry) => entry.product);
}

/** Renvoie la configuration d'affichage (Smart Description) d'un produit. */
function getDisplayConfig(product) {
  if (!product) return null;
  return product.displayConfig || DEFAULT_DISPLAY_CONFIG[product.productType] || DEFAULT_DISPLAY_CONFIG.simple;
}

// ---------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------

module.exports = {
  DATA_DIR,
  INDEX_PATH,
  DEFAULT_DISPLAY_CONFIG,
  loadIndex,
  getAllProducts,
  getOriginalProducts,
  getProductById,
  getProductsByCategory,
  getProductsByType,
  searchProducts,
  getRecommendations,
  getDisplayConfig
};

// Exécution directe (`node catalog.js`) : affiche un résumé du catalogue.
if (require.main === module) {
  const index = loadIndex();
  const all = getAllProducts();
  console.log('=== Catalogue Decathlon Smart Sport ===');
  console.log(`Version        : ${index.version} (${index.generatedAt})`);
  console.log(`Produits démo  : ${index.products.length}`);
  console.log(`Originaux      : ${index.originalFiles.length}`);
  console.log(`Total chargés  : ${all.length}`);
  const types = all.reduce((acc, p) => { acc[p.productType] = (acc[p.productType] || 0) + 1; return acc; }, {});
  console.log('Types          :', types);
  console.log('\nDétail :');
  for (const p of all) {
    console.log(`  - [${p.id}] ${p.name} — ${p.brand} — ${p.productType} — ${p.pricing.price} ${p.pricing.currency}${p.isOriginal ? ' (original)' : ''}`);
  }
}
