import { useCallback, useEffect, useMemo, useState } from 'react';
import { Waves, MapPin, RefreshCw, Sun, Thermometer } from 'lucide-react';
import { surfApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { SURF_SPOTS } from '../../lib/spots';
import { conditionScore, levelScore, sportScore } from '../../lib/recommendation';
import { cacheKey, cachedFetch } from '../../lib/envCache';
import { levelLabel } from '../../utils/format';
import Skeleton from '../ui/Skeleton';
import ErrorState from '../ui/ErrorState';

/**
 * DailyProductConditions — « Conditions du jour pour ce produit ».
 * -----------------------------------------------------------------------------
 * Bloc affiché uniquement sur les fiches produit de surf. Il confronte le
 * produit affiché aux conditions réelles du spot par défaut (Open-Meteo) et au
 * niveau de l'utilisateur, via les FONCTIONS PURES `conditionScore` et
 * `levelScore` (voir src/lib/recommendation.js).
 *
 * Aucune donnée inventée : si les conditions ne sont pas disponibles pour le
 * spot, le bloc ne s'affiche pas. Les conditions simulées portent l'étiquette
 * « Démonstration ». Accessibilité : jauge `role="meter"`, phrase en `aria-live`.
 */

/** Dérive les conditions exploitables depuis la réponse Open-Meteo. */
function deriveConditions(environment) {
  if (!environment) return null;
  const water = environment.marine?.waterTemperature ?? null;
  const uv = environment.weather?.uvIndex ?? null;
  const waveHeight = environment.marine?.waveHeight ?? null;
  if (water == null && uv == null && waveHeight == null) return null;
  return { water, uv, waveHeight, isDemo: Boolean(environment.isDemo) };
}

/** Couleur de la jauge selon le pourcentage de compatibilité. */
function compatHex(percent) {
  if (percent >= 80) return '#10b981';
  if (percent >= 60) return '#84cc16';
  if (percent >= 40) return '#f59e0b';
  return '#f97316';
}

/** Phrase explicative adaptée au niveau, générée par règles. */
function explain(percent, level) {
  const lvl = level ? `à votre niveau (${levelLabel(level).toLowerCase()})` : 'à votre pratique';
  if (percent >= 80) return `Ce produit est bien adapté aux conditions actuelles et ${lvl}.`;
  if (percent >= 60) return `Bonne compatibilité avec les conditions du jour et ${lvl}.`;
  if (percent >= 40) return `Compatibilité moyenne avec les conditions du jour : à confirmer selon ${lvl}.`;
  return `Ce produit semble peu adapté aux conditions actuelles pour ${lvl}.`;
}

export default function DailyProductConditions({ product }) {
  const { user } = useAuth();
  const level = user?.sportLevel || null;
  const isSurf = useMemo(() => (product ? sportScore(product, 'surf') === 1 : false), [product]);
  const spot = SURF_SPOTS[0]; // Biarritz — spot par défaut.

  const [conditions, setConditions] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | empty | error
  const [reloadToken, setReloadToken] = useState(0);

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const key = cacheKey('environment', { lat: spot.lat, lon: spot.lon, spot: spot.name });
      const env = await cachedFetch(key, () => surfApi.environment({ lat: spot.lat, lon: spot.lon, spot: spot.name }));
      const derived = deriveConditions(env);
      if (!derived) {
        setConditions(null);
        setStatus('empty');
        return;
      }
      setConditions(derived);
      setStatus('ready');
    } catch {
      setConditions(null);
      setStatus('error');
    }
  }, [spot.lat, spot.lon, spot.name, reloadToken]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (isSurf) load(); }, [isSurf, load]);

  // Compatibilité = moyenne des sous-scores disponibles (fonctions pures).
  const compat = useMemo(() => {
    if (!product || !conditions) return null;
    const subs = [];
    const c = conditionScore(product, conditions);
    if (c != null) subs.push({ key: 'conditions', label: 'Conditions du jour', sub: c });
    const l = levelScore(product, level);
    if (l != null) subs.push({ key: 'level', label: 'Votre niveau', sub: l });
    if (!subs.length) return null;
    const global = subs.reduce((a, b) => a + b.sub, 0) / subs.length;
    return { percent: Math.round(global * 100), subs };
  }, [product, conditions, level]);

  // Fiche non surf : pas de bloc de conditions.
  if (!isSurf) return null;

  if (status === 'error') {
    return (
      <div className="mt-8">
        <ErrorState
          title="Conditions du jour indisponibles"
          message="Impossible de récupérer les conditions marines pour ce spot."
          onRetry={() => setReloadToken((n) => n + 1)}
        />
      </div>
    );
  }

  if (status === 'loading') {
    return (
      <div className="mt-8">
        <Skeleton className="h-40 w-full rounded-2xl" />
      </div>
    );
  }

  // Données de conditions absentes : le bloc ne s'affiche pas.
  if (status !== 'ready' || !conditions) return null;

  const chips = [
    conditions.water != null && { key: 'water', icon: Thermometer, label: `Eau ${conditions.water} °C` },
    conditions.uv != null && { key: 'uv', icon: Sun, label: `UV ${conditions.uv}` },
    conditions.waveHeight != null && { key: 'wave', icon: Waves, label: `Vagues ${conditions.waveHeight} m` }
  ].filter(Boolean);

  const color = compat ? compatHex(compat.percent) : '#94a3b8';

  return (
    <section className="mt-8" aria-labelledby="daily-conditions-title">
      <h2 id="daily-conditions-title" className="section-title mb-4 flex items-center gap-2">
        <Waves className="h-5 w-5 text-deca-blue" aria-hidden="true" /> Conditions du jour pour ce produit
      </h2>
      <div className="card p-5">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="badge bg-deca-blue/10 text-deca-blue dark:bg-white/10 dark:text-cyan-200">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {spot.name}
          </span>
          {level && (
            <span className="badge bg-deca-deep/10 text-deca-deep dark:bg-white/10 dark:text-slate-200">
              Niveau {levelLabel(level)}
            </span>
          )}
          {conditions.isDemo && (
            <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
              Démonstration
            </span>
          )}
          <button
            type="button"
            onClick={() => setReloadToken((n) => n + 1)}
            className="btn-ghost ml-auto px-3 py-1.5 text-xs"
            aria-label="Rafraîchir les conditions du jour pour ce produit"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Rafraîchir
          </button>
        </div>

        <ul className="flex flex-wrap gap-2">
          {chips.map((c) => (
            <li
              key={c.key}
              className="inline-flex items-center gap-1.5 rounded-full border border-deca-blue/20 bg-deca-foam px-3 py-1 text-sm text-deca-deep dark:border-white/10 dark:bg-white/5 dark:text-slate-200"
            >
              <c.icon className="h-4 w-4 text-deca-blue" aria-hidden="true" /> {c.label}
            </li>
          ))}
        </ul>

        {compat && (
          <div className="mt-5">
            <div className="flex items-center justify-between gap-2 text-sm">
              <span className="font-semibold text-deca-deep dark:text-white">Compatibilité avec ce spot</span>
              <span className="tabular-nums font-bold text-deca-deep dark:text-slate-100">{compat.percent}%</span>
            </div>
            <div
              role="meter"
              aria-valuenow={compat.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Compatibilité de ${product.name} avec le spot ${spot.name} et votre niveau : ${compat.percent}%`}
              className="mt-2 h-2.5 overflow-hidden rounded-full bg-deca-deep/10 dark:bg-white/10"
            >
              <div className="h-full rounded-full" style={{ width: `${compat.percent}%`, backgroundColor: color }} />
            </div>
            <p aria-live="polite" className="mt-3 text-sm text-deca-deep/80 dark:text-slate-300">
              {explain(compat.percent, level)}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
