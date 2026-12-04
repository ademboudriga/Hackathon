import { useMemo, useState } from 'react';
import { Info, Ruler } from 'lucide-react';

const MORPHOLOGIES = ['Fine', 'Moyenne', 'Large'];

function boardLength(label = '') {
  const match = String(label).match(/(\d+(?:[.,]\d+)?)\s*['′]/);
  return match ? Number(match[1].replace(',', '.')) : null;
}

/** Guide de choix basé sur les tailles et caractéristiques réellement publiées. */
export default function SizeGuide({ product }) {
  const sizes = useMemo(
    () => (Array.isArray(product?.sizes) ? product.sizes.filter((size) => size?.label) : []),
    [product?.sizes]
  );
  const isBoard = product?.productType === 'surfing_equipment'
    && /planche|board/i.test(`${product?.subCategory || ''} ${product?.technicalSpecs?.boardType || ''} ${product?.name || ''}`);
  const [weight, setWeight] = useState('');
  const [morphology, setMorphology] = useState('');
  const [level, setLevel] = useState('');
  const [selectedSize, setSelectedSize] = useState(sizes[0]?.label || '');
  const selected = sizes.find((size) => size.label === selectedSize);
  const maxWeight = String(product?.technicalSpecs?.maxUserWeight || '').match(/(\d+(?:[.,]\d+)?)\s*kg/i);
  const maximum = maxWeight ? Number(maxWeight[1].replace(',', '.')) : null;
  const boardFeet = boardLength(selectedSize);
  const sizeLabels = sizes.map((size) => size.label);

  if (!sizes.length) return null;

  return (
    <section className="card space-y-4 p-5" aria-labelledby={`size-guide-${product.id}`}>
      <header className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-deca-blue/10 text-deca-blue">
          <Ruler className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 id={`size-guide-${product.id}`} className="text-lg font-extrabold text-deca-deep dark:text-white">
            Guide des tailles
          </h2>
          <p className="text-sm text-deca-deep/65 dark:text-slate-300">Tailles et variantes disponibles dans le catalogue.</p>
        </div>
      </header>

      {isBoard ? (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-3">
            <label className="label block" htmlFor={`board-weight-${product.id}`}>Votre poids (kg)</label>
            <input
              id={`board-weight-${product.id}`}
              className="input w-full"
              type="number"
              min="1"
              max="300"
              inputMode="decimal"
              value={weight}
              onChange={(event) => setWeight(event.target.value)}
            />
            <label className="label block" htmlFor={`board-level-${product.id}`}>Votre niveau</label>
            <select
              id={`board-level-${product.id}`}
              className="input w-full"
              value={level}
              onChange={(event) => setLevel(event.target.value)}
            >
              <option value="">Choisir un niveau</option>
              <option value="Débutant">Débutant</option>
              <option value="Intermédiaire">Intermédiaire</option>
              <option value="Expert">Expert</option>
            </select>
            <label className="label block" htmlFor={`board-size-${product.id}`}>Variante à visualiser</label>
            <select
              id={`board-size-${product.id}`}
              className="input w-full"
              value={selectedSize}
              onChange={(event) => setSelectedSize(event.target.value)}
            >
              {sizes.map((size) => (
                <option key={size.skuId || size.label} value={size.label}>
                  {size.label}{size.volume ? ` · ${size.volume}` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl bg-deca-foam p-4 dark:bg-white/5">
            <svg
              viewBox="0 0 240 80"
              role="img"
              aria-label={`Silhouette illustrative pour la variante ${selectedSize || 'sélectionnée'}, non à l'échelle`}
              className="h-24 w-full max-w-sm"
            >
              <path
                d={`M${Math.max(8, 120 - (boardFeet || 7) * 8)} 40 Q120 12 ${Math.min(232, 120 + (boardFeet || 7) * 8)} 40 Q120 68 ${Math.max(8, 120 - (boardFeet || 7) * 8)} 40Z`}
                fill="var(--accent, #087f8c)"
                opacity=".85"
              />
              <path d="M120 22v36" stroke="white" strokeWidth="1" opacity=".7" />
            </svg>
            <p className="text-sm font-bold text-deca-deep dark:text-white">
              {selectedSize || 'Variante'}{selected?.volume ? ` · ${selected.volume}` : ''}
            </p>
            <p className="mt-1 text-center text-xs text-deca-deep/60 dark:text-slate-400">
              Silhouette illustrative, non à l'échelle.
            </p>
          </div>

          <div className="md:col-span-2" aria-live="polite">
            {maximum != null && weight ? (
              <p className={`rounded-xl p-3 text-sm ${Number(weight) <= maximum ? 'bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200' : 'bg-amber-50 text-amber-900 dark:bg-amber-950/30 dark:text-amber-200'}`}>
                Le catalogue indique un poids utilisateur maximal de {product.technicalSpecs.maxUserWeight}.
                {Number(weight) <= maximum
                  ? ' Votre poids saisi reste dans cette limite.'
                  : ' Votre poids saisi dépasse cette limite.'}
              </p>
            ) : null}
            <p className="mt-3 flex items-start gap-2 text-sm text-deca-deep/75 dark:text-slate-300">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              Le catalogue ne fournit pas de table reliant poids et niveau à un volume conseillé. Les volumes affichés sont ceux des variantes, sans recommandation de taille déduite.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="label">
              Votre poids (kg)
              <input
                className="input mt-1 w-full"
                type="number"
                min="1"
                max="300"
                inputMode="decimal"
                value={weight}
                onChange={(event) => setWeight(event.target.value)}
              />
            </label>
            <label className="label">
              Votre morphologie
              <select className="input mt-1 w-full" value={morphology} onChange={(event) => setMorphology(event.target.value)}>
                <option value="">Choisir une morphologie</option>
                {MORPHOLOGIES.map((item) => <option key={item}>{item}</option>)}
              </select>
            </label>
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-deca-deep dark:text-white">Tailles au catalogue</p>
            <div className="flex flex-wrap gap-2" aria-label="Tailles disponibles au catalogue">
              {sizes.map((size) => (
                <span key={size.skuId || size.label} className={`chip ${size.available === false ? 'opacity-50 line-through' : ''}`}>
                  {size.label}{size.available === false ? ' — indisponible' : ''}
                </span>
              ))}
            </div>
            <div className="mt-3 flex gap-1" role="img" aria-label={`${sizeLabels.length} tailles listées dans le catalogue`}>
              {sizes.map((size) => (
                <span key={size.skuId || size.label} className={`h-2 flex-1 rounded-full ${size.available === false ? 'bg-slate-300 dark:bg-slate-700' : 'bg-[color:var(--accent,#087f8c)]'}`} />
              ))}
            </div>
          </div>
          {(weight || morphology) && (
            <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200" role="status">
              Le catalogue ne fournit pas de correspondance entre poids, morphologie et taille pour ce produit. Aucune taille conseillée ne peut donc être calculée.
            </p>
          )}
          {product.dimensions?.note && (
            <p className="text-sm text-deca-deep/70 dark:text-slate-300">Repère de dimensions du catalogue : {product.dimensions.note}</p>
          )}
        </div>
      )}
    </section>
  );
}
