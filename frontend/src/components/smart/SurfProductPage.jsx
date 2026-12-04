import { Waves, Ruler, Boxes, Leaf, Compass, AlertTriangle, CheckCircle2, LifeBuoy } from 'lucide-react';
import SmartLayout, {
  InfoSection, MaterialsList, DimensionsBlock, CareGuide, TipList
} from './SmartLayout';
import SpecTable from './SpecTable';
import SizeGuide from './SizeGuide';
import SecondLifeCard from './SecondLifeCard';
import FieldContext from './FieldContext';
import ProductCompare from './ProductCompare';
import SessionPack from './SessionPack';
import HotspotViewer from './HotspotViewer';

/** Bloc d'informations surf (réutilisé par la fiche technique si données présentes). */
export function SurfInfo({ surfing }) {
  if (!surfing) return null;

  const surfTypes = Array.isArray(surfing.surfType) ? surfing.surfType.filter(Boolean) : [];
  const safetyTips = Array.isArray(surfing.safetyTips) ? surfing.safetyTips.filter(Boolean) : [];
  const usageTips = Array.isArray(surfing.usageTips) ? surfing.usageTips.filter(Boolean) : [];
  const recommended = Array.isArray(surfing.recommendedEquipment) ? surfing.recommendedEquipment.filter(Boolean) : [];

  const facts = [
    ['Niveau surfeur', surfing.surferLevel],
    ["Température d'eau recommandée", surfing.recommendedWaterTemperature],
    ["Conditions d'usage", surfing.usageConditions],
    ['Protection UV', surfing.uvProtection],
    ["Résistance à l'eau salée", surfing.saltWaterResistance],
    ['Durabilité', surfing.durability]
  ].filter(([, value]) => value != null && value !== '');

  const hasContent = surfTypes.length || facts.length || safetyTips.length || usageTips.length || recommended.length;
  if (!hasContent) return null;

  return (
    <section
      className="overflow-hidden rounded-2xl border border-cyan-500/20 bg-deca-foam dark:border-cyan-400/20 dark:bg-white/5"
      aria-labelledby="surf-info-title"
    >
      <header className="bg-ocean-gradient px-5 py-4 text-white">
        <div className="flex items-center gap-2">
          <Waves className="h-5 w-5" aria-hidden="true" />
          <h2 id="surf-info-title" className="text-lg font-extrabold">Programme surf</h2>
        </div>
        {surfTypes.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {surfTypes.map((t) => (
              <span key={t} className="rounded-full bg-white/20 px-2.5 py-1 text-xs font-semibold backdrop-blur">
                {t}
              </span>
            ))}
          </div>
        )}
      </header>

      <div className="space-y-5 p-5">
        {facts.length > 0 && (
          <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {facts.map(([k, v]) => (
              <div key={k} className="rounded-xl bg-white/70 px-3.5 py-2.5 dark:bg-white/5">
                <dt className="text-xs font-semibold uppercase tracking-wide text-deca-deep/55 dark:text-slate-400">{k}</dt>
                <dd className="mt-0.5 text-sm text-deca-deep dark:text-slate-100">{v}</dd>
              </div>
            ))}
          </dl>
        )}

        {safetyTips.length > 0 && (
          <div>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-amber-700 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" /> Conseils de sécurité
            </h3>
            <TipList tips={safetyTips} icon={AlertTriangle} tone="amber" />
          </div>
        )}

        {usageTips.length > 0 && (
          <div>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-cyan-700 dark:text-cyan-300">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Conseils d'usage
            </h3>
            <TipList tips={usageTips} icon={CheckCircle2} tone="cyan" />
          </div>
        )}

        {recommended.length > 0 && (
          <div>
            <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-deca-deep dark:text-slate-100">
              <LifeBuoy className="h-4 w-4 text-deca-blue" aria-hidden="true" /> Équipement recommandé
            </h3>
            <ul className="flex flex-wrap gap-2">
              {recommended.map((r) => (
                <li key={r} className="chip text-deca-deep dark:text-slate-200">{r}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * SurfProductPage — fiche d'équipement de surf (planche, combinaison…).
 * Identité océanique marquée + bloc surf dédié + conseils de sélection.
 */
export default function SurfProductPage({ product, displayConfig }) {
  const dc = displayConfig || product.displayConfig || {};
  const surfing = product.surfing || null;
  const specs = product.technicalSpecs || {};
  const materials = product.materials || [];
  const dimensions = product.dimensions;
  const weight = product.weight;
  const care = product.careInstructions || [];
  const symbols = product.careSymbols || [];
  const sizes = Array.isArray(product.sizes) ? product.sizes : [];

  const hasDimensions = Boolean(dimensions) || Boolean(weight);
  const hasMaterials = materials.length > 0 || hasDimensions;

  // Conseils de sélection construits uniquement à partir des données réelles.
  const selectionRows = [
    ['Niveau', product.level || surfing?.surferLevel],
    ['Type', Array.isArray(surfing?.surfType) ? surfing.surfType.join(', ') : null],
    ["Température d'eau", surfing?.recommendedWaterTemperature || specs.recommendedWaterTemperature],
    ['Volume', specs.volumeRange],
    ['Longueur', specs.lengthRange],
    ['Largeur', specs.width],
    ['Poids utilisateur max', specs.maxUserWeight]
  ].filter(([, value]) => value != null && value !== '');
  const hasSelection = dc.sizeGuide !== false && (selectionRows.length > 0 || sizes.length > 0);

  return (
    <SmartLayout product={product} displayConfig={displayConfig}>
      {surfing && <SurfInfo surfing={surfing} />}

      {Object.keys(specs).length > 0 && (
        <SpecTable
          specs={specs}
          title={product.subCategory ? `Caractéristiques — ${product.subCategory}` : 'Caractéristiques techniques'}
        />
      )}

      {hasMaterials && (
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

      {hasSelection && (
        <InfoSection title="Conseils de sélection" icon={Compass} secondary>
          <div className="space-y-4">
            {selectionRows.length > 0 && (
              <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {selectionRows.map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-deca-foam px-3.5 py-2.5 dark:bg-white/5">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-deca-deep/55 dark:text-slate-400">{k}</dt>
                    <dd className="text-sm font-medium text-deca-deep dark:text-slate-100">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            {sizes.length > 0 && (
              <p className="text-sm text-deca-deep/75 dark:text-slate-300">
                {sizes.length} taille(s) proposée(s) : {sizes.map((s) => s.label).filter(Boolean).join(', ')}.
              </p>
            )}
          </div>
        </InfoSection>
      )}

      {(care.length > 0 || symbols.length > 0) && (
        <InfoSection title="Entretien" icon={Leaf} secondary>
          <CareGuide instructions={care} symbols={symbols} />
        </InfoSection>
      )}

      {dc.sizeGuide !== false && sizes.length > 0 && <SizeGuide product={product} />}
      {dc.repairabilityInfo !== false && <SecondLifeCard product={product} />}
      <FieldContext product={product} />
      <ProductCompare product={product} />
      <SessionPack product={product} />
      <HotspotViewer product={product} />
    </SmartLayout>
  );
}
