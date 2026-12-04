import { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCw, Flag, X, Sun, Waves, MonitorSmartphone } from 'lucide-react';
import { formatClock } from '../../utils/format';
import useSessionClock from '../../hooks/useSessionClock';
import useWakeLock from '../../hooks/useWakeLock';

const STATUS_LABEL = {
  active: 'Session en cours',
  paused: 'Session en pause'
};

/**
 * FullscreenSession — mode session plein écran.
 * Gros chronomètre, boutons larges (utilisables à une main), fort contraste.
 * Le maintien de l'écran allumé (Wake Lock) est optionnel et n'est activé que
 * sur demande explicite. Fermeture par Échap ou bouton.
 */
export default function FullscreenSession({ session, onStart, onPause, onResume, onFinish, onClose }) {
  const elapsed = useSessionClock(session);
  const wakeLock = useWakeLock();
  const [wakeEnabled, setWakeEnabled] = useState(false);
  const closeRef = useRef(null);

  const status = session?.status || null;
  const hasSession = Boolean(session && (status === 'active' || status === 'paused'));

  // Échap ferme le mode plein écran ; focus initial sur le bouton de fermeture.
  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Active/désactive le Wake Lock selon le choix de l'utilisateur.
  useEffect(() => {
    if (wakeEnabled) wakeLock.request();
    else wakeLock.release();
    return () => wakeLock.release();
  }, [wakeEnabled]); // eslint-disable-line react-hooks/exhaustive-deps

  const bigBtn = 'btn min-h-[72px] justify-center text-base rounded-2xl';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mode session plein écran"
      className="fixed inset-0 z-50 flex flex-col bg-deca-deep text-white"
    >
      <div className="flex items-center justify-between p-4">
        <span className="badge bg-white/15 text-cyan-100">
          <Waves className="h-3.5 w-3.5" aria-hidden="true" /> Mode session
        </span>
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          className="rounded-xl p-3 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          aria-label="Quitter le mode plein écran"
        >
          <X className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center px-4">
        <p className="text-sm font-semibold uppercase tracking-[0.25em] text-cyan-200">
          {hasSession ? STATUS_LABEL[status] : 'Prêt à surfer'}
        </p>
        <p
          className="mt-2 font-mono text-[18vw] font-black leading-none tabular-nums sm:text-[10rem]"
          aria-live="polite"
          aria-atomic="true"
          aria-label={`Temps écoulé : ${formatClock(elapsed)}`}
        >
          {formatClock(elapsed)}
        </p>
      </div>

      {/* Contrôles larges */}
      <div className="mx-auto grid w-full max-w-xl grid-cols-2 gap-3 p-4">
        <button
          type="button"
          onClick={onStart}
          disabled={hasSession}
          className={`${bigBtn} bg-white text-deca-deep hover:bg-slate-100 disabled:opacity-40`}
          aria-label="Démarrer une session"
        >
          <Play className="h-6 w-6" aria-hidden="true" /> Démarrer
        </button>
        <button
          type="button"
          onClick={onPause}
          disabled={status !== 'active'}
          className={`${bigBtn} bg-white/15 text-white hover:bg-white/25 disabled:opacity-40`}
          aria-label="Mettre la session en pause"
        >
          <Pause className="h-6 w-6" aria-hidden="true" /> Pause
        </button>
        <button
          type="button"
          onClick={onResume}
          disabled={status !== 'paused'}
          className={`${bigBtn} bg-cyan-300 text-deca-deep hover:bg-cyan-200 disabled:opacity-40`}
          aria-label="Reprendre la session"
        >
          <RotateCw className="h-6 w-6" aria-hidden="true" /> Reprendre
        </button>
        <button
          type="button"
          onClick={onFinish}
          disabled={!hasSession}
          className={`${bigBtn} bg-red-500 text-white hover:bg-red-600 disabled:opacity-40`}
          aria-label="Terminer la session"
        >
          <Flag className="h-6 w-6" aria-hidden="true" /> Terminer
        </button>
      </div>

      {/* Wake lock opt-in */}
      <div className="border-t border-white/10 p-4">
        <label className="mx-auto flex max-w-xl items-center justify-between gap-3 text-sm">
          <span className="flex items-center gap-2">
            <Sun className="h-4 w-4 text-amber-300" aria-hidden="true" />
            Garder l'écran allumé pendant la session
          </span>
          {wakeLock.supported ? (
            <input
              type="checkbox"
              className="h-5 w-5 rounded border-white/40 text-cyan-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              checked={wakeEnabled}
              onChange={(e) => setWakeEnabled(e.target.checked)}
            />
          ) : (
            <span className="flex items-center gap-1 text-xs text-white/60">
              <MonitorSmartphone className="h-4 w-4" aria-hidden="true" /> Non pris en charge
            </span>
          )}
        </label>
      </div>
    </div>
  );
}
