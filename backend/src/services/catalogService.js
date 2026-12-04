/**
 * catalogService.js — Passerelle vers le catalogue JSON (data/).
 * -----------------------------------------------------------------------------
 * Réutilise intégralement le module data/catalog.js fourni avec le catalogue.
 * Les produits restent dans les fichiers JSON : aucune donnée produit en base.
 */
'use strict';

const path = require('path');
const fs = require('fs');
const config = require('../config/env');

const catalogPath = path.join(config.catalog.dir, 'catalog.js');
if (!fs.existsSync(catalogPath)) {
  throw new Error(`Module catalogue introuvable : ${catalogPath}`);
}

const catalog = require(catalogPath);

/** Met en forme un produit pour l'API (ajoute quelques libellés utiles). */
function formatProduct(p) {
  if (!p) return null;
  return {
    ...p,
    productTypeLabel: PRODUCT_TYPE_LABELS[p.productType] || p.productType,
    priceLabel: p.pricing && p.pricing.price != null
      ? `${p.pricing.price.toFixed(2)} €`
      : null
  };
}

const PRODUCT_TYPE_LABELS = {
  simple: 'Produit simple',
  technical: 'Produit technique',
  surfing_equipment: 'Équipement de surf',
  wearable: 'Objet connecté',
  protection: 'Protection'
};

module.exports = {
  PRODUCT_TYPE_LABELS,
  raw: catalog,
  loadIndex: catalog.loadIndex,
  getAllProducts: (opts) => catalog.getAllProducts(opts).map(formatProduct),
  getOriginalProducts: () => catalog.getOriginalProducts().map(formatProduct),
  getProductById: (id) => formatProduct(catalog.getProductById(id)),
  getProductsByCategory: (c) => catalog.getProductsByCategory(c).map(formatProduct),
  getProductsByType: (t) => catalog.getProductsByType(t).map(formatProduct),
  searchProducts: (q) => catalog.searchProducts(q).map(formatProduct),
  getRecommendations: (criteria) => catalog.getRecommendations(criteria).map(formatProduct),
  getDisplayConfig: catalog.getDisplayConfig
};
