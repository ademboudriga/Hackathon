import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PackageCheck, ShoppingCart, Truck } from 'lucide-react';
import { SURF_PACKS, buildPackVariants } from '../../lib/packRules';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { formatPrice } from '../../utils/format';
import ProductImage from '../ui/ProductImage';

const FREE_SHIPPING_THRESHOLD = 50;

/**
 * PackBuilder — Packs « Débuter le surf », « Session fraîche », « Voyage surf ».
 * -----------------------------------------------------------------------------
 * Chaque pack se décline en 3 variantes (Essentiel, Confort, Premium) construites
 * uniquement avec des produits RÉELS du catalogue (voir src/lib/packRules.js).
 * Affiche le prix total, l'écart avec le budget et la progression vers la
 * livraison offerte. Aucune donnée inventée : les produits manquants sont exclus.
 */
export default function PackBuilder({ products = [], budget = null }) {
  const { addToCart } = useCart();
  const { notify } = useToast();

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const packs = useMemo(
    () => SURF_PACKS.map((pack) => ({ ...pack, builtVariants: buildPackVariants(pack, byId) })),
    [byId]
  );

  const [packId, setPackId] = useState(SURF_PACKS[0].id);
  const [variantId, setVariantId] = useState('essentiel');
  const [adding, setAdding] = useState(false);

  const activePack = packs.find((p) => p.id === packId) || packs[0];
  const activeVariant = activePack.builtVariants.find((v) => v.id === variantId) || activePack.builtVariants[0];
  const total = activeVariant ? activeVariant.total : 0;

  const remainingToFree = Math.max(0, FREE_SHIPPING_THRESHOLD - total);
  const shippingProgress = Math.min(100, Math.round((total / FREE_SHIPPING_THRESHOLD) * 100));
  const budgetGap = budget != null ? Math.round((budget - total) * 100) / 100 : null;

  const addPack = async () => {
    if (!activeVariant || !activeVariant.items.length || adding) return;
    setAdding(true);
    try {
      for (const product of activeVariant.items) {
        // eslint-disable-next-line no-await-in-loop
        await addToCart(product, { quantity: 1 });
      }
      notify(`Pack « ${activePack.title} — ${activeVariant.title} » ajouté au panier`, 'success');
    } finally {
      setAdding(false);
    }
  };

  if (!products.length) return null;

  return (
    <div className="card p-5">
      <h3 className="flex items-center gap-2 font-bold text-deca-deep dark:text-white">
        <PackageCheck className="h-5 w-5 text-deca-blue" aria-hidden="true" /> Packs prêts à l'emploi
      </h3>
      <p className="mt-1 text-sm text-deca-deep/70 dark:text-slate-400">
        Trois packs construits à partir des produits du catalogue, en trois variantes.
      </p>

      {/* Sélection du pack */}
      <div role="tablist" aria-label="Packs disponibles" className="mt-4 flex flex-wrap gap-2">
        {packs.map((pack) => (
          <button
            key={pack.id}
            role="tab"
            type="button"
            aria-selected={pack.id === packId}
            onClick={() => setPackId(pack.id)}
            className={`chip ${pack.id === packId ? 'bg-deca-blue text-white' : 'bg-deca-blue/10 text-deca-blue dark:bg-white/10 dark:text-cyan-200'}`}
          >
            {pack.title}
          </button>
        ))}
      </div>

      {/* Sélection de la variante */}
      <div role="tablist" aria-label="Variantes du pack" className="mt-3 flex flex-wrap gap-2">
        {activePack.builtVariants.map((variant) => (
          <button
            key={variant.id}
            role="tab"
            type="button"
            aria-selected={variant.id === variantId}
            onClick={() => setVariantId(variant.id)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
              variant.id === variantId
                ? 'border-deca-blue bg-deca-blue/10 text-deca-blue dark:text-cyan-200'
                : 'border-deca-deep/15 text-deca-deep/70 dark:border-white/15 dark:text-slate-300'
            }`}
          >
            {variant.title} · {formatPrice(variant.total)}
          </button>
        ))}
      </div>

      {/* Contenu de la variante active */}
      {activeVariant && (
        <div className="mt-4 rounded-xl border border-deca-deep/10 p-3 dark:border-white/10" aria-live="polite">
          <p className="text-xs text-deca-deep/60 dark:text-slate-400">{activeVariant.note}</p>
          <ul className="mt-2 space-y-2">
            {activeVariant.items.map((product) => (
              <li key={product.id} className="flex items-center gap-3">
                <ProductImage product={product} className="h-12 w-12 shrink-0 rounded-lg" alt="" />
                <div className="min-w-0 flex-1">
                  <Link to={`/produit/${product.id}`} className="block truncate text-sm font-semibold text-deca-deep hover:underline dark:text-white">
                    {product.name}
                  </Link>
                  <span className="text-xs text-deca-deep/60 dark:text-slate-400">{formatPrice(product.pricing?.price)}</span>
                </div>
              </li>
            ))}
          </ul>

          {activeVariant.missing.length > 0 && (
            <p className="mt-2 text-[11px] text-amber-700 dark:text-amber-300">
              {activeVariant.missing.length} article(s) indisponible(s) dans le catalogue (exclus du pack).
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-deca-deep/10 pt-3 dark:border-white/10">
            <div>
              <p className="text-sm text-deca-deep/80 dark:text-slate-300">
                Total : <strong className="text-deca-deep dark:text-white">{formatPrice(total)}</strong>
              </p>
              {budgetGap != null && (
                <p className={`text-xs ${budgetGap < 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                  {budgetGap < 0
                    ? `Dépasse votre budget de ${formatPrice(Math.abs(budgetGap))}`
                    : `Il vous reste ${formatPrice(budgetGap)} sur votre budget`}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={addPack}
              disabled={adding || !activeVariant.items.length}
              className="btn-primary"
              aria-label={`Ajouter le pack ${activePack.title} ${activeVariant.title} au panier`}
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              {adding ? 'Ajout…' : 'Ajouter le pack au panier'}
            </button>
          </div>

          {/* Progression vers la livraison offerte */}
          <div className="mt-3">
            <p className="flex items-center gap-1.5 text-xs text-deca-deep/70 dark:text-slate-300">
              <Truck className="h-3.5 w-3.5 text-deca-blue" aria-hidden="true" />
              {remainingToFree > 0
                ? `Encore ${formatPrice(remainingToFree)} pour la livraison offerte (${formatPrice(FREE_SHIPPING_THRESHOLD)})`
                : 'Livraison offerte atteinte !'}
            </p>
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={shippingProgress}
              aria-label="Progression vers la livraison offerte"
              className="mt-1 h-2 w-full overflow-hidden rounded-full bg-deca-deep/10 dark:bg-white/10"
            >
              <span className="block h-full rounded-full bg-ocean-gradient" style={{ width: `${shippingProgress}%` }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
