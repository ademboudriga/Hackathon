import { useCallback, useEffect, useRef, useState } from 'react';
import { X, Star, Smile, ThumbsUp, Meh, Frown, Check, ChevronDown, Backpack, Loader2 } from 'lucide-react';
import { surfApi, favoritesApi, ordersApi } from '../../api/endpoints';
import QuantityStepper from '../smart/QuantityStepper';

const FEELINGS = [
  { id: 'excellent', label: 'Excellent', Icon: Smile },
  { id: 'bien', label: 'Bien', Icon: ThumbsUp },
  { id: 'moyen', label: 'Moyen', Icon: Meh },
  { id: 'difficile', label: 'Difficile', Icon: Frown }
];

/** Étoiles accessibles (radiogroup, navigation clavier flèches). */
function StarPicker({ value, onChange }) {
  const refs = useRef([]);
  const onKeyDown = (e, i) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = Math.min(5, i + 1);
      onChange(next);
      refs.current[next - 1]?.focus();
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      const next = Math.max(1, i - 1);
      onChange(next);
      refs.current[next - 1]?.focus();
    }
  };
  return (
    <div role="radiogroup" aria-label="Note de la session sur 5" className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          ref={(el) => { refs.current[n - 1] = el; }}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} sur 5`}
          tabIndex={value === n || (value == null && n === 1) ? 0 : -1}
          onClick={() => onChange(n)}
          onKeyDown={(e) => onKeyDown(e, n)}
          className="rounded-lg p-1.5 hover:bg-amber-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 dark:hover:bg-amber-950/30"
        >
          <Star className={`h-8 w-8 ${value >= n ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-600'}`} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

/**
 * SessionFinishSheet — fin de session en 3 gestes.
 * 1) note sur 5, 2) ressenti, 3) nombre de vagues. Détails (notes, matériel)
 * facultatifs. Chaque modification est sauvegardée automatiquement (débounce).
 */
export default function SessionFinishSheet({ session, onSaved, onClose }) {
  const [rating, setRating] = useState(session?.rating ?? null);
  const [feeling, setFeeling] = useState(session?.feeling ?? null);
  const [waveCount, setWaveCount] = useState(session?.wave_count ?? 0);
  const [notes, setNotes] = useState(session?.notes ?? '');
  const [gear, setGear] = useState(Array.isArray(session?.gear) ? session.gear : []);
  const [gearOptions, setGearOptions] = useState([]);
  const [showMore, setShowMore] = useState(false);
  const [status, setStatus] = useState('idle');
  const timerRef = useRef(null);
  const closeRef = useRef(null);

  // Chargement du matériel acheté ou favori (liste « journal enrichi »).
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [fav, ord] = await Promise.all([
          favoritesApi.list().catch(() => ({ favorites: [] })),
          ordersApi.list().catch(() => ({ orders: [] }))
        ]);
        const map = new Map();
        (fav.favorites || []).forEach((f) => map.set(String(f.productId), f.name));
        (ord.orders || []).forEach((o) => (o.items || []).forEach((it) => map.set(String(it.productId), it.name)));
        if (alive) setGearOptions([...map].map(([productId, name]) => ({ productId, name })));
      } catch { /* aucun matériel : bloc masqué */ }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current); }, []);

  /** Sauvegarde automatique débouncée des détails. */
  const queueSave = useCallback((patch) => {
    if (!session) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      setStatus('saving');
      try {
        await surfApi.details(session.id, patch);
        setStatus('saved');
        onSaved?.();
      } catch {
        setStatus('error');
      }
    }, 600);
  }, [session, onSaved]);

  const setAndSave = (patch) => {
    queueSave(patch);
  };

  const toggleGear = (productId) => {
    const next = gear.includes(productId) ? gear.filter((g) => g !== productId) : [...gear, productId];
    setGear(next);
    setAndSave({ gear: next });
  };

  const statusLabel = {
    idle: '',
    saving: 'Sauvegarde…',
    saved: 'Enregistré automatiquement',
    error: 'Sauvegarde impossible (réessayez)'
  }[status];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="finish-title"
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-6 shadow-xl sm:rounded-3xl dark:bg-slate-900"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="finish-title" className="text-xl font-extrabold text-deca-deep dark:text-white">
              Session terminée
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Trois gestes rapides — tout est facultatif et sauvegardé au fur et à mesure.
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deca-blue dark:hover:bg-slate-800"
            aria-label="Fermer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Geste 1 — Note */}
        <fieldset className="mt-6">
          <legend className="mb-2 text-sm font-semibold">1. Comment était cette session ?</legend>
          <StarPicker value={rating} onChange={(v) => { setRating(v); setAndSave({ rating: v }); }} />
        </fieldset>

        {/* Geste 2 — Ressenti */}
        <fieldset className="mt-6">
          <legend className="mb-2 text-sm font-semibold">2. Ton ressenti</legend>
          <div className="grid grid-cols-4 gap-2">
            {FEELINGS.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                aria-pressed={feeling === id}
                onClick={() => { setFeeling(id); setAndSave({ feeling: id }); }}
                className={`flex flex-col items-center gap-1 rounded-xl border p-2 text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deca-blue ${
                  feeling === id
                    ? 'border-deca-blue bg-deca-blue/10 text-deca-deep dark:text-white'
                    : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-6 w-6" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        {/* Geste 3 — Vagues */}
        <div className="mt-6">
          <p className="mb-2 text-sm font-semibold">3. Nombre de vagues prises</p>
          <QuantityStepper
            value={waveCount}
            min={0}
            max={999}
            onChange={(v) => { setWaveCount(v); setAndSave({ waveCount: v }); }}
          />
        </div>

        {/* Détails facultatifs */}
        <button
          type="button"
          onClick={() => setShowMore((s) => !s)}
          aria-expanded={showMore}
          className="mt-6 flex w-full items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deca-blue dark:border-slate-700 dark:hover:bg-slate-800"
        >
          <span>Plus de détails (facultatif)</span>
          <ChevronDown className={`h-4 w-4 transition-transform ${showMore ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>

        {showMore && (
          <div className="mt-4 space-y-4">
            {gearOptions.length > 0 && (
              <fieldset>
                <legend className="mb-2 flex items-center gap-2 text-sm font-semibold">
                  <Backpack className="h-4 w-4 text-deca-blue" aria-hidden="true" /> Matériel utilisé
                </legend>
                <div className="grid max-h-44 grid-cols-1 gap-1 overflow-y-auto sm:grid-cols-2">
                  {gearOptions.map((opt) => (
                    <label key={opt.productId} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-slate-300 text-deca-blue"
                        checked={gear.includes(opt.productId)}
                        onChange={() => toggleGear(opt.productId)}
                      />
                      <span className="truncate">{opt.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
            <div>
              <label htmlFor="session-notes" className="mb-2 block text-sm font-semibold">Notes libres</label>
              <textarea
                id="session-notes"
                rows={3}
                value={notes}
                onChange={(e) => { setNotes(e.target.value); setAndSave({ notes: e.target.value }); }}
                placeholder="Sensations, spot, petites améliorations…"
                className="w-full rounded-xl border border-slate-200 p-3 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deca-blue dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
          </div>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          <span role="status" aria-live="polite" className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            {status === 'saving' && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            {status === 'saved' && <Check className="h-3.5 w-3.5 text-emerald-500" aria-hidden="true" />}
            {statusLabel}
          </span>
          <button type="button" onClick={onClose} className="btn bg-deca-blue text-white hover:bg-deca-deep">
            Terminer
          </button>
        </div>
      </div>
    </div>
  );
}
