import { useState } from 'react';
import { ThumbsUp, ThumbsDown, MessageSquareQuote, Loader2, Star, Info } from 'lucide-react';
import { aiApi } from '../../api/endpoints';
import StarRating from '../ui/StarRating';

/**
 * SmartReviewsPanel — synthèse intelligente des avis.
 * Les points positifs proviennent des avantages déclarés du produit ;
 * aucun avis réel n'est inventé.
 */
export default function SmartReviewsPanel({ product }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setData(await aiApi.reviewsSummary(product.id));
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card p-5" aria-labelledby="smart-reviews-title">
      <div className="mb-3 flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-ocean-gradient text-white">
          <MessageSquareQuote className="h-4 w-4" aria-hidden="true" />
        </span>
        <h2 id="smart-reviews-title" className="text-lg font-extrabold text-deca-deep dark:text-white">Smart Reviews</h2>
      </div>

      {product.reviews && (
        <div className="mb-3 flex items-center gap-3">
          <StarRating value={product.reviews.notation || 0} count={product.reviews.count} size="lg" />
          {product.reviews.isDemo && (
            <span className="badge bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-200">
              <Info className="h-3 w-3" aria-hidden="true" /> Note de démonstration
            </span>
          )}
        </div>
      )}

      {!data && (
        <button onClick={load} disabled={loading} className="btn-secondary">
          {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Star className="h-4 w-4" aria-hidden="true" />}
          {loading ? 'Analyse des avis…' : 'Générer la synthèse des avis'}
        </button>
      )}

      {data && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-emerald-500/20 bg-emerald-50 p-4 dark:bg-emerald-950/40">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-200">
              <ThumbsUp className="h-4 w-4" aria-hidden="true" /> Points positifs
            </h3>
            <ul className="space-y-1 text-sm text-emerald-900/90 dark:text-emerald-100/90">
              {data.positives.length ? data.positives.map((p, i) => <li key={i}>• {p}</li>) : <li>Aucune donnée.</li>}
            </ul>
          </div>
          <div className="rounded-xl border border-red-500/20 bg-red-50 p-4 dark:bg-red-950/40">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-red-800 dark:text-red-200">
              <ThumbsDown className="h-4 w-4" aria-hidden="true" /> Points négatifs
            </h3>
            <ul className="space-y-1 text-sm text-red-900/90 dark:text-red-100/90">
              {data.negatives.length ? data.negatives.map((n, i) => <li key={i}>• {n}</li>) : <li>Aucun avis négatif récurrent dans les données disponibles.</li>}
            </ul>
          </div>
          <p className="sm:col-span-2 text-xs text-deca-deep/60 dark:text-slate-400">{data.note}</p>
        </div>
      )}
    </section>
  );
}
