import { Info, Layers, Leaf, ListChecks, PackageCheck } from 'lucide-react';
import SmartLayout, {
  InfoSection, FunctionalitiesList, MaterialsList, CareGuide,
  DimensionsBlock, AvailabilityBlock, TipList
} from './SmartLayout';
import SpecTable from './SpecTable';
import SizeGuide from './SizeGuide';
import ProductCompare from './ProductCompare';
import HotspotViewer from './HotspotViewer';

/**
 * GenericProductPage — structure neutre utilisée lorsque le type de produit
 * n'a pas de fiche dédiée. Elle réutilise les sections génériques et n'affiche
 * que celles réellement alimentées par les données du produit.
 */
export default function GenericProductPage({ product, displayConfig }) {
  const dc = displayConfig || product.displayConfig || {};
  const specs = product.technicalSpecs || {};
  const functionalities = product.functionalities || [];
  const materials = product.materials || [];
  const dimensions = product.dimensions;
  const weight = product.weight;
  const care = product.careInstructions || [];
  const symbols = product.careSymbols || [];
  const usageTips = product.sportSpecific?.usageTips || [];

  const showSpecs = dc.technicalSpecs !== false && Object.keys(specs).length > 0;
  const hasDimensions = Boolean(dimensions) || Boolean(weight);
  const hasMaterials = materials.length > 0 || hasDimensions;
  const hasCare = care.length > 0 || symbols.length > 0;

  return (
    <SmartLayout product={product} displayConfig={displayConfig}>
      {showSpecs && <SpecTable specs={specs} title="Caractéristiques" />}

      {functionalities.length > 0 && (
        <InfoSection title="Fonctionnalités" icon={Info}>
          <FunctionalitiesList functionalities={functionalities} />
        </InfoSection>
      )}

      {hasMaterials && (
        <InfoSection title="Matériaux & dimensions" icon={Layers} secondary>
          <div className="space-y-5">
            <MaterialsList materials={materials} />
            {hasDimensions && <DimensionsBlock dimensions={dimensions} weight={weight} />}
          </div>
        </InfoSection>
      )}

      {usageTips.length > 0 && (
        <InfoSection title="Conseils d'usage" icon={ListChecks} secondary>
          <TipList tips={usageTips} />
        </InfoSection>
      )}

      {hasCare && (
        <InfoSection title="Entretien" icon={Leaf} secondary>
          <CareGuide instructions={care} symbols={symbols} />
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
