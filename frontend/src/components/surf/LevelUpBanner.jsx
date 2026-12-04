import { useState } from 'react';
import { ArrowUpCircle, Check, Loader2 } from 'lucide-react';
import { suggestLevelUp } from '../../lib/sessionInsights';
import { levelLabel } from '../../utils/format';

/**
 * LevelUpBanner — propose un passage de niveau lorsque l'historique réel le
 * justifie (15 sessions bien notées). Le profil n'est mis à jour qu'après
 * confirmation explicite de l'utilisateur.
 */
export default function LevelUpBanner({ sessions, level, onConfirm }) {
  const proposal = suggestLevelUp(sessions, level);
  const [busy, setBusy] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (!proposal) return null;

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm?.(proposal.to);
    } finally {
      setBusy(false);
    }
  };

  if (proposal.eligible && !dismissed) {
    return (
      <section
        aria-label="Proposition de passage de niveau"
        className="card border-2 border-emerald-300 bg-emerald-50 p-5 dark:border-emerald-800 dark:bg-emerald-950/30"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <ArrowUpCircle className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" aria-hidden="true" />
            <div>
              <p className="font-bold text-deca-deep dark:text-white">
                Prêt pour le niveau {levelLabel(proposal.to)} ?
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Tu as {proposal.wellRated} sessions bien notées. Le passage met à jour ton profil et adapte
                les recommandations et descriptions produits.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setDismissed(true)} className="btn bg-white text-deca-deep hover:bg-slate-100 dark:bg-slate-800 dark:text-white">
              Plus tard
            </button>
            <button type="button" onClick={confirm} disabled={busy} className="btn bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Check className="h-4 w-4" aria-hidden="true" />}
              Passer à {levelLabel(proposal.to)}
            </button>
          </div>
        </div>
      </section>
    );
  }

  // Progression vers le niveau suivant (information).
  return (
    <section aria-label="Progression de niveau" className="card p-4">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">Progression vers {levelLabel(proposal.to)}</span>
        <span className="text-slate-600 dark:text-slate-300">{proposal.wellRated} / {proposal.required} sessions bien notées</span>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={proposal.required}
        aria-valuenow={proposal.wellRated}
        aria-label={`${proposal.wellRated} sur ${proposal.required} sessions bien notées vers le niveau ${levelLabel(proposal.to)}`}
        className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
      >
        <div
          className="h-full rounded-full bg-deca-blue"
          style={{ width: `${Math.min(100, (proposal.wellRated / proposal.required) * 100)}%` }}
        />
      </div>
    </section>
  );
}
