import { SlidersHorizontal } from 'lucide-react';

/**
 * SpecTable — tableau clé/valeur des caractéristiques techniques.
 * Aucune donnée n'est inventée : seules les entrées réellement fournies
 * par le produit sont affichées. Si l'objet est vide, le composant ne rend rien.
 */

/** Libellés lisibles pour les clés techniques connues du catalogue. */
export const SPEC_LABELS = {
  // Planches / surf equipment
  boardType: 'Type de planche',
  lengthRange: 'Plage de longueur',
  width: 'Largeur',
  thickness: 'Épaisseur',
  volumeRange: 'Plage de volume',
  finSystem: "Système d'ailerons",
  finBox: "Boîtier d'ailerons",
  construction: 'Construction',
  deck: 'Surface / deck',
  leashIncluded: 'Leash inclus',
  maxUserWeight: 'Poids utilisateur max',
  skillLevel: 'Niveau requis',
  // Combinaisons
  wetsuitType: 'Type de combinaison',
  recommendedWaterTemperature: "Température d'eau recommandée",
  closure: 'Fermeture',
  neoprene: 'Néoprène',
  lining: 'Doublure',
  seams: 'Coutures',
  thermalProtection: 'Protection thermique',
  collar: 'Col',
  reinforcements: 'Renforts',
  // Objets connectés
  gps: 'GPS',
  batteryLife: 'Autonomie',
  waterResistance: 'Étanchéité',
  display: 'Écran',
  sensors: 'Capteurs',
  sportProfiles: 'Profils sportifs',
  connectivity: 'Connectivité',
  notifications: 'Notifications',
  compatibility: 'Compatibilité',
  charging: 'Recharge',
  // Casques / protections
  technology: 'Technologie',
  weight: 'Poids',
  ventilation: 'Ventilation',
  adjustmentSystem: 'Système de réglage',
  chinStrap: 'Mentonnier',
  padding: 'Mousses',
  norms: 'Normes',
  sizes: 'Tailles',
  visor: 'Visière',
  // Chaussures
  cushioning: 'Amorti',
  drop: 'Drop',
  weightPerShoe: 'Poids par chaussure',
  terrain: 'Terrain',
  outsole: 'Semelle extérieure',
  strideType: 'Type de foulée',
  upper: 'Tige',
  fit: 'Chaussant',
  recommendedMileage: 'Kilométrage conseillé',
  lifespan: 'Durée de vie',
  closing: 'Fermeture',
  // Lunettes
  filterCategory: 'Catégorie de filtre',
  uvProtection: 'Protection UV',
  lenses: 'Verres',
  frame: 'Cadre / monture',
  coverage: 'Couverture',
  antiFog: 'Anti-buée',
  retention: 'Maintien',
  lensWidth: 'Largeur du verre',
  bridge: 'Écart du nez',
  templeLength: 'Longueur de branche',
  interchangeableLenses: 'Verres interchangeables',
  // Générique
  transmission: 'Transmission',
  brakes: 'Freins',
  wheels: 'Roues',
  geometry: 'Géométrie',
  material: 'Matériau',
  capacity: 'Capacité',
  volume: 'Volume',
  power: 'Puissance',
  connectivityType: 'Type de connexion'
};

/** Transforme une clé camelCase / snake_case en libellé lisible. */
export function prettyKey(key) {
  if (!key) return '';
  if (SPEC_LABELS[key]) return SPEC_LABELS[key];
  const spaced = String(key)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/** Normalise une valeur en texte affichable (ou null si vide). */
function renderValue(value) {
  if (value == null) return null;
  if (Array.isArray(value)) {
    const parts = value.map((v) => (v == null ? '' : String(v))).filter(Boolean);
    return parts.length ? parts.join(', ') : null;
  }
  if (typeof value === 'object') {
    const parts = Object.entries(value)
      .map(([k, v]) => (v == null || v === '' ? null : `${prettyKey(k)} : ${v}`))
      .filter(Boolean);
    return parts.length ? parts.join(' · ') : null;
  }
  const str = String(value).trim();
  return str ? str : null;
}

export default function SpecTable({ specs, title = 'Caractéristiques techniques', className = '', bare = false }) {
  const entries = Object.entries(specs || {})
    .map(([key, value]) => [key, renderValue(value)])
    .filter(([, value]) => value != null);

  if (!entries.length) return null;

  const titleId = 'spec-table-title';

  const list = (
    <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-xl bg-deca-deep/5 sm:grid-cols-2 dark:bg-white/5">
      {entries.map(([key, value]) => (
        <div key={key} className="bg-white px-4 py-3 dark:bg-deca-navy">
          <dt className="text-xs font-semibold uppercase tracking-wide text-deca-deep/55 dark:text-slate-400">
            {prettyKey(key)}
          </dt>
          <dd className="mt-0.5 text-sm font-medium text-deca-deep dark:text-slate-100">{value}</dd>
        </div>
      ))}
    </dl>
  );

  if (bare) return list;

  return (
    <section className={`card overflow-hidden ${className}`} aria-labelledby={titleId}>
      <header className="flex items-center gap-2 border-b border-deca-deep/10 px-5 py-4 dark:border-white/10">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-deca-blue/10 text-deca-blue">
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        </span>
        <h2 id={titleId} className="text-lg font-extrabold text-deca-deep dark:text-white">
          {title}
        </h2>
      </header>
      <div className="p-3">{list}</div>
    </section>
  );
}
