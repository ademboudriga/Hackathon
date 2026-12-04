/**
 * Recherche locale de fiches produits pour le RAG du Surf AI Coach.
 * Les documents sont construits depuis le catalogue source, sans dépendance externe.
 */
'use strict';

const catalog = require('./catalogService');

const STOP_WORDS = new Set([
  'alors', 'avec', 'comment', 'dans', 'des', 'est', 'et', 'je', 'la', 'le', 'les',
  'ma', 'mes', 'mon', 'ou', 'par', 'pour', 'quelle', 'quelles', 'quel', 'quels',
  'que', 'qui', 'sur', 'un', 'une', 'vos', 'vous', 'sont', 'son', 'sa', 'du',
  'de', 'd', 'au', 'aux', 'ce', 'cette', 'ces', 'en', 'à'
]);

const SYNONYMS = {
  board: ['planche', 'surfboard'],
  combinaison: ['wetsuit', 'neoprene'],
  debutant: ['novice', 'premiere', 'initiation'],
  entretien: ['nettoyage', 'rincer', 'durabilite'],
  prix: ['tarif', 'cout', 'combien'],
  protection: ['securite', 'uv', 'solaire'],
  solaire: ['uv', 'creme', 'spf'],
  uv: ['solaire', 'creme', 'spf', 'protection'],
  spf: ['uv', 'solaire', 'creme'],
  creme: ['solaire', 'uv', 'spf'],
  taille: ['dimension', 'longueur', 'volume'],
  vague: ['houle', 'conditions', 'spot']
};

let cachedProducts;
let cachedDocuments;

function normalize(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’]/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function tokenize(value) {
  return normalize(value)
    .split(/\s+/)
    .filter((term) => term.length > 1 && !STOP_WORDS.has(term))
    .map((term) => term.endsWith('s') && term.length > 4 ? term.slice(0, -1) : term);
}

function getSurfProducts() {
  if (!cachedProducts) {
    cachedProducts = catalog.getAllProducts().filter(
      (product) => product.category === 'Surf'
        || (product.sports || []).some((sport) => /surf|bodyboard/i.test(sport))
    );
  }
  return cachedProducts;
}

function productDocument(product) {
  const facts = [
    product.name,
    product.brand,
    product.category,
    product.subCategory,
    product.level,
    product.designedFor,
    product.catchline,
    product.description,
    product.technicalSpecs,
    product.dimensions,
    product.weightSpec,
    product.weight,
    product.materials,
    product.surfing,
    product.benefits,
    product.functionalities,
    product.usageTips,
    product.careGuide,
    product.relatedAccessories,
    product.pricing
  ];
  return facts.map((fact) => typeof fact === 'string' ? fact : JSON.stringify(fact || '')).join(' ');
}

function isProductOverviewQuestion(query) {
  const q = normalize(query);
  const asksForList = /\b(quel|quelle|quels|quelles|liste|catalogue|propose|proposez|offre|offrez|vend|vendez|disponible|avez)\b/.test(q);
  const mentionsProducts = /\b(produit|article|equipement|materiel|catalogue)\b/.test(q);
  return (asksForList && mentionsProducts) || /\b(vos produits|liste des produits|catalogue surf)\b/.test(q);
}

function queryTerms(query, history) {
  const recentHistory = (Array.isArray(history) ? history : [])
    .slice(-4)
    .map((item) => String(item?.content || '').slice(0, 400))
    .join(' ');
  const terms = new Set(tokenize(`${query} ${recentHistory}`));
  for (const term of Array.from(terms)) {
    for (const synonym of SYNONYMS[term] || []) {
      terms.add(normalize(synonym));
    }
  }
  return Array.from(terms);
}

