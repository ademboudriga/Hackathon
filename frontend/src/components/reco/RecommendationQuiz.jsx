import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Waves, Trophy, Wallet, Target, SlidersHorizontal, Sparkles, Check } from 'lucide-react';
import { formatPrice } from '../../utils/format';
import { usePreferences } from '../../context/PreferencesContext';

/**
 * RecommendationQuiz — Questionnaire conversationnel en 4 étapes.
 * -----------------------------------------------------------------------------
 * Sport → Niveau → Budget → Besoins. Cartes sélectionnables, navigation clavier
 * (boutons focusables, flèches gérées par l'ordre du DOM), retour arrière et
 * résumé final. Le formulaire « avancé » reste disponible via `onUseAdvanced`.
 * Aucune donnée inventée : les choix proviennent du profil/catalogue.
 */

const SPORTS = [
  { id: 'surf', label: 'Surf', hint: 'Planches, combinaisons, accessoires' },
  { id: 'bodyboard', label: 'Bodyboard', hint: 'Planches et palmes' },
  { id: 'running', label: 'Running', hint: 'Chaussures, textiles' },
  { id: 'vélo', label: 'Vélo', hint: 'Cyclisme, VTT' },
  { id: 'natation', label: 'Natation', hint: 'Maillots, lunettes' }
];

const LEVELS = [
  { id: 'débutant', label: 'Débutant', hint: 'Mes premières sessions' },
  { id: 'intermédiaire', label: 'Intermédiaire', hint: 'Je progresse régulièrement' },
  { id: 'expert', label: 'Expert', hint: 'Je recherche la performance' }
];

const NEED_CHIPS = ['Débuter', 'Progression', 'Entretien', 'Sécurité', 'Eau froide', 'Protection solaire'];

