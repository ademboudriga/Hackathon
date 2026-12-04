import { Sparkles, TrendingUp, Lock } from 'lucide-react';
import { computeInsights } from '../../lib/sessionInsights';

/**
 * SessionInsights — tendances calculées à partir de l'historique réel.
 * En dessous de 5 sessions terminées, un message indique combien en manquent.
 */
export default function SessionInsights({ sessions }) {
  const { ready, total, required, remaining, insights } = computeInsights(sessions);

  return (
    <section aria-label="Vos tendances" className="card p-5">
      <h3 className="flex items-center gap-2 font-semibold">
        <Sparkles className="h-4 w-4 text-deca-blue" aria-hidden="true" /> Vos tendances
      </h3>

      {!ready ? (
        <div className="mt-3">
          <p className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <Lock className="h-4 w-4" aria-hidden="true" />
            Encore <strong>{remaining}</strong> session{remaining > 1 ? 's' : ''} pour débloquer vos insights.
          </p>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={required}
            aria-valuenow={total}
            aria-label={`Progression : ${total} sur ${required} sessions`}
            className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
          >
            <div className="h-full rounded-full bg-deca-blue" style={{ width: `${Math.min(100, (total / required) * 100)}%` }} />
          </div>
          <p className="mt-1 text-xs text-slate-500">{total} / {required} sessions terminées</p>
        </div>
      ) : insights.length === 0 ? (
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
          Assez de sessions enregistrées, mais pas encore de tendance nette. Continuez à noter vos sessions.
        </p>
      ) : (
        <ul className="mt-3 space-y-3">
          {insights.map((insight) => (
            <li key={insight.id} className="flex gap-3">
              <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-deca-deep dark:text-white">{insight.title}</p>
                <p className="text-sm text-slate-600 dark:text-slate-300">{insight.detail}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
