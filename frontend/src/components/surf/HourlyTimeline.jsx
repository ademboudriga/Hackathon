import { useCallback, useEffect, useMemo, useState } from 'react';
import { Clock, Info, RefreshCw, Sparkles, Waves } from 'lucide-react';
import { surfApi } from '../../api/endpoints';
import { computeSurfScore, findBestWindow, scoreColorClass, scoreLabel } from '../../lib/surfScore';
import { cacheKey, cachedFetch } from '../../lib/envCache';
import Skeleton from '../ui/Skeleton';
import ErrorState from '../ui/ErrorState';

/**
 * HourlyTimeline — Prévision heure par heure sur ~24 h.
 * -----------------------------------------------------------------------------
 * Combine la météo et les conditions marines Open-Meteo (via /api/surf/forecast),
 * calcule un score par heure avec la fonction PURE `computeSurfScore`, puis met en
 * avant la meilleure fenêtre contiguë de pratique.
 * En cas d'indisponibilité de l'API, le backend renvoie un jeu de données
 * SIMULÉES explicitement étiqueté (isDemo) : un bandeau « Démonstration » s'affiche.
 */

/** Extrait l'heure « HH » d'un temps ISO local (ex. « 2026-12-04T17:00 »). */
function hourOf(time) {
  const m = /T(\d{2}):/.exec(String(time || ''));
  return m ? m[1] : null;
}

/** Formate une heure en « 17h ». */
function label(time) {
  const h = hourOf(time);
  return h ? `${parseInt(h, 10)}h` : '—';
}

export default function HourlyTimeline({ spot, level, spotOrientationDeg }) {
  const [forecast, setForecast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  const params = useMemo(
    () => (spot ? { lat: spot.lat, lon: spot.lon, spot: spot.name } : undefined),
    [spot?.name, spot?.lat, spot?.lon] // eslint-disable-line react-hooks/exhaustive-deps
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const key = cacheKey('forecast', params || {});
      const data = await cachedFetch(key, () => surfApi.forecast(params));
      setForecast(data);
    } catch (e) {
      setError(e.friendlyMessage || 'Impossible de charger la prévision horaire.');
      setForecast(null);
    } finally {
      setLoading(false);
    }
  }, [params, reloadToken]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load(); }, [load]);

  // Score par heure + meilleure fenêtre (calculs purs, mémoïsés).
  const scored = useMemo(() => {
    const hours = forecast?.hours || [];
    return hours.map((h) => {
      const res = computeSurfScore(h, { level, spotOrientationDeg });
      return { time: h.time, weather: h.weather, marine: h.marine, score: res.score, label: res.label };
    });
  }, [forecast, level, spotOrientationDeg]);

  const best = useMemo(() => findBestWindow(scored, { minLen: 2 }), [scored]);

  if (loading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-6 w-52" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={() => setReloadToken((n) => n + 1)} />;
  }

  if (!scored.length) {
    return (
      <div className="card flex items-center gap-3 p-5 text-sm text-deca-deep/70 dark:text-slate-300">
        <Info className="h-5 w-5 shrink-0 text-deca-blue" aria-hidden="true" />
        Prévision horaire indisponible pour ce spot.
      </div>
    );
  }

  return (
    <div className="card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-bold text-deca-deep dark:text-white">
          <Clock className="h-5 w-5 text-deca-blue" aria-hidden="true" /> Prévision des prochaines 24 h
          {forecast?.spot && <span className="font-normal text-deca-deep/60 dark:text-slate-400">· {forecast.spot}</span>}
        </h3>
        <button
          type="button"
          onClick={() => setReloadToken((n) => n + 1)}
          className="btn-ghost px-3 py-1.5 text-xs"
          aria-label="Rafraîchir la prévision horaire"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Rafraîchir
        </button>
      </div>

      {/* Bandeau données simulées — jamais présentées comme réelles. */}
      {forecast?.isDemo && (
        <div
          role="status"
          className="mb-4 flex items-center gap-2 rounded-xl border border-amber-400/50 bg-amber-50 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-100"
        >
          <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="font-semibold">Données de démonstration (non réelles)</span>
        </div>
      )}

      {/* Meilleure fenêtre */}
      {best && (
        <p className="mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-deca-foam px-4 py-2.5 text-sm font-semibold text-deca-deep dark:bg-white/5 dark:text-cyan-100">
          <Sparkles className="h-4 w-4 text-deca-blue" aria-hidden="true" />
          Fenêtre idéale : {label(best.startTime)}–{label(best.endTime)}
          <span className="font-normal opacity-80">· score moyen {best.avgScore}/100 ({scoreLabel(best.avgScore)})</span>
        </p>
      )}

      {/* Frise horaire colorée par score (décorative : alternative textuelle ci-dessous). */}
      <div className="overflow-x-auto pb-1" aria-hidden="true">
        <div className="flex min-w-[640px] items-end gap-1">
          {scored.map((h, i) => {
            const isBest = best && i >= best.startIndex && i <= best.endIndex;
            return (
              <div key={h.time || i} className="flex w-full flex-col items-center gap-1">
                <div
                  className={`w-full rounded-t-md ${scoreColorClass(h.score)} ${isBest ? 'ring-2 ring-deca-deep/70 dark:ring-white/80' : ''}`}
                  style={{ height: `${Math.max(8, h.score)}%`, minHeight: '10px', maxHeight: '96px', transition: 'height 600ms ease' }}
                  title={`${label(h.time)} — score ${h.score}/100`}
                />
                <span className="text-[10px] tabular-nums text-deca-deep/60 dark:text-slate-400">
                  {parseInt(hourOf(h.time) || '0', 10) % 3 === 0 ? label(h.time) : ''}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <p className="mt-2 flex items-center gap-1.5 text-xs text-deca-deep/60 dark:text-slate-400">
        <Waves className="h-3.5 w-3.5" aria-hidden="true" />
        Barre plus haute = meilleur moment pour surfer (score sur 100, adapté à votre niveau).
      </p>

      {/* Alternative textuelle complète (accessibilité graphique/tableau). */}
      <details className="mt-4">
        <summary className="cursor-pointer text-sm font-semibold text-deca-blue">
          Voir le détail heure par heure
        </summary>
        <div className="mt-3 max-h-72 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">Prévision heure par heure et score de surf associé</caption>
            <thead className="sticky top-0 bg-white text-deca-deep dark:bg-deca-navy dark:text-slate-200">
              <tr>
                <th scope="col" className="py-2 pr-3">Heure</th>
                <th scope="col" className="py-2 pr-3">Vagues</th>
                <th scope="col" className="py-2 pr-3">Vent</th>
                <th scope="col" className="py-2 pr-3">Score</th>
              </tr>
            </thead>
            <tbody className="text-deca-deep/80 dark:text-slate-300">
              {scored.map((h) => (
                <tr key={h.time} className="border-t border-deca-deep/10 dark:border-white/10">
                  <th scope="row" className="py-1.5 pr-3 font-semibold">{label(h.time)}</th>
                  <td className="py-1.5 pr-3">{h.marine?.waveHeight != null ? `${h.marine.waveHeight} m` : '—'}</td>
                  <td className="py-1.5 pr-3">{h.weather?.windSpeed != null ? `${h.weather.windSpeed} km/h` : '—'}</td>
                  <td className="py-1.5 pr-3 font-semibold">{h.score}/100 · {h.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