export default function RecommendationQuiz({ initialValues = {}, onComplete, onUseAdvanced }) {
  const { antiOverload } = usePreferences();
  const [step, setStep] = useState(0);
  const [values, setValues] = useState({
    sport: initialValues.sport || 'surf',
    level: initialValues.level || 'débutant',
    budget: initialValues.budget || 300,
    needs: initialValues.needs || ''
  });

  const set = (key, value) => setValues((v) => ({ ...v, [key]: value }));

  const steps = useMemo(() => [
    { key: 'sport', title: 'Quel sport pratiquez-vous ?', icon: Waves },
    { key: 'level', title: 'Quel est votre niveau ?', icon: Trophy },
    { key: 'budget', title: 'Quel est votre budget ?', icon: Wallet },
    { key: 'needs', title: 'Avez-vous des besoins particuliers ?', icon: Target }
  ], []);

  const current = steps[step];
  const isLast = step === steps.length - 1;

  const next = () => setStep((s) => Math.min(s + 1, steps.length - 1));
  const prev = () => setStep((s) => Math.max(s - 1, 0));

  const finish = () => {
    if (typeof onComplete === 'function') onComplete({ ...values, budget: Number(values.budget) });
  };

  return (
    <div className="card p-5">
      {/* En-tête + progression */}
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-bold text-deca-deep dark:text-white">
          <Sparkles className="h-5 w-5 text-deca-blue" aria-hidden="true" /> Assistant express
        </h3>
        <button type="button" onClick={onUseAdvanced} className="flex items-center gap-1.5 text-xs font-semibold text-deca-blue hover:underline">
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" /> Mode avancé
        </button>
      </div>

      <ol className="mt-3 flex items-center gap-1.5" aria-label="Étapes du questionnaire">
        {steps.map((s, i) => (
          <li key={s.key} className="flex-1">
            <span
              className={`block h-1.5 rounded-full ${i <= step ? 'bg-deca-blue' : 'bg-deca-deep/15 dark:bg-white/15'}`}
              aria-hidden="true"
            />
            <span className="sr-only">{`Étape ${i + 1} : ${s.title}${i === step ? ' (en cours)' : i < step ? ' (terminée)' : ''}`}</span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-xs font-semibold uppercase tracking-wide text-deca-blue">
        Étape {step + 1} sur {steps.length}
      </p>

      <motion.div
        key={current.key}
        initial={antiOverload ? false : { opacity: 0, x: 12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={antiOverload ? { duration: 0 } : { duration: 0.25 }}
        className="mt-3"
      >
        <fieldset>
          <legend className="flex items-center gap-2 text-base font-bold text-deca-deep dark:text-white">
            <current.icon className="h-4 w-4 text-deca-blue" aria-hidden="true" /> {current.title}
          </legend>

          <div className="mt-3" role="group" aria-label={current.title}>
            {current.key === 'sport' && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {SPORTS.map((sport) => (
                  <OptionCard
                    key={sport.id}
                    selected={values.sport === sport.id}
                    label={sport.label}
                    hint={sport.hint}
                    onSelect={() => set('sport', sport.id)}
                  />
                ))}
              </div>
            )}

            {current.key === 'level' && (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {LEVELS.map((level) => (
                  <OptionCard
                    key={level.id}
                    selected={values.level === level.id}
                    label={level.label}
                    hint={level.hint}
                    onSelect={() => set('level', level.id)}
                  />
                ))}
              </div>
            )}

            {current.key === 'budget' && (
              <div>
                <label htmlFor="quiz-budget" className="label">
                  Budget maximum : <strong className="text-deca-deep dark:text-white">{formatPrice(Number(values.budget))}</strong>
                </label>
                <input
                  id="quiz-budget"
                  type="range"
                  min={50}
                  max={1500}
                  step={10}
                  value={values.budget}
                  onChange={(e) => set('budget', Number(e.target.value))}
                  className="w-full accent-deca-blue"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  {[200, 300, 500, 800].map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => set('budget', b)}
                      aria-pressed={Number(values.budget) === b}
                      className={`chip ${Number(values.budget) === b ? 'bg-deca-blue text-white' : 'bg-deca-blue/10 text-deca-blue dark:bg-white/10 dark:text-cyan-200'}`}
                    >
                      {formatPrice(b)}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {current.key === 'needs' && (
              <div>
                <label htmlFor="quiz-needs" className="label">Besoins (optionnel)</label>
                <input
                  id="quiz-needs"
                  type="text"
                  value={values.needs}
                  onChange={(e) => set('needs', e.target.value)}
                  placeholder="ex : débuter, progression, eau froide…"
                  className="input"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  {NEED_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => set('needs', values.needs ? `${values.needs}, ${chip.toLowerCase()}` : chip.toLowerCase())}
                      className="chip bg-deca-blue/10 text-deca-blue dark:bg-white/10 dark:text-cyan-200"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </fieldset>

        {/* Résumé sur la dernière étape */}
        {isLast && (
          <div className="mt-4 rounded-xl bg-deca-blue/5 p-3 text-sm dark:bg-white/5">
            <p className="font-semibold text-deca-deep dark:text-white">Récapitulatif</p>
            <ul className="mt-1 space-y-0.5 text-deca-deep/80 dark:text-slate-300">
              <li>Sport : {SPORTS.find((s) => s.id === values.sport)?.label || values.sport}</li>
              <li>Niveau : {LEVELS.find((l) => l.id === values.level)?.label || values.level}</li>
              <li>Budget : {formatPrice(Number(values.budget))}</li>
              <li>Besoins : {values.needs || 'non précisés'}</li>
            </ul>
          </div>
        )}
      </motion.div>

      {/* Navigation */}
      <div className="mt-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={prev}
          disabled={step === 0}
          className="btn-secondary disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Retour
        </button>

        {isLast ? (
          <button type="button" onClick={finish} className="btn-primary">
            <Check className="h-4 w-4" aria-hidden="true" /> Voir mes recommandations
          </button>
        ) : (
          <button type="button" onClick={next} className="btn-primary">
            Suivant <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}

function OptionCard({ selected, label, hint, onSelect }) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`rounded-xl border p-3 text-left transition-colors focus-visible:ring-2 ${
        selected
          ? 'border-deca-blue bg-deca-blue/10 dark:border-cyan-400/40 dark:bg-white/5'
          : 'border-deca-deep/15 hover:border-deca-blue/40 dark:border-white/15'
      }`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="font-semibold text-deca-deep dark:text-white">{label}</span>
        {selected && <Check className="h-4 w-4 text-deca-blue" aria-hidden="true" />}
      </span>
      {hint && <span className="mt-0.5 block text-xs text-deca-deep/60 dark:text-slate-400">{hint}</span>}
    </button>
  );
}
