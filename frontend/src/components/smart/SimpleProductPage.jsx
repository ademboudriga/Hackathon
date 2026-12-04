import { Ruler, Leaf, PackageCheck, ListChecks } from 'lucide-react';
import SmartLayout, {
  InfoSection, FunctionalitiesList, MaterialsList, CareGuide,
  DimensionsBlock, AvailabilityBlock, TipList
} from './SmartLayout';
import SizeGuide from './SizeGuide';
import ProductCompare from './ProductCompare';
import HotspotViewer from './HotspotViewer';
import SpecTable from './SpecTable';

/**
 * SimpleProductPage — fiche d'un produit simple (chaussettes, poncho, gants…).
 * Structure : caractéristiques, composition & entretien, disponibilité.
 */
export default function SimpleProductPage({ product, displayConfig }) {
  const dc = displayConfig || product.displayConfig || {};
  const specs = product.technicalSpecs || {};
  const showSpecs = dc.technicalSpecs !== false;
  const functionalities = product.functionalities || [];
  const materials = product.materials || [];
  const care = product.careInstructions || [];
  const symbols = product.careSymbols || [];
  const dimensions = product.dimensions;
  const weight = product.weight;
  const usageTips = product.sportSpecific?.usageTips || [];

  const hasDimensions = Boolean(dimensions) || Boolean(weight);
  const hasCharacteristics = (showSpecs && Object.keys(specs).length > 0) || functionalities.length > 0 || hasDimensions;
  const hasComposition = materials.length > 0 || care.length > 0 || symbols.length > 0;

  return (
    <SmartLayout product={product} displayConfig={displayConfig}>
      {hasCharacteristics && (
        <InfoSection title="Caractéristiques" icon={Ruler}>
          <div className="space-y-5">
            {showSpecs && <SpecTable specs={specs} bare />}
            <FunctionalitiesList functionalities={functionalities} />
            {hasDimensions && <DimensionsBlock dimensions={dimensions} weight={weight} />}
          </div>
        </InfoSection>
      )}

      {hasComposition && (
        <InfoSection title="Composition & entretien" icon={Leaf} secondary>
          <div className="space-y-5">
            <MaterialsList materials={materials} />
            <CareGuide instructions={care} symbols={symbols} />
          </div>
        </InfoSection>
      )}

      {usageTips.length > 0 && (
        <InfoSection title="Conseils d'usage" icon={ListChecks} secondary>
          <TipList tips={usageTips} />
        </InfoSection>
      )}

      <InfoSection title="Disponibilité" icon={PackageCheck} secondary>
        <AvailabilityBlock product={product} />
      </InfoSection>

      {dc.sizeGuide !== false && product.sizes?.length > 0 && <SizeGuide product={product} />}
      <ProductCompare product={product} />
      <HotspotViewer product={product} />
    </SmartLayout>
  );
}
