import { useCallback, useEffect, useMemo, useState, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Waves, Activity, BarChart3, Compass, History, Sparkles, Maximize2, Map } from 'lucide-react';
import { surfApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import SessionTimer from '../components/surf/SessionTimer';
import StatsCharts from '../components/surf/StatsCharts';
import EnvironmentPanel from '../components/surf/EnvironmentPanel';
import SafetyAlerts from '../components/surf/SafetyAlerts';
import SessionHistory from '../components/surf/SessionHistory';
import SurfScoreGauge from '../components/surf/SurfScoreGauge';
import SessionReminders from '../components/surf/SessionReminders';
import FullscreenSession from '../components/surf/FullscreenSession';
import SessionFinishSheet from '../components/surf/SessionFinishSheet';
import SessionInsights from '../components/surf/SessionInsights';
import SessionBadges from '../components/surf/SessionBadges';
import LevelUpBanner from '../components/surf/LevelUpBanner';
import Skeleton from '../components/ui/Skeleton';
import ErrorState from '../components/ui/ErrorState';

// Carte Leaflet chargée à la demande (aucun téléchargement tant qu'elle est fermée).
const SpotsMap = lazy(() => import('../components/surf/SpotsMap'));

/** Convertit une date SQLite/ISO en timestamp (ms) ou null. */
function parseTs(value) {
  if (!value) return null;
  const iso = value.includes('T') ? value : value.replace(' ', 'T') + 'Z';
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? null : t;
}

function SectionTitle({ icon: Icon, children }) {
  return (
    <h2 className="section-title flex items-center gap-2">
      <Icon className="h-6 w-6 text-deca-blue" aria-hidden="true" />
      {children}
    </h2>
  );
}

/**
 * SurfExperience — Page protégée SURFING EXPERIENCE.
 * Sessions chronométrées, statistiques, conditions marines et historique.
 */
export default function SurfExperience() {
  const { user, updateProfile } = useAuth();
  const { notify } = useToast();

  const [sessions, setSessions] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [environment, setEnvironment] = useState(null);

  const [loading, setLoading] = useState(true);
  const [envLoading, setEnvLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  const [fullscreen, setFullscreen] = useState(false);
  const [finishSession, setFinishSession] = useState(null);
  const [showMap, setShowMap] = useState(false);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, stats] = await Promise.all([surfApi.list(), surfApi.statistics()]);
      setSessions(list.sessions || []);
      setStatistics(stats);
    } catch (e) {
      setError(e.friendlyMessage || 'Impossible de charger vos sessions de surf.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadEnvironment = useCallback(async () => {
    setEnvLoading(true);
    try {
      const env = await surfApi.environment();
      setEnvironment(env);
    } catch {
      setEnvironment(null);
    } finally {
      setEnvLoading(false);
    }
  }, []);

  /** Recharge les sessions sans afficher les skeletons (sauvegarde en arrière-plan). */
  const refreshSessions = useCallback(async () => {
    try {
      const [list, stats] = await Promise.all([surfApi.list(), surfApi.statistics()]);
      setSessions(list.sessions || []);
      setStatistics(stats);
    } catch { /* silencieux : la sauvegarde sera retentée */ }
  }, []);

  useEffect(() => {
    loadSessions();
    loadEnvironment();
  }, [loadSessions, loadEnvironment]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.status === 'active' || s.status === 'paused') || null,
    [sessions]
  );
  const finishedSessions = useMemo(
    () => sessions.filter((s) => s.status === 'finished'),
    [sessions]
  );

  const runAction = async (fn, successMessage, failMessage) => {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
      if (successMessage) notify(successMessage, 'success');
      await loadSessions();
    } catch (e) {
      notify(e.friendlyMessage || failMessage || 'Une erreur est survenue.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleStart = () =>
    runAction(() => surfApi.start(), 'Session démarrée. Bonne glisse !', 'Impossible de démarrer la session.');

  const handlePause = () =>
    activeSession
      ? runAction(() => surfApi.pause(activeSession.id), 'Session mise en pause.', 'Impossible de mettre en pause.')
      : undefined;

  const handleResume = () =>
    activeSession
      ? runAction(() => surfApi.resume(activeSession.id), 'Session reprise.', 'Impossible de reprendre la session.')
      : undefined;

  const handleFinish = async () => {
    if (!activeSession || busy) return;
    const startedAt = parseTs(activeSession.start_time);
    const duration = startedAt != null
      ? Math.max(0, Math.round((Date.now() - startedAt) / 1000))
      : undefined;
    setBusy(true);
    try {
      const res = await surfApi.finish(activeSession.id, duration);
      notify('Session terminée et enregistrée.', 'success');
      await loadSessions();
      setFullscreen(false);
      setFinishSession(res?.session || { id: activeSession.id });
    } catch (e) {
      notify(e.friendlyMessage || 'Impossible de terminer la session.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = (id) =>
    runAction(() => surfApi.remove(id), 'Session supprimée.', 'Impossible de supprimer la session.');

  const handleLevelUp = async (nextLevel) => {
    try {
      await updateProfile({ sportLevel: nextLevel });
      notify(`Niveau mis à jour : ${nextLevel}.`, 'success');
    } catch (e) {
      notify(e.friendlyMessage || 'Impossible de mettre à jour votre niveau.', 'error');
    }
  };

  return (
    <div>
      {/* En-tête immersif */}
      <section className="relative isolate overflow-hidden bg-ocean-gradient text-white">
        <Waves className="pointer-events-none absolute -right-10 -top-10 h-72 w-72 text-white/10" aria-hidden="true" />
        <div className="container-app relative py-14">
          <motion.span
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
            className="badge bg-white/15 text-cyan-100 backdrop-blur"
          >
            <Activity className="h-3.5 w-3.5" aria-hidden="true" /> SURFING EXPERIENCE
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.05 }}
            className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl"
          >
            Bonjour {user?.name || 'surfeur'} 👋
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-3 max-w-2xl text-white/85"
          >
            Chronométrez vos sessions, suivez votre progression et consultez les conditions marines du moment.
            Seules les données réellement saisies ou renvoyées par l'API sont affichées.
          </motion.p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/surf/environnement" className="btn bg-white text-deca-deep hover:bg-slate-100">
              <Compass className="h-4 w-4" aria-hidden="true" /> Explorer les conditions
            </Link>
            <Link to="/surf/coach" className="rounded-xl border border-white/40 px-4 py-2.5 text-sm font-semibold hover:bg-white/10">
              <Sparkles className="h-4 w-4" aria-hidden="true" /> Demander au Surf AI Coach
            </Link>
          </div>
        </div>
      </section>

      <div className="container-app space-y-14 py-12">
        {/* Session en cours */}
        <section aria-label="Session en cours">
          <SectionTitle icon={Waves}>Session en cours</SectionTitle>
          <div className="mt-5">
            <SessionTimer
              session={activeSession}
              onStart={handleStart}
              onPause={handlePause}
              onResume={handleResume}
              onFinish={handleFinish}
            />
          </div>
          <div className="mt-3 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setFullscreen(true)}
              className="btn bg-deca-deep text-white hover:bg-deca-blue"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" /> Mode plein écran
            </button>
          </div>
          <div className="mt-4">
            <SessionReminders session={activeSession} uvIndex={environment?.weather?.uvIndex ?? null} />
          </div>
        </section>

        {error ? (
          <ErrorState message={error} onRetry={loadSessions} />
        ) : loading ? (
          <>
            <section aria-label="Statistiques">
              <SectionTitle icon={BarChart3}>Statistiques</SectionTitle>
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Skeleton className="h-20 w-full" count={4} />
              </div>
              <Skeleton className="mt-4 h-72 w-full" />
            </section>
          </>
        ) : (
          <section aria-label="Statistiques">
            <SectionTitle icon={BarChart3}>Statistiques</SectionTitle>
            <div className="mt-5">
              <StatsCharts statistics={statistics} />
            </div>
          </section>
        )}

        {/* Conditions actuelles */}
        <section aria-label="Conditions actuelles">
          <SectionTitle icon={Compass}>Conditions actuelles</SectionTitle>
          {environment && !envLoading && (
            <div className="mt-5">
              <SurfScoreGauge
                environment={environment}
                level={user?.sportLevel}
                isDemo={environment.isDemo}
              />
            </div>
          )}
          <div className="mt-5 grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <EnvironmentPanel environment={environment} loading={envLoading} onRefresh={loadEnvironment} />
            </div>
            <div>
              <SafetyAlerts alerts={environment?.safety?.alerts} />
            </div>
          </div>
        </section>

        {/* Progression */}
        <section aria-label="Progression" className="space-y-6">
          <SectionTitle icon={Sparkles}>Progression</SectionTitle>
          <LevelUpBanner sessions={finishedSessions} level={user?.sportLevel} onConfirm={handleLevelUp} />
          <div className="grid gap-6 lg:grid-cols-2">
            <SessionInsights sessions={finishedSessions} />
            <SessionBadges sessions={finishedSessions} />
          </div>
        </section>

        {/* Historique */}
        <section aria-label="Historique des sessions">
          <SectionTitle icon={History}>Historique des sessions</SectionTitle>
          <div className="mt-5">
            <SessionHistory
              sessions={finishedSessions}
              onDelete={handleDelete}
              loading={loading}
              level={user?.sportLevel}
            />
          </div>
          <div className="mt-6">
            <button
              type="button"
              onClick={() => setShowMap((v) => !v)}
              className="btn bg-white text-deca-deep ring-1 ring-deca-deep/15 hover:bg-slate-50 dark:bg-slate-800 dark:text-white"
              aria-expanded={showMap}
            >
              <Map className="h-4 w-4" aria-hidden="true" />
              {showMap ? 'Masquer la carte des spots' : 'Afficher la carte des spots'}
            </button>
            {showMap && (
              <div className="mt-4">
                <Suspense fallback={<Skeleton className="h-72 w-full" />}>
                  <SpotsMap sessions={finishedSessions} />
                </Suspense>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Mode plein écran */}
      {fullscreen && (
        <FullscreenSession
          session={activeSession}
          onStart={handleStart}
          onPause={handlePause}
          onResume={handleResume}
          onFinish={handleFinish}
          onClose={() => setFullscreen(false)}
        />
      )}

      {/* Fin de session en 3 gestes */}
      {finishSession && (
        <SessionFinishSheet
          session={finishSession}
          onSaved={refreshSessions}
          onClose={() => setFinishSession(null)}
        />
      )}
    </div>
  );
}
