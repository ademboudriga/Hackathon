import { Play, Pause, RotateCw, Flag, Waves } from 'lucide-react';
import { formatClock } from '../../utils/format';
import useSessionClock from '../../hooks/useSessionClock';

const STATUS_LABEL = {
  active: 'Session en cours',
  paused: 'Session en pause',
  finished: 'Session terminée'
};

const RING_R = 52;
const RING_C = 2 * Math.PI * RING_R;

/**
 * SessionTimer — chronomètre temps réel d'une session de surf.
 * L'affichage du temps est délégué au hook `useSessionClock` (pauses incluses).
 */
export default function SessionTimer({ session, onStart, onPause, onResume, onFinish }) {
  const elapsed = useSessionClock(session);

  const status = session?.status || null;
  const hasSession = Boolean(session && (status === 'active' || status === 'paused'));

  const pct = (elapsed % 60) / 60;

  return (
    <div className="relative overflow-hidden rounded-3xl bg-ocean-gradient p-6 text-white shadow-card sm:p-8">
      <Waves className="pointer-events-none absolute -right-6 -top-6 h-48 w-48 text-white/10" aria-hidden="true" />

      <div className="relative z-10 flex flex-col items-center gap-6 lg:flex-row lg:justify-between">
        {/* Chronomètre */}
        <div className="flex flex-col items-center gap-4">
          <div className="relative grid h-56 w-56 place-items-center sm:h-64 sm:w-64">
            <svg viewBox="0 0 120 120" className="absolute inset-0 h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="60" cy="60" r={RING_R} className="fill-none stroke-white/20" strokeWidth="4" />
              <circle
                cx="60" cy="60" r={RING_R}
                className="fill-none stroke-cyan-300"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={RING_C}
                strokeDashoffset={RING_C * (1 - pct)}
              />
            </svg>
            <div className="text-center">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-200">
                {hasSession ? STATUS_LABEL[status] : 'Prêt à surfer'}
              </p>
              <p
                className="mt-1 font-mono text-5xl font-black tabular-nums sm:text-6xl"
                aria-live="polite"
                aria-atomic="true"
                aria-label={`Temps écoulé : ${formatClock(elapsed)}`}
              >
                {formatClock(elapsed)}
              </p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="w-full max-w-sm">
          <p className="mb-3 text-sm text-white/80">
            {hasSession
              ? 'Votre session est chronométrée. Pause et reprise sont prises en compte dans la durée.'
              : 'Démarrez une session pour suivre votre temps de pratique et enregistrer les conditions du moment.'}
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onStart}
              disabled={hasSession}
              className="btn bg-white text-deca-deep hover:bg-slate-100 disabled:opacity-40"
              aria-label="Démarrer une session"
            >
              <Play className="h-4 w-4" aria-hidden="true" /> Démarrer
            </button>
            <button
              type="button"
              onClick={onPause}
              disabled={status !== 'active'}
              className="btn bg-deca-deep/40 text-white hover:bg-deca-deep/60 disabled:opacity-40"
              aria-label="Mettre la session en pause"
            >
              <Pause className="h-4 w-4" aria-hidden="true" /> Pause
            </button>
            <button
              type="button"
              onClick={onResume}
              disabled={status !== 'paused'}
              className="btn bg-cyan-300 text-deca-deep hover:bg-cyan-200 disabled:opacity-40"
              aria-label="Reprendre la session"
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" /> Reprendre
            </button>
            <button
              type="button"
              onClick={onFinish}
              disabled={!hasSession}
              className="btn bg-red-500 text-white hover:bg-red-600 disabled:opacity-40"
              aria-label="Terminer la session"
            >
              <Flag className="h-4 w-4" aria-hidden="true" /> Terminer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
