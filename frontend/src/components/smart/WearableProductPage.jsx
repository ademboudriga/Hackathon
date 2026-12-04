import {
  Cpu, Satellite, BatteryCharging, Activity, Droplets, Wifi, MonitorSmartphone,
  Boxes, Ruler, Leaf, ListChecks, Wrench, Store, CircleDot
} from 'lucide-react';
import SmartLayout, {
  InfoSection, FunctionalitiesList, MaterialsList, DimensionsBlock,
  CareGuide, AvailabilityBlock, AccessoryLinks, TipList
} from './SmartLayout';
import SpecTable from './SpecTable';
import SizeGuide from './SizeGuide';
import ProductCompare from './ProductCompare';
import HotspotViewer from './HotspotViewer';

/**
 * Mises en avant propres aux objets connectés : ces caractéristiques sont
 * extraites du tableau de specs pour être mises en valeur, puis retirées du
 * tableau générique afin d'éviter toute redondance.
 */
const HIGHLIGHTS = [
  { key: 'gps', label: 'Localisation', icon: Satellite },
  { key: 'batteryLife', label: 'Autonomie', icon: BatteryCharging },
  { key: 'sensors', label: 'Capteurs', icon: Activity },
  { key: 'waterResistance', label: 'Étanchéité', icon: Droplets },
  { key: 'connectivity', label: 'Connectivité', icon: Wifi },
  { key: 'display', label: 'Écran', icon: MonitorSmartphone }
];

/**
 * WearableProductPage — fiche d'un objet connecté (montre GPS…).
 * Structure orientée connectivité, autonomie et capteurs. Aucun sélecteur de
 * taille n'est imposé : il dépend uniquement de `displayConfig.sizeSelector`.
 */
export default function WearableProductPage({ product, displayConfig }) {
  const dc = displayConfig || product.displayConfig || {};
  const specs = product.technicalSpecs || {};
  const functionalities = product.functionalities || [];
  const materials = product.materials || [];
  const dimensions = product.dimensions;
  const weight = product.weight;
  const care = product.careInstructions || [];
  const symbols = product.careSymbols || [];
  const sportSpecific = product.sportSpecific || null;
  const usageTips = sportSpecific?.usageTips || [];

  const highlights = HIGHLIGHTS.filter((h) => specs[h.key] != null && specs[h.key] !== '');
  const highlightKeys = new Set(highlights.map((h) => h.key));
  const remainingSpecs = Object.fromEntries(
    Object.entries(specs).filter(([key]) => !highlightKeys.has(key))
  );

  const usageRows = [
    ['Activités', Array.isArray(sportSpecific?.activities) ? sportSpecific.activities.join(', ') : sportSpecific?.activities],
    ['Usage aquatique', sportSpecific?.waterActivitySupport],
    ['Compatibilité', specs.compatibility]
  ].filter(([, value]) => value != null && value !== '');

  const spareParts = (product.relatedAccessories || []).filter(
    (a) => a && a.name && /rechange|pi[eè]ce|bracelet|entretien|batterie/i.test(a.relation || '')
  );
  const lifespan = specs.lifespan || specs.durability;
  const hasRepairability = dc.repairabilityInfo !== false && (spareParts.length > 0 || Boolean(lifespan));

  const hasDimensions = Boolean(dimensions) || Boolean(weight);

  return (
    <SmartLayout product={product} displayConfig={displayConfig}>
      {highlights.length > 0 && (
        <InfoSection title="Capacités connectées" icon={Cpu}>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {highlights.map((h) => {
              const Icon = h.icon;
              return (
                <div key={h.key} className="rounded-2xl border border-deca-deep/10 p-4 dark:border-white/10">
                  <dt className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-deca-blue">
                    <Icon className="h-4 w-4" aria-hidden="true" /> {h.label}
                  </dt>
                  <dd className="mt-1.5 text-sm font-medium text-deca-deep dark:text-slate-100">
                    {specs[h.key]}
                  </dd>
                </div>
              );
            })}
          </dl>
        </InfoSection>
      )}

      {Object.keys(remainingSpecs).length > 0 && (
        <SpecTable specs={remainingSpecs} title="Fiche technique" />
      )}

      {functionalities.length > 0 && (
        <InfoSection title="Fonctionnalités" icon={Activity} secondary>
          <FunctionalitiesList functionalities={functionalities} />
        </InfoSection>
      )}

      {usageRows.length > 0 && (
        <InfoSection title="Usage & compatibilité" icon={CircleDot} secondary>
          <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {usageRows.map(([k, v]) => (
              <div key={k} className="rounded-xl bg-deca-foam px-3.5 py-2.5 dark:bg-white/5">
                <dt className="text-xs font-semibold uppercase tracking-wide text-deca-deep/55 dark:text-slate-400">{k}</dt>
                <dd className="text-sm font-medium text-deca-deep dark:text-slate-100">{v}</dd>
              </div>
            ))}
          </dl>
        </InfoSection>
      )}

      {(materials.length > 0 || hasDimensions) && (
        <div className="grid gap-5 lg:grid-cols-2">
          {materials.length > 0 && (
            <InfoSection title="Matériaux" icon={Boxes} secondary>
              <MaterialsList materials={materials} />
            </InfoSection>
          )}
          {hasDimensions && (
            <InfoSection title="Dimensions & poids" icon={Ruler} secondary>
              <DimensionsBlock dimensions={dimensions} weight={weight} />
            </InfoSection>
          )}
        </div>
      )}

      {usageTips.length > 0 && (
        <InfoSection title="Conseils d'usage" icon={ListChecks} secondary>
          <TipList tips={usageTips} />
        </InfoSection>
      )}

      {(care.length > 0 || symbols.length > 0) && (
        <InfoSection title="Entretien" icon={Leaf} secondary>
          <CareGuide instructions={care} symbols={symbols} />
        </InfoSection>
      )}

      {hasRepairability && (
        <InfoSection title="Réparabilité & durabilité" icon={Wrench} secondary>
          <div className="space-y-4">
            {lifespan && (
              <p className="text-sm text-deca-deep/80 dark:text-slate-300">
                <strong className="font-semibold">Durabilité : </strong>{lifespan}
              </p>
            )}
            {spareParts.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-semibold text-deca-deep dark:text-slate-100">
                  Accessoires et consommables
                </p>
                <AccessoryLinks accessories={spareParts} />
              </div>
            )}
          </div>
        </InfoSection>
      )}

      {dc.workshopAvailability !== false && (
        <InfoSection title="Disponibilité" icon={Store} secondary>
          <AvailabilityBlock product={product} />
        </InfoSection>
      )}

      {dc.sizeGuide !== false && product.sizes?.length > 0 && <SizeGuide product={product} />}
      <ProductCompare product={product} />
      <HotspotViewer product={product} />
    </SmartLayout>
  );
}
