import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Truck, Percent } from 'lucide-react';
import ProductImage from '../ui/ProductImage';
import { TypeBadge, PriceTag } from '../ui/Badges';
import StarRating from '../ui/StarRating';
import { levelLabel } from '../../utils/format';
import { usePreferences } from '../../context/PreferencesContext';

/** ProductCard — carte produit réutilisable (boutique, accueil, recommandations). */
export default function ProductCard({ product, index = 0 }) {
  const { antiOverload } = usePreferences();
  const reviews = product.reviews || {};
  const isPromo = product.pricing?.isPromo || (product.pricing?.promoPrice != null && product.pricing.promoPrice < product.pricing.price);

  return (
    <motion.article
      initial={antiOverload ? false : { opacity: 0, y: 16 }}
      whileInView={antiOverload ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={antiOverload ? { duration: 0 } : { duration: 0.35, delay: Math.min(index * 0.04, 0.3) }}
      className="product-card-tilt group card overflow-hidden transition-shadow hover:shadow-card-hover"
    >
      <Link to={`/produit/${product.id}`} className="block focus-visible:outline-none">
        <div className="relative aspect-[4/3] overflow-hidden bg-deca-foam dark:bg-white/5">
          <ProductImage
            product={product}
            index={0}
            className="h-full w-full transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              <TypeBadge productType={product.productType} />
              {isPromo && (
                <span className="badge bg-red-500 text-white"><Percent className="h-3 w-3" aria-hidden="true" /> Promo</span>
              )}
            </div>
            {product.isDemo && (
              <span className="shrink-0 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-semibold text-white">
                Démo
              </span>
            )}
          </div>
        </div>
      </Link>

      <div className="flex flex-col gap-2 p-4">
        <p className="text-xs font-bold uppercase tracking-wide text-deca-blue">{product.brand}</p>
        <h3 className="line-clamp-2 min-h-[2.6rem] text-sm font-bold leading-snug text-deca-deep dark:text-white">
          <Link to={`/produit/${product.id}`}>{product.name}</Link>
        </h3>

        <div className="flex items-center justify-between gap-2">
          <StarRating value={reviews.notation || 0} count={reviews.count} />
          {product.level && <span className="shrink-0 text-right text-[11px] font-semibold text-deca-deep/60 dark:text-slate-400">{levelLabel(product.level)}</span>}
        </div>

        <div className="mt-1 flex items-end justify-between gap-2">
          <PriceTag pricing={product.pricing} className="min-w-0" />
          {product.availableOnline && (
            <span className="flex shrink-0 items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
              <Truck className="h-3.5 w-3.5" aria-hidden="true" /> Dispo
            </span>
          )}
        </div>

        {Array.isArray(product.recommendationReasons) && product.recommendationReasons.length > 0 && (
          <ul
            aria-label={`Pourquoi ${product.name} est recommandé`}
            className="space-y-1 rounded-lg bg-deca-blue/5 px-3 py-2 text-xs text-deca-deep/75 dark:bg-white/5 dark:text-slate-300"
          >
            {product.recommendationReasons.map((reason) => <li key={reason}>• {reason}</li>)}
          </ul>
        )}

        <Link to={`/produit/${product.id}`} className="btn-primary mt-1 w-full">
          Voir le produit
        </Link>
      </div>
    </motion.article>
  );
}
