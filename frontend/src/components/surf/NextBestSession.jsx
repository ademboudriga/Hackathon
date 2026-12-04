import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, MapPin, ArrowRight, Info } from 'lucide-react';
import { surfApi } from '../../api/endpoints';
import { SURF_SPOTS } from '../../lib/spots';
import { computeSurfScore, findBestWindow, scoreLabel } from '../../lib/surfScore';
import { cacheKey, cachedFetch } from '../../lib/envCache';
import Skeleton from '../ui/Skeleton';

/**
 * NextBestSession — Widget « Prochaine meilleure session » du tableau de bord.
 * -----------------------------------------------------------------------------
 * S'appuie sur la prévision horaire Open-Meteo (/api/surf/forecast) et sur la
 * FONCTION PURE `findBestWindow` (voir src/lib/surfScore.js) pour identifier la
 * meilleure fenêtre contiguë des prochaines 24 h pour le niveau de l'utilisateur.
 * Aucune donnée inventée : si la prévision est indisponible, le widget ne
 * s'affiche pas. Les prévisions simulées portent l'étiquette « Démonstration ».
 */

/** Extrait l'heure « HH » d'un temps ISO local (ex. « 2026-12-04T17:00 »). */
function hourOf(time) {
  const m = /T(\d{2}):/.exec(String(time || ''));
  return m ? parseInt(m[1], 10) : null;
}

/** Formate un temps ISO en « 17h ». */
function label(time) {
  const h = hourOf(time);
  return h == null ? '—' : `${h}h`;
}

export default function NextBestSession({ level = 'intermédiaire' }) {
  const [spot, setSpot] = useState(SURF_SPOTS[0]);
  const [forecast, setForecast] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | empty | error

  const load = useCallback(async (target) => {
    setStatus('loading');
    try {
      const key = cacheKey('forecast', { lat: target.lat, lon: target.lon, spot: target.name });
      const data = await cachedFetch(key, () =>
        surfApi.forecast({ lat: target.lat, lon: target.lon, spot: target.name })
      );
      setForecast(data);
      setStatus(data?.hours?.length ? 'ready' : 'empty');
    } catch {
      setForecast(null);
      setStatus('empty');
    }
  }, []);

  useEffect(() => { load(spot); }, [load, spot]);

  const best = useMemo(() => {
    const hours = forecast?.hours || [];
    const scored = hours.map((h) => {
      const res = computeSurfScore(h, { level, spotOrientationDeg: spot.orientationDeg });
      return { time: h.time, score: res.score };
    });
    return findBestWindow(scored, { minLen: 2 });
  }, [forecast, level, spot.orientationDeg]);

  if (status === 'loading') {
    return <Skeleton className="h-44 w-full rounded-2xl" />;
  }

  // Prévision indisponible : pas de widget.
  if (status !== 'ready' || !best) return null;

  const startH = hourOf(best.startTime);
  const endH = hourOf(best.endTime);
  const windowLabel = startH != null && endH != null
    ? `${startH}h - ${endH + 1}h`
    : '—';

  return (
    <section className="card p-5" aria-labelledby="next-best-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="next-best-title" className="flex items-center gap-2 font-bold text-deca-deep dark:text-white">
          <CalendarClock className="h-5 w-5 text-deca-blue" aria-hidden="true" /> Prochaine meilleure session
        </h3>
        {forecast?.isDemo && (
          <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
            Démonstration
          </span>
        )}
      </div>

      {/* Sélection du spot */}
      <div className="mt-3 flex flex-wrap gap-2">
        {SURF_SPOTS.map((s) => (
          <button
            key={s.name}
            type="button"
            onClick={() => setSpot(s)}
            className={`chip px-3 py-1 text-xs ${spot.name === s.name ? 'chip-active' : ''}`}
            aria-pressed={spot.name === s.name}
          >
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {s.name}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-deca-deep/60 dark:text-slate-400">
            Fenêtre idéale
          </p>
          <p aria-live="polite" className="text-2xl font-black text-deca-deep dark:text-white">
            {windowLabel}
          </p>
          <p className="mt-1 text-sm text-deca-deep/70 dark:text-slate-300">
            Score moyen {best.avgScore}/100 · {scoreLabel(best.avgScore)}
          </p>
        </div>
        <Link to="/surf/environnement" className="btn-secondary">
          Voir la prévision <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-xs text-deca-deep/60 dark:text-slate-400">
        <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-deca-blue" aria-hidden="true" />
        Fenêtre calculée sur les prochaines 24 h pour un niveau {level}.
      </p>
    </section>
  );
}
