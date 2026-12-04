import { Info, ShieldCheck, AlertTriangle, AlertOctagon } from 'lucide-react';
import EmptyState from '../ui/EmptyState';

/** Styles et icônes par niveau de gravité. */
const SEVERITY = {
  info: {
    icon: Info,
    wrapper: 'border-deca-blue/30 bg-deca-foam text-deca-deep dark:bg-deca-navy/60 dark:text-slate-100',
    title: 'text-deca-deep dark:text-cyan-200'
  },
  low: {
    icon: ShieldCheck,
    wrapper: 'border-emerald-400/40 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100',
    title: 'text-emerald-800 dark:text-emerald-200'
  },
  medium: {
    icon: AlertTriangle,
    wrapper: 'border-amber-400/50 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100',
    title: 'text-amber-800 dark:text-amber-200'
  },
  high: {
    icon: AlertOctagon,
    wrapper: 'border-red-400/50 bg-red-50 text-red-900 dark:bg-red-950/40 dark:text-red-100',
    title: 'text-red-800 dark:text-red-200'
  }
};

const SEVERITY_LABEL = {
  info: 'Information',
  low: 'Précaution',
  medium: 'Attention',
  high: 'Danger'
};

/**
 * SafetyAlerts — Conseils de sécurité colorés selon la gravité.
 */
export default function SafetyAlerts({ alerts }) {
  const list = Array.isArray(alerts) ? alerts : [];

  return (
    <section aria-label="Conseils de sécurité" className="space-y-3">
      <h3 className="flex items-center gap-2 text-lg font-bold text-deca-deep dark:text-white">
        <ShieldCheck className="h-5 w-5 text-deca-blue" aria-hidden="true" />
        Conseils de sécurité
      </h3>

      {list.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="Aucun conseil de sécurité"
          message="Aucune alerte spécifique pour ces conditions. Restez toujours prudent et surveillez les drapeaux de baignade."
        />
      ) : (
        <ul className="space-y-2">
          {list.map((alert, i) => {
            const style = SEVERITY[alert.severity] || SEVERITY.info;
            const Icon = style.icon;
            return (
              <li
                key={`${alert.type || 'alert'}-${i}`}
                className={`flex items-start gap-3 rounded-xl border p-4 ${style.wrapper}`}
              >
                <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className={`text-xs font-bold uppercase tracking-wide ${style.title}`}>
                    {SEVERITY_LABEL[alert.severity] || 'Information'}
                  </p>
                  <p className="text-sm">{alert.message}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
