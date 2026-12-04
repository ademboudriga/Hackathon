import { useState } from 'react';
import { Sparkles, Volume2, Loader2 } from 'lucide-react';
import { aiApi } from '../../api/endpoints';
import { usePreferences } from '../../context/PreferencesContext';
import { useToast } from '../../context/ToastContext';

const LEVELS = [
  { id: 'beginner', label: 'Débutant' },
  { id: 'intermediate', label: 'Intermédiaire' },
  { id: 'expert', label: 'Expert' }
];

/**
 * SmartDescriptionPanel — l'IA adapte la description du produit au niveau choisi.
 * Fonctionne avec ou sans clé API (mode fallback à base de règles).
 */
export default function SmartDescriptionPanel({ product }) {
  const [level, setLevel] = useState('beginner');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const { speak, speechEnabled } = usePreferences();
  const { notify } = useToast();

  const generate = async (lvl) => {
    setLevel(lvl);
    setLoading(true);
    try {
      const data = await aiApi.productDescription(product.id, lvl);
      setResult(data);
    } catch (e) {
      notify(e.friendlyMessage || 'Génération impossible', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card p-5" aria-labelledby="smart-desc-title">
      <div className="mb-3 flex items-center gap-2">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-ocean-gradient text-white">
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        </span>
        <h2 id="smart-desc-title" className="text-lg font-extrabold text-deca-deep dark:text-white">
          Smart Description IA
        </h2>
      </div>
      <p className="mb-4 text-sm text-deca-deep/70 dark:text-slate-300">
        Choisissez votre niveau : l'IA adapte la description du produit. Les informations proviennent uniquement des données réelles du catalogue.
      </p>

      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Niveau du sportif">
        {LEVELS.map((l) => (
          <button
            key={l.id}
            onClick={() => generate(l.id)}
            aria-pressed={level === l.id}
            className={`chip ${level === l.id ? 'chip-active' : 'text-deca-deep dark:text-slate-200'}`}
          >
            {l.label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="flex items-center gap-2 py-6 text-sm text-deca-deep/70 dark:text-slate-300">
          <Loader2 className="h-4 w-4 animate-spin text-deca-blue" aria-hidden="true" /> Génération de la description…
        </div>
      )}

      {!loading && !result && (
        <p className="rounded-xl bg-deca-foam p-4 text-sm text-deca-deep/80 dark:bg-white/5 dark:text-slate-300">
          Sélectionnez un niveau pour générer une description personnalisée.
        </p>
      )}

      {!loading && result && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="badge bg-deca-blue/10 text-deca-blue dark:bg-deca-blue/20 dark:text-cyan-200">
              Niveau : {result.levelLabel}
            </span>
          </div>

          <div className="whitespace-pre-line rounded-xl border border-deca-deep/10 bg-white p-4 text-sm leading-relaxed text-deca-deep dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
            {result.text}
          </div>

          {Array.isArray(result.keyPoints) && result.keyPoints.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-sm text-deca-deep/80 dark:text-slate-300">
              {result.keyPoints.map((k, i) => <li key={i}>{k}</li>)}
            </ul>
          )}

          {speechEnabled && (
            <button onClick={() => speak(result.text)} className="btn-secondary">
              <Volume2 className="h-4 w-4" aria-hidden="true" /> Écouter la description
            </button>
          )}
        </div>
      )}
    </section>
  );
}
