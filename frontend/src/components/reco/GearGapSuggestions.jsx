import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, ShoppingCart, Wrench } from 'lucide-react';
import { findGearGaps } from '../../lib/gearGaps';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { formatPrice } from '../../utils/format';
import ProductImage from '../ui/ProductImage';

/**
 * GearGapSuggestions — « Compléter mon équipement ».
 * -----------------------------------------------------------------------------
 * À partir des produits déjà possédés (favoris + articles commandés), détecte
 * les catégories manquantes (ex. une planche sans leash) via `findGearGaps`
 * (fonction pure) et propose des produits RÉELS du catalogue. Aucune donnée
 * inventée : une suggestion sans produit correspondant n'est pas affichée.
 */
export default function GearGapSuggestions({ ownedProducts = [], products = [] }) {
  const { addToCart } = useCart();
  const { notify } = useToast();
  const [addingId, setAddingId] = useState(null);

  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const gaps = useMemo(() => findGearGaps(ownedProducts, byId), [ownedProducts, byId]);

  const add = async (product) => {
    setAddingId(product.id);
    try {
      await addToCart(product, { quantity: 1 });
      notify(`${product.name} ajouté au panier`, 'success');
    } finally {
      setAddingId(null);
    }
  };

  if (ownedProducts.length === 0) {
    return (
      <div className="card p-5">
        <h3 className="flex items-center gap-2 font-bold text-deca-deep dark:text-white">
          <Wrench className="h-5 w-5 text-deca-blue" aria-hidden="true" /> Compléter mon équipement
        </h3>
        <p className="mt-1 text-sm text-deca-deep/70 dark:text-slate-400">
          Ajoutez des produits à vos favoris ou passez une commande : nous détecterons alors ce qui manque
          à votre équipement (par exemple une planche sans leash).
        </p>
      </div>
    );
  }

  if (gaps.length === 0) {
    return (
      <div className="card p-5">
        <h3 className="flex items-center gap-2 font-bold text-deca-deep dark:text-white">
          <Wrench className="h-5 w-5 text-deca-blue" aria-hidden="true" /> Compléter mon équipement
        </h3>
        <p className="mt-1 text-sm text-emerald-700 dark:text-emerald-300">
          Votre équipement paraît complet au regard de votre pratique : aucune catégorie essentielle ne manque.
        </p>
      </div>
    );
  }

  return (
    <div className="card p-5">
      <h3 className="flex items-center gap-2 font-bold text-deca-deep dark:text-white">
        <Wrench className="h-5 w-5 text-deca-blue" aria-hidden="true" /> Compléter mon équipement
      </h3>
      <p className="mt-1 text-sm text-deca-deep/70 dark:text-slate-400">
        Détecté à partir de vos favoris et de vos commandes. {gaps.length} catégorie(s) manquante(s).
      </p>

      <ul className="mt-4 space-y-3">
        {gaps.map((gap) => (
          <li key={gap.id} className="flex items-center gap-3 rounded-xl border border-deca-deep/10 p-3 dark:border-white/10">
            <Link to={`/produit/${gap.product.id}`} className="shrink-0">
              <ProductImage product={gap.product} className="h-14 w-14 rounded-lg" alt="" />
            </Link>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
                <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" /> {gap.label} manquant
              </p>
              <Link to={`/produit/${gap.product.id}`} className="block truncate text-sm font-bold text-deca-deep hover:underline dark:text-white">
                {gap.product.name}
              </Link>
              <p className="text-xs text-deca-deep/70 dark:text-slate-400">{gap.reason}</p>
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1">
              {gap.product.pricing && (
                <span className="text-sm font-bold text-deca-deep dark:text-white">{formatPrice(gap.product.pricing.price)}</span>
              )}
              <button
                type="button"
                onClick={() => add(gap.product)}
                disabled={addingId === gap.product.id}
                className="btn-secondary px-3 py-1.5 text-xs"
                aria-label={`Ajouter ${gap.product.name} au panier`}
              >
                <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                {addingId === gap.product.id ? 'Ajout…' : 'Ajouter'}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
