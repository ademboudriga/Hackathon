import { useMemo } from 'react';
import { SlidersHorizontal, Ban, Sparkles } from 'lucide-react';
import { recommend } from '../../lib/recommendation';
import { formatPrice } from '../../utils/format';
import ProductCard from '../product/ProductCard';
import EmptyState from '../ui/EmptyState';
import ScoreBreakdown from './ScoreBreakdown';
import BudgetSlider from './BudgetSlider';
import PackBuilder from './PackBuilder';
import ProductCompare from './ProductCompare';
import ProductSwipe from './ProductSwipe';
import GearGapSuggestions from './GearGapSuggestions';
import AiProductHint from './AiProductHint';

/**
 * RecoResults — Résultats du moteur de recommandation (fonction pure).
 * -----------------------------------------------------------------------------
 * Assemble le score détaillé, la comparaison, les packs, le budget, la sélection
 * rapide (swipe) et la complétion d'équipement. Toutes les données proviennent du
 * catalogue réel et, si activé, des conditions Open-Meteo du jour.
 */
export default function RecoResults({
  products = [],
  criteria = {},
  conditions = null,
  onBudgetChange,
  onEditCriteria,
  ownedProducts = []
}) {
  const context = useMemo(() => ({ ...criteria, conditions }), [criteria, conditions]);
  const { recommended, excluded } = useMemo(
    () => recommend(products, context, { limit: 6 }),
    [products, context]
  );

  const topProducts = recommended.map((r) => r.product);

  return (
    <div className="space-y-8">
      {/* Récapitulatif des critères */}
      <div className="card flex flex-wrap items-center justify-between gap-3 p-4" aria-live="polite">
        <div className="text-sm text-deca-deep/80 dark:text-slate-300">
          <p className="font-semibold text-deca-deep dark:text-white">
            {recommended.length} produit(s) recommandé(s)
            {criteria.sport ? ` pour le sport « ${criteria.sport} »` : ''}
          </p>
          <p className="mt-0.5 text-xs">
            Niveau : {criteria.level || '—'} · Budget : {criteria.budget != null ? formatPrice(Number(criteria.budget)) : '—'}
            {criteria.needs ? ` · Besoins : ${criteria.needs}` : ''}
          </p>
          {conditions && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-deca-blue">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Conditions du jour intégrées
              {conditions.isDemo ? ' (données de démonstration)' : ' (Open-Meteo)'}
            </p>
          )}
        </div>
        {onEditCriteria && (
          <button type="button" onClick={onEditCriteria} className="btn-secondary">
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> Modifier mes critères
          </button>
        )}
      </div>

      {recommended.length === 0 ? (
        <EmptyState
          title="Aucun produit ne correspond"
          message="Essayez d’élargir votre budget, de préciser un autre besoin ou de choisir un autre sport."
        />
      ) : (
        <>
          {/* Budget : ce que chaque palier rend accessible */}
          <section aria-label="Ajuster le budget" className="card p-5">
            <h2 className="section-title">Ajuster le budget</h2>
            <div className="mt-4">
              <BudgetSlider
                products={products}
                context={{ sport: criteria.sport, level: criteria.level }}
                value={Number(criteria.budget) || 300}
                onChange={onBudgetChange}
              />
            </div>
          </section>

          {/* Comparaison côte à côte */}
          {topProducts.length >= 2 && (
            <section aria-label="Comparer les produits recommandés">
              <h2 className="section-title">Comparer les meilleurs résultats</h2>
              <div className="mt-4">
                <ProductCompare products={topProducts.slice(0, 3)} />
              </div>
            </section>
          )}

          {/* Produits recommandés + détail du score */}
          <section aria-label="Produits recommandés">
            <h2 className="section-title">Pourquoi ces produits ?</h2>
            <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {recommended.map((result, i) => (
                <div key={result.productId} className="space-y-3">
                  <ProductCard product={result.product} index={i} />
                  <div className="card p-4">
                    <p className="mb-2 flex items-center gap-2 text-sm font-bold text-deca-deep dark:text-white">
                      <Sparkles className="h-4 w-4 text-deca-blue" aria-hidden="true" />
                      Score de pertinence : {result.score}/100
                    </p>
                    <ScoreBreakdown result={result} />
                    <div className="mt-3">
                      <AiProductHint product={result.product} level={criteria.level} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Produits écartés */}
          {excluded.length > 0 && (
            <section aria-label="Produits écartés">
              <h2 className="section-title flex items-center gap-2">
                <Ban className="h-5 w-5 text-amber-500" aria-hidden="true" /> Pourquoi pas ceux-ci ?
              </h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {excluded.map((item) => (
                  <li key={item.productId}>
                    <ScoreBreakdown result={{ ...item, excluded: { code: item.code, reason: item.reason } }} />
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Sélection rapide (mobile) */}
          <section aria-label="Sélection rapide">
            <h2 className="section-title">Sélection rapide</h2>
            <p className="mt-1 text-sm text-deca-deep/60 dark:text-slate-400">
              Gardez ou passez les produits : vos choix affineront les prochaines recommandations.
            </p>
            <div className="mt-4">
              <ProductSwipe results={recommended} />
            </div>
          </section>
        </>
      )}

      {/* Packs prêts à l'emploi */}
      <section aria-label="Packs prêts à l'emploi">
        <PackBuilder products={products} budget={criteria.budget != null ? Number(criteria.budget) : null} />
      </section>

      {/* Compléter mon équipement */}
      <section aria-label="Compléter mon équipement">
        <GearGapSuggestions ownedProducts={ownedProducts} products={products} />
      </section>
    </div>
  );
}
