import { useState } from 'react';
import { Images } from 'lucide-react';
import ProductImage from '../ui/ProductImage';

/**
 * ProductGallery — galerie d'images produit.
 * Affiche une vue principale et, si plusieurs visuels existent, une rangée
 * de vignettes sélectionnables (accessible au clavier et lecteur d'écran).
 */
export default function ProductGallery({ product, artDirection }) {
  const [active, setActive] = useState(0);
  if (!product) return null;

  const images = Array.isArray(product.images) ? product.images : [];
  const count = Math.max(images.length, 1);
  const current = Math.min(active, count - 1);

  return (
    <div className="flex flex-col gap-3">
      <div
        className="product-art-gallery-frame relative aspect-square overflow-hidden rounded-2xl border"
        style={artDirection ? {
          backgroundColor: artDirection.surface,
          borderColor: artDirection.tint
        } : undefined}
      >
        {artDirection && (
          <div
            className={`product-art-pattern product-art-pattern--${artDirection.motif}`}
            aria-hidden="true"
          />
        )}
        <ProductImage product={product} index={current} className="relative z-10 h-full w-full" />
        {artDirection && (
          <span
            className="absolute left-3 top-3 z-20 rounded-full border px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] backdrop-blur"
            style={{
              color: artDirection.ink,
              borderColor: artDirection.tint,
              backgroundColor: `${artDirection.surface}E8`
            }}
          >
            Série {artDirection.edition}
          </span>
        )}
        {product.isDemo && (
          <span className="absolute right-3 top-3 z-20 rounded-full bg-black/60 px-2.5 py-1 text-[11px] font-semibold text-white">
            Démo
          </span>
        )}
      </div>

      {count > 1 && (
        <div
          className="grid grid-cols-4 gap-2 sm:grid-cols-5"
          role="tablist"
          aria-label="Vues du produit"
        >
          {Array.from({ length: count }).map((_, i) => (
            <button
              key={i}
              type="button"
              role="tab"
              aria-selected={i === current}
              aria-label={`Afficher la vue ${i + 1}`}
              onClick={() => setActive(i)}
              className={`relative aspect-square overflow-hidden rounded-xl border-2 transition-colors ${
                i === current
                  ? 'border-deca-blue'
                  : 'border-transparent hover:border-deca-blue/40'
              }`}
              style={i === current && artDirection ? { borderColor: artDirection.accent } : undefined}
            >
              <ProductImage product={product} index={i} className="h-full w-full" alt={`${product.name} — vue ${i + 1}`} />
            </button>
          ))}
        </div>
      )}

      {count === 1 && (
        <p className="flex items-center gap-1.5 text-xs text-deca-deep/50 dark:text-slate-400">
          <Images className="h-3.5 w-3.5" aria-hidden="true" />
          Illustration générée à partir des données du produit.
        </p>
      )}
    </div>
  );
}
