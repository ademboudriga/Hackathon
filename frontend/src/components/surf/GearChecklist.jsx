import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Backpack, ShoppingCart, Info, Sparkles } from 'lucide-react';
import { productsApi } from '../../api/endpoints';
import { useCart } from '../../context/CartContext';
import { useToast } from '../../context/ToastContext';
import { evaluateGearRules, conditionsFromEnvironment } from '../../lib/gearRules';
import { normalizeLevel } from '../../lib/surfScore';
import { formatPrice } from '../../utils/format';
import ProductImage from '../ui/ProductImage';
import Skeleton from '../ui/Skeleton';
import EmptyState from '../ui/EmptyState';

/**
 * GearChecklist — Checklist matériel auto-générée à partir des conditions.
 * -----------------------------------------------------------------------------
 * Les lignes proviennent de règles DÉCLARATIVES (src/lib/gearRules.js) : elles ne
 * sont pas codées en dur ici. Chaque ligne est reliée à un produit RÉEL du
 * catalogue (chargé via l'API) ; si un produit n'existe pas, la ligne est retirée.
 * Le bouton « Ajouter le kit au panier » ajoute les articles cochés au panier.
 */
export default function GearChecklist({ environment, level }) {
  const { addToCart } = useCart();
  const { notify } = useToast();

  const [products, setProducts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checked, setChecked] = useState(null); // Set des ids cochés (initialisé à tout coché)
  const [adding, setAdding] = useState(false);

  // Règles évaluées à partir des conditions et du niveau (fonctions pures).
  const items = useMemo(() => {
    const conditions = conditionsFromEnvironment(environment);
    return evaluateGearRules(conditions, { level: normalizeLevel(level) });
  }, [environment, level]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    productsApi.list()
      .then((data) => { if (!cancelled) setProducts(data.products || []); })
      .catch(() => { if (!cancelled) setProducts([]); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  // Associe chaque règle à un produit réel du catalogue (sinon retirée).
  const lines = useMemo(() => {
    if (!products) return [];
    const byId = new Map(products.map((p) => [p.id, p]));
    return items
      .map((it) => ({ ...it, product: byId.get(it.productId) }))
      .filter((it) => it.product);
  }, [items, products]);

  // Toutes les lignes cochées par défaut.
  useEffect(() => {
    setChecked(new Set(lines.map((l) => l.id)));
  }, [lines]);

  const toggle = (id) => {
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const selected = lines.filter((l) => checked?.has(l.id));
  const totalPrice = selected.reduce((s, l) => s + (l.product.pricing?.price || 0), 0);

  const addKit = useCallback(async () => {
    if (!selected.length || adding) return;
    setAdding(true);
    try {
      for (const line of selected) {
        // eslint-disable-next-line no-await-in-loop
        await addToCart(line.product, { quantity: 1 });
      }
      notify(`${selected.length} article(s) ajouté(s) au panier`, 'success');
    } finally {
      setAdding(false);
    }
  }, [selected, adding, addToCart, notify]);

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-6 w-56" />
        <Skeleton className="h-20 w-full" count={3} />
      </div>
    );
  }

  if (!lines.length) {
    return (
      <EmptyState
        icon={Backpack}
        title="Aucun matériel spécifique"
        message="Les conditions actuelles ne déclenchent aucune recommandation de matériel particulière."
      />
    );
  }

  return (
    <div className="card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-bold text-deca-deep dark:text-white">
          <Backpack className="h-5 w-5 text-deca-blue" aria-hidden="true" /> Matériel conseillé selon les conditions
        </h3>
        <span className="badge bg-deca-blue/10 text-deca-blue dark:bg-white/10 dark:text-cyan-200">
          {selected.length}/{lines.length} sélectionné(s)
        </span>
      </div>

      <ul className="space-y-2.5">
        {lines.map((line) => {
          const isChecked = checked?.has(line.id);
          return (
            <li key={line.id} className="flex items-start gap-3 rounded-xl border border-deca-deep/10 p-3 dark:border-white/10">
              <input
                id={`gear-${line.id}`}
                type="checkbox"
                checked={!!isChecked}
                onChange={() => toggle(line.id)}
                className="mt-1 h-5 w-5 shrink-0 rounded border-deca-deep/30 text-deca-blue focus-visible:ring-2"
              />
              <ProductImage product={line.product} className="h-14 w-14 shrink-0 rounded-lg" alt="" />
              <div className="min-w-0 flex-1">
                <label htmlFor={`gear-${line.id}`} className="cursor-pointer">
                  <span className="font-semibold text-deca-deep dark:text-white">{line.product.name}</span>
                </label>
                <p className="flex items-start gap-1.5 text-xs text-deca-deep/70 dark:text-slate-400">
                  <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-deca-blue" aria-hidden="true" />
                  {line.reason}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-3 text-xs">
                  <span className="font-bold text-deca-deep dark:text-white">{formatPrice(line.product.pricing?.price)}</span>
                  <Link to={`/produit/${line.product.id}`} className="font-semibold text-deca-blue hover:underline">
                    Voir le produit
                  </Link>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-deca-deep/10 pt-4 dark:border-white/10">
        <p className="text-sm text-deca-deep/80 dark:text-slate-300">
          Total du kit : <strong className="text-deca-deep dark:text-white">{formatPrice(totalPrice)}</strong>
        </p>
        <button
          type="button"
          onClick={addKit}
          disabled={!selected.length || adding}
          className="btn-primary"
          aria-label={`Ajouter le kit au panier (${selected.length} article(s))`}
        >
          <ShoppingCart className="h-4 w-4" aria-hidden="true" />
          {adding ? 'Ajout…' : 'Ajouter le kit au panier'}
        </button>
      </div>

      <p className="mt-2 flex items-center gap-1.5 text-[11px] text-deca-deep/50 dark:text-slate-500">
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
        Recommandations déduites des conditions réelles du spot ; à ajuster selon votre ressenti.
      </p>
    </div>
  );
}
