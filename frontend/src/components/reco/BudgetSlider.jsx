import { useMemo } from 'react';
import { TrendingUp, Info } from 'lucide-react';
import { budgetMilestones } from '../../lib/recommendation';
import { formatPrice } from '../../utils/format';

/**
 * BudgetSlider — Curseur de budget avec paliers « ce que vous gagnez ».
 * -----------------------------------------------------------------------------
 * Montre en direct, à chaque palier, le nombre de produits supplémentaires
 * rendus accessibles et le meilleur produit débloqué. Calcul via `budgetMilestones`
 * (fonction pure), à partir des produits RÉELS du catalogue.
 */
export default function BudgetSlider({
  products = [],
  context = {},
  value = 300,
  onChange,
  min = 50,
  max = 1500,
  step = 10,
  tiers = [100, 200, 300, 500, 800, 1500]
}) {
  const milestones = useMemo(
    () => budgetMilestones(products, context, tiers),
    [products, context, tiers]
  );

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="budget-slider" className="label">
          Budget maximum : <strong className="text-deca-deep dark:text-white">{formatPrice(Number(value))}</strong>
        </label>
        <input
          id="budget-slider"
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange && onChange(Number(e.target.value))}
          className="w-full accent-deca-blue"
          aria-describedby="budget-slider-hint"
        />
        <p id="budget-slider-hint" className="mt-1 flex items-center gap-1.5 text-[11px] text-deca-deep/50 dark:text-slate-500">
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
          Déplacez le curseur pour voir ce que chaque palier rend accessible.
        </p>
      </div>

      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Gains par palier de budget">
        {milestones.map((m) => {
          const reached = Number(value) >= m.budget;
          const isCurrent = Number(value) >= m.budget && Number(value) < (milestones[milestones.indexOf(m) + 1]?.budget ?? Infinity);
          return (
            <li
              key={m.budget}
              className={`rounded-xl border p-2.5 text-xs transition-colors ${
                reached
                  ? 'border-deca-blue/40 bg-deca-blue/5 dark:border-cyan-400/30 dark:bg-white/5'
                  : 'border-deca-deep/10 opacity-70 dark:border-white/10'
              } ${isCurrent ? 'ring-2 ring-deca-blue/40' : ''}`}
            >
              <p className="font-bold text-deca-deep dark:text-white">{formatPrice(m.budget)}</p>
              <p className="mt-0.5 text-deca-deep/70 dark:text-slate-300">{m.count} produit(s) accessible(s)</p>
              {reached && m.gain > 0 && (
                <p className="mt-0.5 flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
                  <TrendingUp className="h-3 w-3" aria-hidden="true" />+{m.gain} vs palier précédent
                </p>
              )}
              {reached && m.best && (
                <p className="mt-0.5 text-deca-deep/60 dark:text-slate-400">
                  Meilleur : {m.best.name} ({formatPrice(m.best.price)})
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
