import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, RefreshCw } from 'lucide-react';
import { productsApi } from '../../api/endpoints';
import { formatPrice } from '../../utils/format';

const LABELS = {
  thickness: 'Épaisseur',
  volumeRange: 'Volume',
  lengthRange: 'Longueur',
  width: 'Largeur',
  maxUserWeight: 'Poids utilisateur maximal',
  recommendedWaterTemperature: 'Température d’eau',
  wetsuitType: 'Type de combinaison',
  closure: 'Fermeture',
  boardType: 'Type de planche',
  finSystem: 'Ailerons',
  batteryLife: 'Autonomie',
  waterResistance: 'Étanchéité',
  material: 'Matériau'
};

function getRows(first, second) {
  const keys = new Set([
    ...Object.keys(first?.technicalSpecs || {}),
    ...Object.keys(second?.technicalSpecs || {})
  ]);
  const rows = [...keys]
    .filter((key) => key in LABELS)
    .map((key) => ({
      key,
      label: LABELS[key],
      a: first.technicalSpecs?.[key] ?? 'Non renseigné',
      b: second.technicalSpecs?.[key] ?? 'Non renseigné'
    }));
  rows.push({
    key: 'sizes',
    label: 'Tailles / variantes',
    a: (first.sizes || []).map((size) => size.label).join(', ') || 'Non renseigné',
    b: (second.sizes || []).map((size) => size.label).join(', ') || 'Non renseigné'
  });
  return rows;
}

/** Comparateur limité au même type de produit et aux champs du catalogue. */
export default function ProductCompare({ product }) {
  const [products, setProducts] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await productsApi.byType(product.productType);
      const options = (result?.products || []).filter((item) => String(item.id) !== String(product.id));
      setProducts(options);
      setSelectedId((current) => options.some((item) => String(item.id) === current)
        ? current
        : String(options[0]?.id || ''));
    } catch (err) {
      setError(err.friendlyMessage || 'Comparaison indisponible pour le moment.');
    } finally {
      setLoading(false);
    }
  }, [product.id, product.productType]);

  useEffect(() => { load(); }, [load]);

  const other = products.find((item) => String(item.id) === selectedId);
  const rows = useMemo(() => other ? getRows(product, other) : [], [product, other]);

  if (!loading && !error && products.length === 0) return null;

  return (
    <section className="card space-y-4 p-5" aria-labelledby={`compare-${product.id}`} aria-busy={loading}>
      <header className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-500/10 text-violet-700 dark:text-violet-300">
          <ArrowLeftRight className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 id={`compare-${product.id}`} className="text-lg font-extrabold text-deca-deep dark:text-white">Comparer des produits</h2>
          <p className="text-sm text-deca-deep/65 dark:text-slate-300">Produits du même type, données du catalogue uniquement.</p>
        </div>
      </header>

      {loading ? (
        <p className="text-sm text-deca-deep/70 dark:text-slate-300" role="status">Chargement des produits comparables…</p>
      ) : error ? (
        <div className="flex flex-wrap items-center justify-between gap-3" role="status">
          <p className="text-sm text-rose-700 dark:text-rose-300">{error}</p>
          <button type="button" className="btn-secondary" onClick={load}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> Réessayer
          </button>
        </div>
      ) : (
        <>
          <label className="label block max-w-xl">
            Produit à comparer
            <select className="input mt-1 w-full" value={selectedId} onChange={(event) => setSelectedId(event.target.value)}>
              {products.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
          </label>
          {other && (
            <div className="overflow-x-auto" aria-live="polite">
              <table className="w-full min-w-[34rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-deca-deep/10 dark:border-white/10">
                    <th scope="col" className="p-3">Caractéristique</th>
                    <th scope="col" className="p-3">{product.name}</th>
                    <th scope="col" className="p-3">{other.name}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-deca-deep/10 dark:border-white/10">
                    <th scope="row" className="p-3">Prix</th>
                    <td className="p-3">{formatPrice(product.pricing?.promoPrice ?? product.pricing?.price, product.pricing?.currency)}</td>
                    <td className="p-3">{formatPrice(other.pricing?.promoPrice ?? other.pricing?.price, other.pricing?.currency)}</td>
                  </tr>
                  {rows.map((row) => {
                    const different = String(row.a) !== String(row.b);
                    return (
                      <tr key={row.key} className={`border-b border-deca-deep/10 dark:border-white/10 ${different ? 'bg-amber-50/80 dark:bg-amber-950/20' : ''}`}>
                        <th scope="row" className="p-3">{row.label}</th>
                        <td className="p-3">{String(row.a)}</td>
                        <td className="p-3">{String(row.b)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="mt-2 text-xs text-deca-deep/60 dark:text-slate-400">Les différences connues sont surlignées.</p>
            </div>
          )}
        </>
      )}
    </section>
  );
}
