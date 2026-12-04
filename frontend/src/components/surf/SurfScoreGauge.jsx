import { useMemo } from 'react';
import { Waves, Info } from 'lucide-react';
import { computeSurfScore } from '../../lib/surfScore';
import { levelLabel } from '../../utils/format';

/**
 * SurfScoreGauge — Jauge « en forme de vague » du score de surf (0-100).
 * -----------------------------------------------------------------------------
 * Le score est calculé par la fonction PURE `computeSurfScore` (voir
 * src/lib/surfScore.js) : aucune donnée n'est inventée ici, le composant ne fait
 * qu'afficher le résultat. Si aucune donnée exploitable n'est disponible, la
 * jauge ne s'affiche pas (fondu dans un message d'indisponibilité).
 *
 * Accessibilité :
 *  - l'ensemble de la jauge expose un `role="img"` + libellé textuel complet ;
 *  - la phrase explicative dynamique est annoncée via aria-live ;
 *  - chaque facteur est un `role="meter"` avec valeur numérique ;
 *  - animations désactivées par prefers-reduced-motion et mode anti-surcharge.
 */

/** Couleur hexadécimale associée à un score (cohérente avec scoreColorClass). */
function scoreHex(score) {
  if (score >= 80) return '#10b981'; // émeraude
  if (score >= 60) return '#84cc16'; // lime
  if (score >= 40) return '#f59e0b'; // ambre
  if (score >= 20) return '#f97316'; // orange
  return '#ef4444'; // rouge
}

const LABEL_CHIP = {
  Excellent: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
  Bon: 'bg-lime-100 text-lime-800 dark:bg-lime-500/20 dark:text-lime-200',
  Moyen: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
  Faible: 'bg-orange-100 text-orange-800 dark:bg-orange-500/20 dark:text-orange-200',
  Déconseillé: 'bg-red-100 text-red-800 dark:bg-red-500/20 dark:text-red-200'
};

/** Vague décorative : chemin répétable rempli avec la couleur du score. */
function WaveTop({ color }) {
  return (
    <svg
      viewBox="0 0 200 12"
      preserveAspectRatio="none"
      className="absolute left-0 -top-[10px] h-[12px] w-[200%] wave-layer--front"
      aria-hidden="true"
    >
      <path
        d="M0 6 Q 12.5 0 25 6 T 50 6 T 75 6 T 100 6 T 125 6 T 150 6 T 175 6 T 200 6 V 12 H 0 Z"
        fill={color}
      />
    </svg>
  );
}

export default function SurfScoreGauge({ environment, level, spotOrientationDeg, isDemo }) {
  const result = useMemo(
    () => computeSurfScore(environment, { level, spotOrientationDeg }),
    [environment, level, spotOrientationDeg]
  );

  // Aucune donnée exploitable : on n'affiche pas de jauge (pas de valeur inventée).
  if (!result.factors.length) {
    return (
      <div className="card flex items-center gap-3 p-5 text-sm text-deca-deep/70 dark:text-slate-300">
        <Info className="h-5 w-5 shrink-0 text-deca-blue" aria-hidden="true" />
        Score indisponible : les conditions nécessaires ne sont pas disponibles pour l'instant.
      </div>
    );
  }

  const { score, label, summary, factors } = result;
  const color = scoreHex(score);
  const waterLabel = `Score de surf ${score} sur 100, conditions ${label.toLowerCase()}. ${summary}`;

  return (
    <div className="card overflow-hidden p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-bold text-deca-deep dark:text-white">
          <Waves className="h-5 w-5 text-deca-blue" aria-hidden="true" /> Score de surf du jour
        </h3>
        {isDemo && (
          <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
            Démonstration
          </span>
        )}
      </div>

      <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-stretch">
        {/* Jauge en forme de vague */}
        <div
          role="img"
          aria-label={waterLabel}
          className="wave-gauge relative h-40 w-full shrink-0 overflow-hidden rounded-2xl bg-deca-deep/5 sm:w-40 dark:bg-white/10"
        >
          {/* Niveau d'eau : hauteur proportionnelle au score */}
          <div
            className="absolute inset-x-0 bottom-0"
            style={{ height: `${Math.max(6, score)}%`, transition: 'height 900ms ease' }}
          >
            <WaveTop color={color} />
            <div className="h-full w-full" style={{ backgroundColor: color }} />
          </div>
          <div className="relative z-10 grid h-full place-items-center text-center">
            <div>
              <p className="text-4xl font-black tabular-nums text-white drop-shadow-sm sm:text-5xl">{score}</p>
              <p className="text-xs font-bold uppercase tracking-widest text-white/90">/ 100</p>
            </div>
          </div>
        </div>

        {/* Détail */}
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`badge ${LABEL_CHIP[label] || LABEL_CHIP.Moyen}`}>{label}</span>
            {level && <span className="badge bg-deca-blue/10 text-deca-blue dark:bg-white/10 dark:text-cyan-200">Niveau {levelLabel(level)}</span>}
          </div>
          <p aria-live="polite" className="text-sm text-deca-deep/80 dark:text-slate-300">
            {summary}
          </p>
        </div>
      </div>

      {/* Détail par facteur — masqué en mode anti-surcharge */}
      <ul className="secondary-detail mt-5 space-y-2.5">
        {factors.map((f) => {
          const pct = Math.round(f.subScore * 100);
          return (
            <li
              key={f.key}
              role="meter"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${f.label} : ${f.value != null ? f.value : '—'}${f.unit ? ' ' + f.unit : ''}, qualité ${pct}%`}
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-deca-deep dark:text-slate-200">{f.label}</span>
                <span className="tabular-nums text-deca-deep/60 dark:text-slate-400">
                  {f.value != null ? `${f.value}${f.unit ? ' ' + f.unit : ''}` : '—'}
                  <span className="ml-2 font-semibold">poids {Math.round(f.weight * 100)}%</span>
                </span>
              </div>
              <div className="mt-1 h-2 overflow-hidden rounded-full bg-deca-deep/10 dark:bg-white/10">
                <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: scoreHex(pct) }} />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