function getIndex() {
  if (cachedDocuments) return cachedDocuments;
  const products = getSurfProducts();
  const documents = products.map((product) => {
    const tokens = tokenize(productDocument(product));
    const frequencies = new Map();
    for (const token of tokens) frequencies.set(token, (frequencies.get(token) || 0) + 1);
    return { product, tokens, frequencies };
  });
  const documentFrequencies = new Map();
  for (const doc of documents) {
    for (const term of doc.frequencies.keys()) {
      documentFrequencies.set(term, (documentFrequencies.get(term) || 0) + 1);
    }
  }
  const averageLength = documents.reduce((sum, doc) => sum + doc.tokens.length, 0) / Math.max(documents.length, 1);
  cachedDocuments = { documents, documentFrequencies, averageLength };
  return cachedDocuments;
}

function retrieveProducts(query, { history = [], limit = 4 } = {}) {
  const products = getSurfProducts();
  if (isProductOverviewQuestion(query)) return products;

  const terms = queryTerms(query, history);
  if (!terms.length) return [];
  const normalizedQuery = normalize(query);
  const wantsSunProtection = /\b(uv|spf|solaire|creme)\b/.test(normalizedQuery);
  const wantsBoard = /\b(planche|board|surfboard)\b/.test(normalizedQuery);
  const wantsWetsuit = /\b(combinaison|wetsuit|neoprene)\b/.test(normalizedQuery);
  const wantsBeginner = /\b(debutant|premier|premiere|novice|initiation)\b/.test(normalizedQuery);
  const wantsExpert = /\b(expert|confirme|avance)\b/.test(normalizedQuery);

  const { documents, documentFrequencies, averageLength } = getIndex();
  const scores = documents.map((doc) => {
    let score = 0;
    for (const term of terms) {
      const frequency = doc.frequencies.get(term) || 0;
      if (!frequency) continue;
      const documentFrequency = documentFrequencies.get(term) || 0;
      const inverseFrequency = Math.log(1 + (documents.length - documentFrequency + 0.5) / (documentFrequency + 0.5));
      const lengthNorm = frequency + 1.5 * (1 - 0.75 + 0.75 * doc.tokens.length / Math.max(averageLength, 1));
      score += inverseFrequency * (frequency * 2.5) / lengthNorm;
      if (tokenize(doc.product.name).includes(term)) score += inverseFrequency * 1.5;
    }
    if (wantsSunProtection && /crème solaire|spf/i.test(doc.product.name)) score += 2;
    if (wantsBoard && /planche/i.test(doc.product.name)) score += 1.5;
    if (wantsWetsuit && /combinaison/i.test(doc.product.name)) score += 1.5;
    return { product: doc.product, score };
  });

  let candidates = scores.filter((entry) => entry.score > 0);
  if (wantsSunProtection) {
    candidates = candidates.filter((entry) => /crème solaire|spf/i.test(entry.product.name));
  } else if (wantsWetsuit) {
    candidates = candidates.filter((entry) => /combinaison/i.test(entry.product.name));
  } else if (wantsBoard) {
    candidates = candidates.filter((entry) => /planche/i.test(entry.product.name));
  }
  if (wantsBeginner && wantsBoard) {
    candidates = candidates.filter((entry) => /\b(debutant|beginner)\b/.test(normalize(
      `${entry.product.level || ''} ${entry.product.surfing?.surferLevel || ''} ${entry.product.technicalSpecs?.skillLevel || ''}`
    )));
  } else if (wantsExpert && wantsBoard) {
    candidates = candidates.filter((entry) => /\b(expert|avance|confirme)\b/.test(normalize(
      `${entry.product.level || ''} ${entry.product.surfing?.surferLevel || ''} ${entry.product.technicalSpecs?.skillLevel || ''}`
    )));
  }
  if (!candidates.length) candidates = scores.filter((entry) => entry.score > 0);
  const bestScore = Math.max(0, ...candidates.map((entry) => entry.score));
  return candidates
    .filter((entry) => entry.score >= bestScore * 0.5)
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(1, limit))
    .map((entry) => entry.product);
}

module.exports = {
  getSurfProducts,
  isProductOverviewQuestion,
  retrieveProducts
};
