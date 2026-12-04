import { useMemo, useState } from 'react';
import { Trash2, CalendarDays, Clock, MapPin, CloudSun, Waves, Star, Backpack } from 'lucide-react';
import Skeleton from '../ui/Skeleton';
import EmptyState from '../ui/EmptyState';
import WhatHelpedBlock from './WhatHelpedBlock';
import { formatDuration, formatDate } from '../../utils/format';

const PERIODS = [
  { id: 'today', label: "Aujourd'hui" },
  { id: '7d', label: '7 jours' },
  { id: '30d', label: '30 jours' },
  { id: 'all', label: 'Tout' }
];

const FEELING_LABEL = {
  excellent: 'Excellent',
  bien: 'Bien',
  moyen: 'Moyen',
  difficile: 'Difficile'
};

/** Convertit une date SQLite/ISO en timestamp (ms) ou null. */
function parseTs(value) {
  if (!value) return null;
  const iso = value.includes('T') ? value : value.replace(' ', 'T') + 'Z';
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? null : t;
}

/**
 * SessionHistory — Historique des sessions terminées, filtrable par période.
 */
export default function SessionHistory({ sessions, onDelete, loading, level }) {
  const [period, setPeriod] = useState('all');

  const filtered = useMemo(() => {
    const list = Array.isArray(sessions) ? sessions : [];
    if (period === 'all') return list;

    const now = Date.now();
    const dayMs = 24 * 60 * 60 * 1000;
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const threshold =
      period === 'today' ? startOfToday.getTime() :
      period === '7d' ? now - 7 * dayMs :
      now - 30 * dayMs;

    return list.filter((s) => {
      const t = parseTs(s.start_time);
      return t != null && t >= threshold;
    });
  }, [sessions, period]);

  const handleDelete = (session) => {
    const label = session.start_time ? formatDate(session.start_time) : `#${session.id}`;
    if (window.confirm(`Supprimer la session du ${label} ? Cette action est définitive.`)) {
      onDelete?.(session.id);
    }
  };

  return (
    <section aria-label="Historique des sessions" className="space-y-4">
      {/* Filtres */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrer par période">
        {PERIODS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setPeriod(p.id)}
            className={`chip ${period === p.id ? 'chip-active' : ''}`}
            aria-pressed={period === p.id}
          >
            {p.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" count={3} />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={Array.isArray(sessions) && sessions.length > 0 ? 'Aucune session sur cette période' : 'Aucune session enregistrée'}
          message="Démarrez une session de surf pour la voir apparaître ici avec ses conditions."
        />
      ) : (
        <ul className="space-y-3">
          {filtered.map((s) => {
            const env = s.environment || null;
            return (
              <li key={s.id} className="card p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <p className="flex items-center gap-2 font-bold text-deca-deep dark:text-white">
                      <CalendarDays className="h-4 w-4 text-deca-blue" aria-hidden="true" />
                      {formatDate(s.start_time)}
                    </p>
                    {s.end_time && (
                      <p className="text-xs text-deca-deep/60 dark:text-slate-400">
                        Fin : {formatDate(s.end_time)}
                      </p>
                    )}
                    <p className="flex items-center gap-2 text-sm text-deca-deep/80 dark:text-slate-300">
                      <Clock className="h-4 w-4 text-deca-blue" aria-hidden="true" />
                      Durée : <strong>{formatDuration(s.duration)}</strong>
                    </p>
                    {env && (
                      <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-deca-deep/70 dark:text-slate-400">
                        {env.spot && (
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {env.spot}
                          </span>
                        )}
                        {env.weather?.weatherLabel && (
                          <span className="flex items-center gap-1">
                            <CloudSun className="h-3.5 w-3.5" aria-hidden="true" /> {env.weather.weatherLabel}
                            {env.weather.airTemperature != null ? ` · ${env.weather.airTemperature}°C` : ''}
                          </span>
                        )}
                        {env.marine?.waveHeight != null && (
                          <span className="flex items-center gap-1">
                            <Waves className="h-3.5 w-3.5" aria-hidden="true" /> Vagues {env.marine.waveHeight} m
                          </span>
                        )}
                        {env.isDemo && <span className="italic opacity-70">(conditions simulées)</span>}
                      </div>
                    )}

                    {/* Journal enrichi : note, ressenti, vagues, matériel, notes libres */}
                    <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-xs text-deca-deep/70 dark:text-slate-400">
                      {s.rating != null && (
                        <span className="flex items-center gap-1">
                          <Star className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" /> {s.rating}/5
                        </span>
                      )}
                      {s.feeling && FEELING_LABEL[s.feeling] && <span>Ressenti : {FEELING_LABEL[s.feeling]}</span>}
                      {s.wave_count != null && (
                        <span className="flex items-center gap-1">
                          <Waves className="h-3.5 w-3.5" aria-hidden="true" /> {s.wave_count} vagues
                        </span>
                      )}
                      {Array.isArray(s.gear) && s.gear.length > 0 && (
                        <span className="flex items-center gap-1">
                          <Backpack className="h-3.5 w-3.5" aria-hidden="true" /> {s.gear.length} matériel(s)
                        </span>
                      )}
                    </div>
                    {s.notes && <p className="text-xs italic text-deca-deep/70 dark:text-slate-400">« {s.notes} »</p>}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(s)}
                    className="btn-danger px-3 py-2"
                    aria-label={`Supprimer la session du ${formatDate(s.start_time)}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" /> Supprimer
                  </button>
                </div>

                <WhatHelpedBlock session={s} level={level} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
