import { useCallback, useEffect, useState } from 'react';
import { MapPin, Trophy, Info, RefreshCw } from 'lucide-react';
import { surfApi } from '../../api/endpoints';
import { SURF_SPOTS } from '../../lib/spots';
import { computeSurfScore, scoreColorClass } from '../../lib/surfScore';
import { cacheKey, cachedFetch } from '../../lib/envCache';
import { levelLabel } from '../../utils/format';
import Skeleton from '../ui/Skeleton';

/**
 * SpotComparator — Compare les 4 spots côte à côte et met en avant le meilleur
 * pour le niveau de l'utilisateur.
 * -----------------------------------------------------------------------------
 * Les conditions proviennent d'Open-Meteo via /api/surf/environment. Les appels
 * sont lancés EN PARALLÈLE et mis en cache 10 min (src/lib/envCache.js). Le score
 * est calculé par la fonction PURE `computeSurfScore`. Aucune donnée inventée :
 * un spot dont les conditions sont indisponibles est simplement écarté.
 */
export default function SpotComparator({ level, activeSpotName, onSelectSpot }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [reloadToken, setReloadToken] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const results = await Promise.all(
        SURF_SPOTS.map(async (spot) => {
          const key = cacheKey('environment', { lat: spot.lat, lon: spot.lon, spot: spot.name });
          try {
            const env = await cachedFetch(key, () =>
              surfApi.environment({ lat: spot.lat, lon: spot.lon, spot: spot.name }));
            const res = computeSurfScore(env, { level, spotOrientationDeg: spot.orientationDeg });
            return { spot, env, result: res };
          } catch {
            return { spot, env: null, result: null };
          }
        })
      );
      setRows(results);
    } finally {
      setLoading(false);
    }
  }, [level, reloadToken]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); }, [load]);

  if (loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-40 w-full" count={4} />
      </div>
    );
  }

  const valid = rows.filter((r) => r.result && r.result.factors.length);
  const bestScore = valid.length ? Math.max(...valid.map((r) => r.result.score)) : null;
  const anyDemo = valid.some((r) => r.env?.isDemo);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-deca-deep/70 dark:text-slate-300">
          Comparaison des conditions actuelles pour le niveau <strong>{levelLabel(level)}</strong>.
        </p>
        <button
          type="button"
          onClick={() => setReloadToken((n) => n + 1)}
          className="btn-ghost px-3 py-1.5 text-xs"
          aria-label="Rafraîchir la comparaison des spots"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Rafraîchir
        </button>
      </div>

      {anyDemo && (
        <div
          role="status"
          className="mb-4 flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="font-semibold">Certaines données sont de démonstration (non réelles)</span>
        </div>
      )}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {rows.map(({ spot, env, result }) => {
          if (!result || !result.factors.length) {
            return (
              <li key={spot.name} className="card flex flex-col items-center justify-center gap-2 p-5 text-center">
                <MapPin className="h-5 w-5 text-deca-deep/40" aria-hidden="true" />
                <p className="font-bold text-deca-deep dark:text-white">{spot.name}</p>
                <p className="text-xs text-deca-deep/60 dark:text-slate-400">Conditions indisponibles</p>
              </li>
            );
          }
          const isBest = bestScore != null && result.score === bestScore;
          const isActive = activeSpotName === spot.name;
          return (
            <li key={spot.name}>
              <button
                type="button"
                onClick={() => onSelectSpot?.(spot)}
                aria-pressed={isActive}
                aria-label={`${spot.name} : score ${result.score} sur 100, conditions ${result.label.toLowerCase()}${isBest ? ', meilleur spot pour votre niveau' : ''}`}
                className={`card flex w-full flex-col gap-3 p-5 text-left transition hover:shadow-lg focus-visible:ring-2 ${isActive ? 'ring-2 ring-deca-blue' : ''} ${isBest ? 'border-emerald-400/60' : ''}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-bold text-deca-deep dark:text-white">
                    <MapPin className="h-4 w-4 text-deca-blue" aria-hidden="true" /> {spot.name}
                  </span>
                  {isBest && (
                    <span className="badge bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200">
                      <Trophy className="h-3 w-3" aria-hidden="true" /> Idéal
                    </span>
                  )}
                </div>

                <div className="flex items-end gap-2">
                  <span className={`inline-flex h-12 w-12 items-center justify-center rounded-xl text-lg font-black text-white ${scoreColorClass(result.score)}`}>
                    {result.score}
                  </span>
                  <span className="pb-1 text-sm font-semibold text-deca-deep dark:text-white">{result.label}</span>
                </div>

                <dl className="space-y-1 text-xs text-deca-deep/70 dark:text-slate-400">
                  <div className="flex justify-between gap-2">
                    <dt>Vagues</dt>
                    <dd className="font-semibold">{env?.marine?.waveHeight != null ? `${env.marine.waveHeight} m` : '—'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Vent</dt>
                    <dd className="font-semibold">{env?.weather?.windSpeed != null ? `${env.weather.windSpeed} km/h` : '—'}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt>Eau</dt>
                    <dd className="font-semibold">{env?.marine?.waterTemperature != null ? `${env.marine.waterTemperature} °C` : '—'}</dd>
                  </div>
                </dl>

                {env?.isDemo && <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">Démonstration</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
