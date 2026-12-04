import { Link } from 'react-router-dom';
import { GitCompareArrows } from 'lucide-react';
import { currentPrice } from '../../lib/recommendation';
import { formatPrice, levelLabel } from '../../utils/format';
import ProductImage from '../ui/ProductImage';

/**
 * ProductCompare — Comparaison côte à côte de 2 à 3 produits recommandés.
 * -----------------------------------------------------------------------------
 * Les lignes dont les valeurs diffèrent sont surlignées (« différences »). Les
 * attributs proviennent uniquement des données du catalogue. Tableau accessible
 * (en-têtes de colonnes, en-têtes de lignes).
 */

const BASE_ATTRS = [
  { key: 'brand', label: 'Marque', get: (p) => p.brand || '—' },
  { key: 'price', label: 'Prix', get: (p) => formatPrice(currentPrice(p)) },
  { key: 'level', label: 'Niveau', get: (p) => (p.level ? levelLabel(p.level) : '—') },
  { key: 'type', label: 'Type', get: (p) => p.productTypeLabel || p.productType || '—' },
  { key: 'rating', label: 'Note', get: (p) => (p.reviews?.notation != null ? `${p.reviews.notation}/5 (${p.reviews.count || 0})` : '—') },
  { key: 'water', label: 'Température d\'eau conseillée', get: (p) => p.surfing?.recommendedWaterTemperature || '—' }
];

function specAttributes(products) {
  const keys = new Set();
  for (const p of products) {
    for (const key of Object.keys(p.technicalSpecs || {})) keys.add(key);
  }
  return [...keys].slice(0, 8).map((key) => ({
    key: `spec:${key}`,
    label: key,
    get: (p) => (p.technicalSpecs && p.technicalSpecs[key]) || '—'
  }));
}

export default function ProductCompare({ products = [] }) {
  const list = products.slice(0, 3);
  if (list.length < 2) return null;

  const attributes = [...BASE_ATTRS, ...specAttributes(list)];
  const differs = (attr) => {
    const values = list.map((p) => String(attr.get(p)));
    return new Set(values).size > 1;
  };

  return (
    <div className="card overflow-hidden">
      <h3 className="flex items-center gap-2 border-b border-deca-deep/10 p-4 font-bold text-deca-deep dark:border-white/10 dark:text-white">
        <GitCompareArrows className="h-5 w-5 text-deca-blue" aria-hidden="true" /> Comparaison côte à côte
      </h3>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <caption className="sr-only">Comparaison des produits recommandés, différences surlignées</caption>
          <thead>
            <tr>
              <th scope="col" className="w-40 p-3 text-left align-bottom text-xs font-semibold uppercase tracking-wide text-deca-deep/60 dark:text-slate-400">
                Critère
              </th>
              {list.map((p) => (
                <th key={p.id} scope="col" className="p-3 text-left align-top">
                  <Link to={`/produit/${p.id}`} className="block font-bold text-deca-deep hover:underline dark:text-white">
                    {p.name}
                  </Link>
                  <ProductImage product={p} className="mt-2 h-16 w-16 rounded-lg" alt="" />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {attributes.map((attr) => {
              const changed = differs(attr);
              return (
                <tr key={attr.key} className="border-t border-deca-deep/5 dark:border-white/5">
                  <th scope="row" className="p-3 text-left align-top font-medium text-deca-deep/80 dark:text-slate-300">
                    {attr.label}
                  </th>
                  {list.map((p) => (
                    <td
                      key={p.id}
                      className={`p-3 align-top ${changed ? 'bg-amber-50 font-semibold text-amber-900 dark:bg-amber-950/30 dark:text-amber-100' : 'text-deca-deep/80 dark:text-slate-300'}`}
                    >
                      {attr.get(p)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
