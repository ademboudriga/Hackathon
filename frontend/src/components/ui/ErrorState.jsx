import { AlertOctagon, RotateCw } from 'lucide-react';
import { toErrorMessage } from '../../lib/errorMessage.js';

/**
 * ErrorState — État d'erreur réutilisable avec action « Réessayer ».
 * Le message est systématiquement converti en chaîne : un objet d'erreur
 * (`{ code, message }`, `Error`, tableau de détails…) ne peut donc jamais être
 * rendu directement dans le JSX (source de l'erreur React #31).
 */
export default function ErrorState({ title = 'Une erreur est survenue', message, onRetry, onRetryLabel = 'Réessayer' }) {
  const text = message == null ? '' : toErrorMessage(message, '');

  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-red-500/30 bg-red-50 py-12 px-6 text-center dark:bg-red-950/40"
    >
      <div className="grid h-14 w-14 place-items-center rounded-full bg-red-500/15 text-red-600 dark:text-red-300">
        <AlertOctagon className="h-7 w-7" aria-hidden="true" />
      </div>
      <h3 className="text-lg font-bold text-red-800 dark:text-red-100">{title}</h3>
      {text && <p className="max-w-md text-sm text-red-700/80 dark:text-red-200/80">{text}</p>}
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-secondary mt-1">
          <RotateCw className="h-4 w-4" aria-hidden="true" /> {onRetryLabel}
        </button>
      )}
    </div>
  );
}
