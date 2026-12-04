import { useMemo, useState } from 'react';
import { ScanSearch } from 'lucide-react';
import ProductImage from '../ui/ProductImage';

function normalize(value) {
  return String(value || '')
    .toLocaleLowerCase('fr')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Explorateur interactif des détails présents dans la fiche et ses médias. */
export default function HotspotViewer({ product }) {
  const details = useMemo(() => [
    ...(product?.functionalities || []).map((item) => ({
      title: item.functionalityTitle,
      text: item.functionalityValue
    })),
    ...(product?.benefits || []).map((item) => ({
      title: item.productBenefitLabel,
      text: item.productBenefitValue
    }))
  ].filter((item) => item.title && item.text), [product]);
  const images = Array.isArray(product?.images) ? product.images : [];
  const [active, setActive] = useState(0);

  if (!details.length || !images.length) return null;
  const current = details[Math.min(active, details.length - 1)];
  const filenameMatch = images.findIndex((url) => {
    const filename = normalize(String(url).split('/').pop()?.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '));
    const words = normalize(current.title).split(' ').filter((word) => word.length > 3);
    return words.some((word) => filename.includes(word));
  });
  const imageIndex = filenameMatch >= 0 ? filenameMatch : 0;

  return (
    <section className="card space-y-4 p-5" aria-labelledby={`hotspot-viewer-${product.id}`}>
      <header className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-500/10 text-indigo-700 dark:text-indigo-300">
          <ScanSearch className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 id={`hotspot-viewer-${product.id}`} className="text-lg font-extrabold text-deca-deep dark:text-white">Explorer les détails du produit</h2>
          <p className="text-sm text-deca-deep/65 dark:text-slate-300">Sélectionnez un élément décrit dans le catalogue.</p>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-deca-foam dark:bg-white/5">
          <ProductImage
            key={`${product.id}-${imageIndex}`}
            product={product}
            index={imageIndex}
            className="h-full w-full"
            alt={`${product.name} — visuel catalogue`}
          />
          <span className="absolute bottom-2 left-2 rounded-full bg-black/65 px-2.5 py-1 text-xs font-semibold text-white">
            Visuel catalogue
          </span>
        </div>
        <div className="space-y-2" aria-label="Détails interactifs">
          {details.map((detail, index) => (
            <button
              key={`${detail.title}-${index}`}
              type="button"
              aria-pressed={index === active}
              onClick={() => setActive(index)}
              className={`w-full rounded-xl border p-3 text-left transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deca-blue ${
                index === active
                  ? 'border-deca-blue bg-deca-blue/5 dark:bg-deca-blue/15'
                  : 'border-deca-deep/10 hover:border-deca-blue/50 dark:border-white/10'
              }`}
            >
              <span className="block text-sm font-bold text-deca-deep dark:text-white">{detail.title}</span>
              {index === active && (
                <span className="mt-1 block text-sm font-normal text-deca-deep/75 dark:text-slate-300" aria-live="polite">
                  {detail.text}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
      <p className="text-xs text-deca-deep/55 dark:text-slate-400">
        Les positions exactes des éléments ne sont pas fournies par le catalogue ; aucun repère spatial n’est inventé.
      </p>
    </section>
  );
}
