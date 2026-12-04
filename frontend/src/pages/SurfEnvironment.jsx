import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Waves, MapPin, Info, ShieldCheck, Satellite, Gauge, Clock, Trophy, Backpack, Sparkles } from 'lucide-react';
import { surfApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { SURF_SPOTS } from '../lib/spots';
import EnvironmentPanel from '../components/surf/EnvironmentPanel';
import SafetyAlerts from '../components/surf/SafetyAlerts';
import SurfScoreGauge from '../components/surf/SurfScoreGauge';
import HourlyTimeline from '../components/surf/HourlyTimeline';
import SpotComparator from '../components/surf/SpotComparator';
import GearChecklist from '../components/surf/GearChecklist';
import ErrorState from '../components/ui/ErrorState';

/**
 * SurfEnvironment — Page publique : conditions marines détaillées par spot.
 */
export default function SurfEnvironment() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const level = user?.sportLevel || 'intermédiaire';
  const [spot, setSpot] = useState(null);
  const [environment, setEnvironment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async (target) => {
    setLoading(true);
    setError(null);
    try {
      const env = await surfApi.environment(target ? { lat: target.lat, lon: target.lon, spot: target.name } : undefined);
      setEnvironment(env);
    } catch (e) {
      setError(e.friendlyMessage || 'Impossible de récupérer les conditions marines.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(null);
  }, [load]);

  const selectSpot = (s) => {
    setSpot(s);
    load(s);
  };

  const recommendForToday = () => {
    navigate('/recommandations', {
      state: {
        today: {
          level,
          spot: spot?.name || null,
          conditions: {
            water: environment?.marine?.waterTemperature ?? null,
            uv: environment?.weather?.uvIndex ?? null,
            waveHeight: environment?.marine?.waveHeight ?? null,
            isDemo: Boolean(environment?.isDemo)
          }
        }
      }
    });
  };

  return (
    <div>
      {/* En-tête */}
      <section className="relative isolate overflow-hidden bg-ocean-gradient text-white">
        <Waves className="pointer-events-none absolute -left-8 bottom-0 h-64 w-64 text-white/10" aria-hidden="true" />
        <div className="container-app relative py-14">
          <motion.span
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
            className="badge bg-white/15 text-cyan-100 backdrop-blur"
          >
            <Satellite className="h-3.5 w-3.5" aria-hidden="true" /> Conditions marines
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.05 }}
            className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl"
          >
            L'océan en temps réel
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-3 max-w-2xl text-white/85"
          >
            Consultez la météo, la température de l'eau, la hauteur et la période des vagues, puis choisissez
            votre spot pour découvrir des conditions adaptées. Les conseils de sécurité s'ajustent automatiquement.
          </motion.p>
        </div>
      </section>

      <div className="container-app space-y-10 py-12">
        {/* Sélection du spot */}
        <section aria-label="Choisir un spot">
          <h2 className="section-title flex items-center gap-2">
            <MapPin className="h-6 w-6 text-deca-blue" aria-hidden="true" /> Choisir un spot
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {SURF_SPOTS.map((s) => (
              <button
                key={s.name}
                type="button"
                onClick={() => selectSpot(s)}
                className={`chip px-4 py-2 text-sm ${spot?.name === s.name ? 'chip-active' : ''}`}
                aria-pressed={spot?.name === s.name}
              >
                {s.name}
              </button>
            ))}
            <button
              type="button"
              onClick={() => { setSpot(null); load(null); }}
              className={`chip px-4 py-2 text-sm ${!spot ? 'chip-active' : ''}`}
              aria-pressed={!spot}
            >
              Spot par défaut
            </button>
          </div>
        </section>

        {error ? (
          <ErrorState message={error} onRetry={() => load(spot)} />
        ) : (
          <div className="grid gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <EnvironmentPanel environment={environment} loading={loading} onRefresh={() => load(spot)} />
            </div>
            <div>
              <SafetyAlerts alerts={environment?.safety?.alerts} />
            </div>
          </div>
        )}

        {/* Score de surf du jour */}
        {!error && environment && (
          <section aria-label="Score de surf du jour">
            <h2 className="section-title flex items-center gap-2">
              <Gauge className="h-6 w-6 text-deca-blue" aria-hidden="true" /> Score de surf du jour
            </h2>
            <div className="mt-4">
              <SurfScoreGauge
                environment={environment}
                level={level}
                spotOrientationDeg={spot?.orientationDeg ?? 270}
                isDemo={environment.isDemo}
              />
              <button type="button" onClick={recommendForToday} className="btn-primary mt-4">
                <Sparkles className="h-4 w-4" aria-hidden="true" /> Recommander pour aujourd'hui
              </button>
            </div>
          </section>
        )}

        {/* Prévision horaire */}
        <section aria-label="Prévision horaire">
          <h2 className="section-title flex items-center gap-2">
            <Clock className="h-6 w-6 text-deca-blue" aria-hidden="true" /> Quand surfer aujourd'hui ?
          </h2>
          <div className="mt-4">
            <HourlyTimeline spot={spot} level={level} spotOrientationDeg={spot?.orientationDeg ?? 270} />
          </div>
        </section>

        {/* Comparateur de spots */}
        <section aria-label="Comparaison des spots">
          <h2 className="section-title flex items-center gap-2">
            <Trophy className="h-6 w-6 text-deca-blue" aria-hidden="true" /> Quel spot choisir ?
          </h2>
          <div className="mt-4">
            <SpotComparator level={level} activeSpotName={spot?.name} onSelectSpot={selectSpot} />
          </div>
        </section>

        {/* Checklist matériel */}
        <section aria-label="Matériel conseillé">
          <h2 className="section-title flex items-center gap-2">
            <Backpack className="h-6 w-6 text-deca-blue" aria-hidden="true" /> Préparer mon matériel
          </h2>
          <div className="mt-4">
            <GearChecklist environment={environment} level={level} />
          </div>
        </section>

        {/* Encart pédagogique */}
        <section className="rounded-2xl border border-deca-blue/20 bg-deca-foam p-6 dark:border-white/10 dark:bg-white/5">
          <h2 className="flex items-center gap-2 text-lg font-bold text-deca-deep dark:text-white">
            <Info className="h-5 w-5 text-deca-blue" aria-hidden="true" /> Données réelles ou simulées ?
          </h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="flex gap-3">
              <Satellite className="h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
              <p className="text-sm text-deca-deep/80 dark:text-slate-300">
                <strong>Données réelles :</strong> la météo et les conditions marines proviennent des API publiques
                <strong> Open-Meteo</strong> (aucune clé requise). Elles reflètent les conditions actuelles du spot choisi.
              </p>
            </div>
            <div className="flex gap-3">
              <ShieldCheck className="h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
              <p className="text-sm text-deca-deep/80 dark:text-slate-300">
                <strong>Données simulées :</strong> si les services sont indisponibles, l'application bascule en
                mode démo. Un bandeau <em>« Données de démonstration (non réelles) »</em> l'indique alors clairement.
              </p>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
