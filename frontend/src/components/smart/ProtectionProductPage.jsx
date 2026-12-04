import {
  BadgeCheck, ShieldCheck, Ruler, Boxes, Leaf, ListChecks, CircleDot,
  AlertTriangle, Store, HardHat
} from 'lucide-react';
import SmartLayout, {
  InfoSection, FunctionalitiesList, MaterialsList, DimensionsBlock,
  CareGuide, AvailabilityBlock, TipList
} from './SmartLayout';
import SpecTable from './SpecTable';
import SizeGuide from './SizeGuide';
import FieldContext from './FieldContext';
import ProductCompare from './ProductCompare';
import HotspotViewer from './HotspotViewer';

/**
 * ProtectionProductPage — fiche d'un produit de protection (casque, lunettes…).
 * Structure centrée sur les normes et certifications, l'ajustement, puis les
 * conditions d'usage et de sécurité.
 */
export default function ProtectionProductPage({ product, displayConfig }) {
  const dc = displayConfig || product.displayConfig || {};
  const specs = product.technicalSpecs || {};
  const functionalities = product.functionalities || [];
  const materials = product.materials || [];
  const dimensions = product.dimensions;
  const weight = product.weight;
  const care = product.careInstructions || [];
  const symbols = product.careSymbols || [];
  const sportSpecific = product.sportSpecific || null;
  const surfing = product.surfing || null;
  const sizes = Array.isArray(product.sizes) ? product.sizes : [];

  // Normes & certifications mises en avant.
  const norms = specs.norms;
  const impact = sportSpecific?.impactProtection;
  const labTests = product.labTests;
  const protectionNote = sportSpecific?.protectionNote;
  const hasNorms = Boolean(norms) || Boolean(impact) || Boolean(labTests) || Boolean(protectionNote);

  // Caractéristiques restantes (on retire les champs repris ailleurs).
  const consumed = new Set(['norms', 'sizes', 'adjustmentSystem', 'chinStrap', 'visor']);
  const remainingSpecs = Object.fromEntries(
    Object.entries(specs).filter(([key]) => !consumed.has(key))
  );

  // Tailles & ajustement.
  const sizeRows = [
    ['Tailles disponibles', specs.sizes],
    ['Système de réglage', specs.adjustmentSystem],
    ['Maintien', specs.chinStrap],
    ['Visière', specs.visor]
  ].filter(([, value]) => value != null && value !== '');
  const hasFit = sizeRows.length > 0 || sizes.length > 0;

  // Conditions d'usage.
  const usageRows = [
    ['Activités', Array.isArray(sportSpecific?.activities) ? sportSpecific.activities.join(', ') : sportSpecific?.activities],
    ["Conditions d'usage", sportSpecific?.usageConditions],
    ['Plage de température', sportSpecific?.temperatureRange],
    ['Visibilité', sportSpecific?.visibility],
    ['Usage aquatique', sportSpecific?.waterActivitySupport]
  ].filter(([, value]) => value != null && value !== '');

  const safetyTips = [
    ...(Array.isArray(surfing?.safetyTips) ? surfing.safetyTips : []),
    ...(Array.isArray(sportSpecific?.usageTips) ? sportSpecific.usageTips : [])
  ].filter(Boolean);

  const hasDimensions = Boolean(dimensions) || Boolean(weight);

  return (
    <SmartLayout product={product} displayConfig={displayConfig}>
      {hasNorms && (
        <InfoSection title="Normes & certifications" icon={BadgeCheck}>
          <div className="space-y-4">
            {norms && (
              <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-50 p-4 dark:bg-emerald-950/30">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Conformité</p>
                  <p className="mt-0.5 text-sm font-semibold text-deca-deep dark:text-slate-100">{norms}</p>
                </div>
              </div>
            )}
            {impact && (
              <p className="text-sm text-deca-deep/80 dark:text-slate-300">
                <strong className="font-semibold">Protection : </strong>{impact}
              </p>
            )}
            {protectionNote && (
              <p className="text-sm text-deca-deep/80 dark:text-slate-300">{protectionNote}</p>
            )}
            {labTests && (
              <div className="rounded-xl bg-deca-foam p-3.5 dark:bg-white/5">
                <p className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-deca-blue">
                  <HardHat className="h-3.5 w-3.5" aria-hidden="true" /> Tests en laboratoire
                </p>
                <p className="text-sm text-deca-deep/80 dark:text-slate-300">{labTests}</p>
              </div>
            )}
          </div>
        </InfoSection>
      )}

      {Object.keys(remainingSpecs).length > 0 && (
        <SpecTable specs={remainingSpecs} title="Caractéristiques de protection" />
      )}

      {hasFit && (
        <InfoSection title="Tailles & ajustement" icon={Ruler}>
          <div className="space-y-4">
            {sizeRows.length > 0 && (
              <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {sizeRows.map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-deca-foam px-3.5 py-2.5 dark:bg-white/5">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-deca-deep/55 dark:text-slate-400">{k}</dt>
                    <dd className="text-sm font-medium text-deca-deep dark:text-slate-100">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            {sizes.length > 0 && (
              <div>
                <p className="mb-2 text-sm font-semibold text-deca-deep dark:text-slate-100">Tailles proposées</p>
                <ul className="flex flex-wrap gap-2">
                  {sizes.map((s) => (
                    <li
                      key={s.label}
                      className={`chip ${s.available === false ? 'text-deca-deep/40 line-through dark:text-slate-500' : 'text-deca-deep dark:text-slate-200'}`}
                    >
                      {s.label}
                      {s.available === false ? ' — indisponible' : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </InfoSection>
      )}

      {usageRows.length > 0 && (
        <InfoSection title="Usage & conditions" icon={CircleDot} secondary>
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

      {safetyTips.length > 0 && (
        <InfoSection title="Conseils de sécurité" icon={AlertTriangle} secondary>
          <TipList tips={safetyTips} icon={AlertTriangle} tone="amber" />
        </InfoSection>
      )}

      {functionalities.length > 0 && (
        <InfoSection title="Fonctionnalités" icon={ListChecks} secondary>
          <FunctionalitiesList functionalities={functionalities} />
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

      {(care.length > 0 || symbols.length > 0) && (
        <InfoSection title="Entretien" icon={Leaf} secondary>
          <CareGuide instructions={care} symbols={symbols} />
        </InfoSection>
      )}

      <InfoSection title="Disponibilité" icon={Store} secondary>
        <AvailabilityBlock product={product} />
      </InfoSection>

      {dc.sizeGuide !== false && sizes.length > 0 && <SizeGuide product={product} />}
      {(product.surfing || (product.sports || []).some((sport) => /surf/i.test(sport))) && (
        <FieldContext product={product} />
      )}
      <ProductCompare product={product} />
      <HotspotViewer product={product} />
    </SmartLayout>
  );
}
