/**
 * images.js — Résolution des images produits.
 * -----------------------------------------------------------------------------
 * - Les produits Decathlon ORIGINAUX exposent de véritables URL distantes :
 *   elles sont utilisées telles quelles.
 * - Les produits de DÉMONSTRATION référencent des chemins locaux (/images/...).
 *   Pour garantir une image réellement affichable (jamais d'URL cassée), on
 *   génère une illustration via le service d'images Trae à partir des données
 *   réelles du produit (nom, marque, catégorie).
 */

const IMG_SERVICE = 'https://coresg-normal.trae.ai/api/ide/v1/text_to_image';

/** Vrai si l'URL est une image distante utilisable. */
export function isRemoteImage(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url);
}

/** Construit un prompt descriptif à partir du produit. */
function buildPrompt(product, variant = '') {
  const name = product?.name || 'produit de sport Decathlon';
  const brand = product?.brand ? `, marque ${product.brand}` : '';
  const cat = product?.subCategory || product?.category || 'équipement sportif';
  const surfing = product?.productType === 'surfing_equipment';
  const scene = surfing
    ? 'sur un fond de plage et d’océan, lumière naturelle'
    : 'en studio sur fond neutre clair, éclairage produit';
  return `Photographie produit e-commerce professionnelle, ${name}${brand}, catégorie ${cat}, ${scene}${variant ? ', ' + variant : ''}, haute qualité, net, cadrage centré`;
}

/** Renvoie l'URL d'image à afficher pour un produit et un index donnés. */
export function resolveProductImage(product, index = 0) {
  if (!product) return null;
  const imgs = product.images || [];
  const candidate = imgs[index] || imgs[0];
  if (isRemoteImage(candidate)) return candidate;

  const variants = ['vue de face', 'vue de profil', 'vue de détail', 'en situation'];
  const prompt = buildPrompt(product, variants[index % variants.length]);
  const size = product?.productType === 'surfing_equipment' ? 'landscape_4_3' : 'square_hd';
  return `${IMG_SERVICE}?prompt=${encodeURIComponent(prompt)}&image_size=${size}`;
}

/** URL de secours (logo / illustration générique). */
export function fallbackImage(label = 'sport') {
  return `${IMG_SERVICE}?prompt=${encodeURIComponent(`Illustration sportive moderne, ${label}, dégradé bleu océan`)}&image_size=landscape_4_3`;
}

/** Image de héros pour la page d'accueil (surfeur dans une vague). */
export const HERO_SURF_IMAGE = `${IMG_SERVICE}?prompt=${encodeURIComponent(
  'Surfeur glissant sur une grande vague turquoise, vue dynamique depuis l’eau, éclaboussures, lumière dorée du matin, photographie sportive épique, haute résolution'
)}&image_size=landscape_16_9`;

/** Illustrations thématiques réutilisables. */
export const THEME_IMAGES = {
  surf: `${IMG_SERVICE}?prompt=${encodeURIComponent('Plage de surf au coucher du soleil, planches et océan, ambiance océanique')}&image_size=landscape_4_3`,
  ai: `${IMG_SERVICE}?prompt=${encodeURIComponent('Illustration abstraite intelligence artificielle et sport, réseau de neurones bleu océan, technologie moderne')}&image_size=landscape_4_3`,
  accessories: `${IMG_SERVICE}?prompt=${encodeURIComponent('Accessoires de sport de plage et de surf disposés élégamment, vue à plat')}&image_size=landscape_4_3`
};
