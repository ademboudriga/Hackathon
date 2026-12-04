import { motion } from 'framer-motion';
import { HelpCircle, Ban, CheckCircle2 } from 'lucide-react';
import { usePreferences } from '../../context/PreferencesContext';

/**
 * ScoreBreakdown — Détail du score de pertinence d'un produit.
 * -----------------------------------------------------------------------------
 * Accessible : chaque barre est un role="meter" (valeur + intitulé textuel) ;
 * la raison « Pourquoi ce produit ? » est fournie ; un produit écarté affiche
 * « Pourquoi pas celui-ci ? ». Aucune donnée n'est inventée : les critères
 * affichés proviennent exclusivement du calcul (scoreProduct).
 */

const CRITERION_HINT = {
  sport: 'correspondance avec le sport demandé',
  level: 'adéquation avec votre niveau',
  budget: 'prix par rapport à votre budget',
  conditions: 'compatibilité avec les conditions du spot',
  needs: 'correspondance avec vos besoins exprimés',
  history: 'affinité avec vos favoris et sessions passées'
};

function MeterBar({ criterion, index }) {
  const { antiOverload } = usePreferences();
  const percent = Math.round(criterion.subScore * 100);
  const weightPercent = Math.round(criterion.weight * 100);

  return (
    <li className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-deca-deep dark:text-white">{criterion.label}</span>
        <span className="text-deca-deep/60 dark:text-slate-400">
          poids {weightPercent}% · {percent}%
        </span>
      </div>
      <div
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={`${criterion.label} : ${percent} sur 100 (${CRITERION_HINT[criterion.key] || ''})`}
        className="h-2.5 w-full overflow-hidden rounded-full bg-deca-deep/10 dark:bg-white/10"
      >
        <motion.span
          initial={antiOverload ? false : { width: 0 }}
          animate={{ width: `${percent}%` }}
          transition={antiOverload ? { duration: 0 } : { duration: 0.5, delay: index * 0.05 }}
          className={`block h-full rounded-full ${percent >= 70 ? 'bg-emerald-500' : percent >= 40 ? 'bg-amber-500' : 'bg-orange-500'}`}
        />
      </div>
      <p className="text-[11px] text-deca-deep/50 dark:text-slate-500">
        {CRITERION_HINT[criterion.key] || criterion.label} — contribution {criterion.contribution} pts.
      </p>
    </li>
  );
}

export default function ScoreBreakdown({ result, className = '' }) {
  if (!result) return null;

  if (result.excluded) {
    return (
      <div className={`rounded-xl border border-amber-500/30 bg-amber-50 p-3 text-sm dark:bg-amber-950/30 ${className}`}>
        <p className="flex items-start gap-2 font-semibold text-amber-900 dark:text-amber-100">
          <Ban className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          Pourquoi pas celui-ci ?
        </p>
        <p className="mt-1 text-amber-800/90 dark:text-amber-200/90">{result.reason}</p>
      </div>
    );
  }

  const { criteria = [], reason } = result;

  return (
    <div className={`space-y-3 ${className}`}>
      <p className="flex items-start gap-2 rounded-lg bg-deca-blue/5 px-3 py-2 text-sm text-deca-deep/85 dark:bg-white/5 dark:text-slate-200">
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-deca-blue" aria-hidden="true" />
        <span><strong className="font-semibold">Pourquoi ce produit ?</strong> {reason}</span>
      </p>

      {criteria.length > 0 ? (
        <ul className="space-y-3">
          {criteria.map((criterion, index) => (
            <MeterBar key={criterion.key} criterion={criterion} index={index} />
          ))}
        </ul>
      ) : (
        <p className="flex items-center gap-2 text-xs text-deca-deep/60 dark:text-slate-400">
          <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
          Aucun critère exploitable : renseignez un sport, un niveau ou un budget pour affiner le score.
        </p>
      )}
    </div>
  );
}
