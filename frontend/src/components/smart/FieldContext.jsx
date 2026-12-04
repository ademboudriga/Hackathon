import { useCallback, useEffect, useState } from 'react';
import { MapPin, RefreshCw, Thermometer } from 'lucide-react';
import { surfApi } from '../../api/endpoints';

const SPOTS = [
  { name: 'Biarritz', lat: 43.4832, lon: -1.5586 },
  { name: 'Hossegor', lat: 43.664, lon: -1.43 },
  { name: 'La Torche', lat: 47.844, lon: -4.345 },
  { name: 'Lacanau', lat: 45, lon: -1.2 }
];

function temperatureRange(value) {
  const text = String(value || '').replace(',', '.');
  const match = text.match(/(\d+(?:\.\d+)?)\s*(?:à|-)\s*(\d+(?:\.\d+)?)\s*°?\s*C/i);
  return match ? [Number(match[1]), Number(match[2])] : null;
}

/** Conditions du spot sélectionné et comparaison factuelle avec la fiche. */
export default function FieldContext({ product }) {
  const relevant = product?.surfing || (product?.sports || []).some((sport) => /surf/i.test(sport));
  const [spot, setSpot] = useState(SPOTS[0]);
  const [environment, setEnvironment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const recommendation = product?.surfing?.recommendedWaterTemperature
    || product?.technicalSpecs?.recommendedWaterTemperature
    || '';
  const range = temperatureRange(recommendation);

  const load = useCallback(async (target) => {
    setLoading(true);
    setError('');
    try {
      const result = await surfApi.environment({
        lat: target.lat,
        lon: target.lon,
        spot: target.name
      });
      setEnvironment(result);
    } catch (err) {
      setError(err.friendlyMessage || 'Conditions marines indisponibles.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (relevant) load(spot);
  }, [load, relevant, spot]);

  if (!relevant) return null;

  const rawWater = environment?.marine?.waterTemperature;
  const water = Number(rawWater);
  const hasWater = rawWater != null && rawWater !== '' && Number.isFinite(water);
  const insideRange = hasWater && range && water >= range[0] && water <= range[1];

  return (
    <section className="card space-y-4 p-5" aria-labelledby={`field-context-${product.id}`}>
      <header className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-500/10 text-cyan-700 dark:text-cyan-300">
          <MapPin className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 id={`field-context-${product.id}`} className="text-lg font-extrabold text-deca-deep dark:text-white">
            Mise en situation terrain
          </h2>
          <p className="text-sm text-deca-deep/65 dark:text-slate-300">Conditions marines du spot et repères de la fiche.</p>
        </div>
      </header>

      <label className="label block max-w-sm">
        Choisir un spot
        <select className="input mt-1 w-full" value={spot.name} onChange={(event) => setSpot(SPOTS.find((item) => item.name === event.target.value) || SPOTS[0])}>
          {SPOTS.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}
        </select>
      </label>

      <div className="rounded-2xl bg-deca-foam p-4 dark:bg-white/5" aria-live="polite" aria-busy={loading}>
        {loading ? (
          <p className="text-sm text-deca-deep/70 dark:text-slate-300">Chargement des conditions pour {spot.name}…</p>
        ) : error ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-rose-700 dark:text-rose-300">{error}</p>
            <button type="button" className="btn-secondary" onClick={() => load(spot)}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" /> Réessayer
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {environment?.isDemo && (
              <p className="rounded-lg border border-amber-400/50 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 dark:bg-amber-950/30 dark:text-amber-100">
                Démonstration : conditions marines simulées, non réelles.
              </p>
            )}
            <p className="flex items-center gap-2 text-sm font-bold text-deca-deep dark:text-white">
              <Thermometer className="h-4 w-4 text-cyan-700 dark:text-cyan-300" aria-hidden="true" />
              Eau à {hasWater ? `${water} °C` : 'température indisponible'} · {environment?.spot || spot.name}
            </p>
            {recommendation && (
              <p className="text-sm text-deca-deep/80 dark:text-slate-300">
                Température d’eau indiquée pour ce produit : <strong>{recommendation}</strong>
              </p>
            )}
            {range && hasWater && (
              <p className={`text-sm font-semibold ${insideRange ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-800 dark:text-amber-200'}`} role="status">
                {insideRange
                  ? 'La mesure du spot se trouve dans la plage de température indiquée au catalogue.'
                  : 'La mesure du spot est en dehors de la plage de température indiquée au catalogue.'}
              </p>
            )}
            {!range && recommendation && (
              <p className="text-xs text-deca-deep/60 dark:text-slate-400">
                La plage du catalogue n’est pas au format numérique ; aucune comparaison automatique n’est faite.
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
