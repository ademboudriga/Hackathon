import {
  Sun, Thermometer, Wind, Waves, Droplets, RefreshCw, Info, Gauge, Compass
} from 'lucide-react';
import Skeleton from '../ui/Skeleton';
import EmptyState from '../ui/EmptyState';

/** Affiche une valeur numérique avec unité, ou « — ». */
function metric(value, unit = '', digits = 1) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  const n = Number(value);
  const formatted = Number.isInteger(n) ? String(n) : n.toFixed(digits);
  return unit ? `${formatted} ${unit}` : formatted;
}

/** Convertit une direction en points cardinaux. */
function windDirectionLabel(deg) {
  if (deg == null || Number.isNaN(Number(deg))) return '—';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
  return dirs[Math.round(Number(deg) / 45) % 8];
}

/** Couleurs associées au niveau des conditions de surf. */
const LEVEL_STYLE = {
  faibles: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-white/10 dark:text-slate-200 dark:border-white/20',
  bonnes: 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-500/30',
  exigeantes: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-200 dark:border-amber-500/30',
  dangereuses: 'bg-red-50 text-red-800 border-red-300 dark:bg-red-950/50 dark:text-red-200 dark:border-red-500/30'
};

const LEVEL_VALUE = {
  faibles: 'bg-slate-500',
  bonnes: 'bg-emerald-500',
  exigeantes: 'bg-amber-500',
  dangereuses: 'bg-red-500'
};

function StatCard({ icon: Icon, label, value, accent = 'text-deca-blue', bg = 'bg-deca-blue/10', hint }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${bg} ${accent}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-deca-deep/60 dark:text-slate-400">{label}</p>
        <p className="truncate text-lg font-bold text-deca-deep dark:text-white">{value}</p>
        {hint && <p className="truncate text-[11px] text-deca-deep/50 dark:text-slate-500">{hint}</p>}
      </div>
    </div>
  );
}

/**
 * EnvironmentPanel — Conditions marines et météo détaillées.
 * Les données simulées sont explicitement signalées (isDemo).
 */
export default function EnvironmentPanel({ environment, loading, onRefresh }) {
  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-14 w-full" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-20" count={8} />
        </div>
      </div>
    );
  }

  if (!environment) {
    return (
      <EmptyState
        icon={Waves}
        title="Conditions indisponibles"
        message="Impossible de récupérer les conditions marines pour le moment."
      />
    );
  }

  const { weather = {}, marine = {}, surfCondition } = environment;
  const level = (surfCondition?.level || '').toLowerCase();
  const levelStyle = LEVEL_STYLE[level] || LEVEL_STYLE.bonnes;
  const levelDot = LEVEL_VALUE[level] || LEVEL_VALUE.bonnes;

  return (
    <div className="space-y-5">
      {/* Bandeau données simulées — jamais présenté comme réel. */}
      {environment.isDemo && (
        <div
          role="status"
          className="flex flex-col gap-2 rounded-xl border border-amber-400/50 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:bg-amber-950/40 dark:text-amber-100"
        >
          <p className="flex items-center gap-2 font-semibold">
            <Info className="h-5 w-5 shrink-0" aria-hidden="true" />
            Données de démonstration (non réelles)
          </p>
          <p className="text-xs opacity-80">{environment.source || 'Données simulées'}</p>
        </div>
      )}

      {/* En-tête : lieu + source + fraîcheur + rafraîchir */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-lg font-bold text-deca-deep dark:text-white">
            <Waves className="h-5 w-5 text-deca-blue" aria-hidden="true" />
            {environment.spot || 'Spot de surf'}
          </p>
          <p className="text-xs text-deca-deep/60 dark:text-slate-400">
            Source : {environment.source || 'Inconnue'}
            {environment.updatedAt ? ` · Mis à jour ${new Date(environment.updatedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : ''}
          </p>
        </div>
        {onRefresh && (
          <button type="button" onClick={onRefresh} className="btn-secondary" aria-label="Rafraîchir les conditions">
            <RefreshCw className="h-4 w-4" aria-hidden="true" /> Rafraîchir
          </button>
        )}
      </div>

      {/* Cartes de mesures */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Sun} label="Indice UV" value={metric(weather.uvIndex, '', 0)} hint="Protection solaire" accent="text-amber-600" bg="bg-amber-100 dark:bg-amber-500/20" />
        <StatCard icon={Thermometer} label="Température de l'air" value={metric(weather.airTemperature, '°C')} accent="text-orange-600" bg="bg-orange-100 dark:bg-orange-500/20" />
        <StatCard icon={Droplets} label="Température de l'eau" value={metric(marine.waterTemperature, '°C')} hint="Choix de combinaison" accent="text-cyan-600" bg="bg-cyan-100 dark:bg-cyan-500/20" />
        <StatCard icon={Wind} label="Vent" value={metric(weather.windSpeed, 'km/h')} hint={`Direction : ${windDirectionLabel(weather.windDirection)}`} accent="text-deca-blue" bg="bg-deca-blue/10" />
        <StatCard icon={Waves} label="Hauteur des vagues" value={metric(marine.waveHeight, 'm')} accent="text-indigo-600" bg="bg-indigo-100 dark:bg-indigo-500/20" />
        <StatCard icon={Gauge} label="Période des vagues" value={metric(marine.wavePeriod, 's')} hint="Intervalle entre vagues" accent="text-violet-600" bg="bg-violet-100 dark:bg-violet-500/20" />
        <StatCard icon={Compass} label="Conditions météo" value={weather.weatherLabel || '—'} accent="text-slate-600" bg="bg-slate-100 dark:bg-white/10" />
        <StatCard icon={Sun} label="Code météo" value={metric(weather.weatherCode, '', 0)} hint="WMO" accent="text-slate-600" bg="bg-slate-100 dark:bg-white/10" />
      </div>

      {/* Évaluation des conditions de surf */}
      {surfCondition && (
        <div className={`rounded-2xl border p-5 ${levelStyle}`}>
          <div className="flex items-center gap-2">
            <span className={`h-3 w-3 rounded-full ${levelDot}`} aria-hidden="true" />
            <h3 className="text-sm font-bold uppercase tracking-wide">Conditions de surf : {surfCondition.level || '—'}</h3>
          </div>
          <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <div className="flex gap-1.5">
              <dt className="opacity-90">Vagues :</dt>
              <dd className="font-semibold">{metric(surfCondition.waveHeight, 'm')}</dd>
            </div>
            <div className="flex gap-1.5">
              <dt className="opacity-90">Vent :</dt>
              <dd className="font-semibold">{metric(surfCondition.windSpeed, 'km/h')}</dd>
            </div>
          </dl>
          {Array.isArray(surfCondition.notes) && surfCondition.notes.length > 0 && (
            <ul className="mt-3 list-inside list-disc space-y-1 text-sm">
              {surfCondition.notes.map((note, i) => (
                <li key={i}>{note}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
