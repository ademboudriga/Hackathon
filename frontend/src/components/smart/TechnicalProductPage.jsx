import { SlidersHorizontal, Boxes, Ruler, Wrench, Store, ListChecks, CircleDot } from 'lucide-react';
import SmartLayout, {
  InfoSection, FunctionalitiesList, MaterialsList, DimensionsBlock,
  AvailabilityBlock, AccessoryLinks, TipList, CareGuide
} from './SmartLayout';
import SpecTable from './SpecTable';
import { SurfInfo } from './SurfProductPage';
import SizeGuide from './SizeGuide';
import SecondLifeCard from './SecondLifeCard';
import FieldContext from './FieldContext';
import ProductCompare from './ProductCompare';
import HotspotViewer from './HotspotViewer';

/** Détails sportSpecific utiles transformés en lignes clé/valeur. */
function sportRows(sportSpecific) {
  if (!sportSpecific) return [];
  const map = {
    activities: 'Activités',
    terrain: 'Terrain',
    usageConditions: "Conditions d'usage",
    practiceFrequency: 'Fréquence de pratique',
    waterActivitySupport: 'Usage aquatique',
    impactProtection: 'Protection aux chocs',
    recommendedMileage: 'Kilométrage conseillé'
  };
  return Object.entries(map)
    .map(([key, label]) => {
      const value = sportSpecific[key];
      if (value == null || value === '') return null;
      return [label, Array.isArray(value) ? value.join(', ') : String(value)];
    })
    .filter(Boolean);
}

/**
 * TechnicalProductPage — fiche d'un produit technique (vélo, chaussures,
 * combinaison technique…). Tableau de specs détaillé, matériaux, dimensions,
 * et sections conditionnelles Réparabilité / Disponibilité atelier.
 */
export default function TechnicalProductPage({ product, displayConfig }) {
  const dc = displayConfig || product.displayConfig || {};
  const specs = product.technicalSpecs || {};
  const functionalities = product.functionalities || [];
  const materials = product.materials || [];
  const dimensions = product.dimensions;
  const weight = product.weight;
  const care = product.careInstructions || [];
  const sportSpecific = product.sportSpecific || null;
  const rows = sportRows(sportSpecific);
  const usageTips = sportSpecific?.usageTips || [];

  const spareParts = (product.relatedAccessories || []).filter(
    (a) => a && a.name && /rechange|pi[eè]ce|entretien/i.test(a.relation || '')
  );
  const lifespan = specs.lifespan || specs.durability;
  const hasRepairability = dc.repairabilityInfo !== false && (spareParts.length > 0 || care.length > 0 || Boolean(lifespan));

  const hasDimensions = Boolean(dimensions) || Boolean(weight);

  return (
    <SmartLayout product={product} displayConfig={displayConfig}>
      {Object.keys(specs).length > 0 && (
        <SpecTable specs={specs} title="Caractéristiques techniques" />
      )}

      {functionalities.length > 0 && (
        <InfoSection title="Fonctionnalités" icon={SlidersHorizontal}>
          <FunctionalitiesList functionalities={functionalities} />
        </InfoSection>
      )}

      {rows.length > 0 && (
        <InfoSection title="Usage & conditions" icon={CircleDot} secondary>
          <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {rows.map(([k, v]) => (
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

      {hasRepairability && (
        <InfoSection title="Réparabilité" icon={Wrench} secondary>
          <div className="space-y-4">
            {lifespan && (
              <p className="text-sm text-deca-deep/80 dark:text-slate-300">
                <strong className="font-semibold">Durabilité : </strong>{lifespan}
              </p>
            )}
            {spareParts.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-semibold text-deca-deep dark:text-slate-100">Pièces et consommables disponibles</p>
                <AccessoryLinks accessories={spareParts} />
              </div>
            )}
            {care.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-semibold text-deca-deep dark:text-slate-100">Entretien pour prolonger la durée de vie</p>
                <CareGuide instructions={care} />
              </div>
            )}
          </div>
        </InfoSection>
      )}

      {dc.workshopAvailability !== false && (
        <InfoSection title="Disponibilité en atelier" icon={Store} secondary>
          <AvailabilityBlock product={product} />
        </InfoSection>
      )}

      {product.surfing && (
        <SurfInfo surfing={product.surfing} />
      )}

      {dc.sizeGuide !== false && product.sizes?.length > 0 && <SizeGuide product={product} />}
      {dc.repairabilityInfo !== false && <SecondLifeCard product={product} />}
      {(product.surfing || (product.sports || []).some((sport) => /surf/i.test(sport))) && (
        <FieldContext product={product} />
      )}
      <ProductCompare product={product} />
      <HotspotViewer product={product} />
    </SmartLayout>
  );
}
