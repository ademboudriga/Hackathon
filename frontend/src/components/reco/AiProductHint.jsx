import { useState } from 'react';
import { Sparkles, Loader2, Info } from 'lucide-react';
import { aiApi } from '../../api/endpoints';

/**
 * AiProductHint — Explication IA courte par produit.
 * -----------------------------------------------------------------------------
 * Interroge l'endpoint « product-question » (données STRICTEMENT limitées à la
 * fiche du catalogue). Si l'information est absente, la réponse standard
 * « Cette information n'est pas disponible. » est affichée. En cas d'échec de
 * l'API, on retombe sur ce même message (pas de contenu inventé).
 */

const QUESTION = 'En une phrase simple, à qui ce produit est-il destiné et en quoi est-il adapté à la pratique du surf ?';
const UNAVAILABLE = "Cette information n'est pas disponible.";

export default function AiProductHint({ product, level, className = '' }) {
  const [state, setState] = useState('idle'); // idle | loading | done | error
  const [answer, setAnswer] = useState('');

  if (!product) return null;

  const ask = async () => {
    setState('loading');
    try {
      const data = await aiApi.productQuestion(product.id, QUESTION, level);
      const text = data && typeof data.answer === 'string' ? data.answer.trim() : '';
      setAnswer(text || UNAVAILABLE);
      setState('done');
    } catch {
      setAnswer(UNAVAILABLE);
      setState('error');
    }
  };

  return (
    <div className={`text-xs ${className}`}>
      {state === 'idle' && (
        <button
          type="button"
          onClick={ask}
          className="inline-flex items-center gap-1.5 font-semibold text-deca-blue hover:underline"
          aria-label={`Demander une explication sur ${product.name}`}
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Explication express
        </button>
      )}

      {state === 'loading' && (
        <span className="inline-flex items-center gap-1.5 text-deca-deep/60 dark:text-slate-400">
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Rédaction…
        </span>
      )}

      {(state === 'done' || state === 'error') && (
        <p aria-live="polite" className="flex items-start gap-1.5 rounded-lg bg-deca-blue/5 px-2.5 py-2 text-deca-deep/80 dark:bg-white/5 dark:text-slate-300">
          {state === 'error'
            ? <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" aria-hidden="true" />
            : <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-deca-blue" aria-hidden="true" />}
          <span>{state === 'error' ? UNAVAILABLE : answer}</span>
        </p>
      )}
    </div>
  );
}
