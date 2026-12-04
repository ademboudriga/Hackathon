import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Bot, Sparkles, HelpCircle } from 'lucide-react';
import SurfCoachChat from '../components/ai/SurfCoachChat';
import { surfApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { SURF_SPOTS } from '../lib/spots';
import { computeSurfScore, scoreLabel } from '../lib/surfScore';

const BASE_QUESTIONS = [
  'Quelle combinaison pour une eau à 15°C ?',
  'Comment choisir ma première planche de surf ?',
  'Comment entretenir ma planche après une session ?',
  'Comment reconnaître des conditions dangereuses ?'
];

/**
 * SurfCoach — Page publique plein écran du Surf AI Coach.
 * -----------------------------------------------------------------------------
 * Le coach reçoit un contexte réel : niveau de l'utilisateur, spot de référence,
 * score du jour (calculé depuis Open-Meteo) et matériel de la dernière session.
 * Les questions suggérées s'adaptent à ce contexte. Aucune donnée inventée : les
 * questions ne sont proposées que lorsque la valeur correspondante existe.
 */
export default function SurfCoach() {
  const { user } = useAuth();
  const level = user?.sportLevel || 'intermédiaire';
  const spot = SURF_SPOTS[0];

  const [environment, setEnvironment] = useState(null);
  const [lastGear, setLastGear] = useState([]);

  useEffect(() => {
    let alive = true;
    surfApi.environment({ lat: spot.lat, lon: spot.lon, spot: spot.name })
      .then((env) => { if (alive) setEnvironment(env); })
      .catch(() => { if (alive) setEnvironment(null); });
    return () => { alive = false; };
  }, [spot.lat, spot.lon, spot.name]);

  useEffect(() => {
    let alive = true;
    surfApi.list()
      .then((d) => {
        if (!alive) return;
        const sessions = (d.sessions || []).filter((s) => s.status === 'finished' || Number(s.duration) > 0);
        const latest = sessions.sort((a, b) => String(b.start_time || '').localeCompare(String(a.start_time || '')))[0];
        setLastGear(latest?.gear || []);
      })
      .catch(() => { if (alive) setLastGear([]); });
    return () => { alive = false; };
  }, []);

  const todayScore = useMemo(() => {
    if (!environment) return null;
    const res = computeSurfScore(environment, { level, spotOrientationDeg: spot.orientationDeg });
    return res && Number.isFinite(res.score) ? res : null;
  }, [environment, level, spot.orientationDeg]);

  const profile = useMemo(() => ({
    niveau: level,
    spot: spot.name,
    scoreDuJour: todayScore ? { score: todayScore.score, label: todayScore.label } : null,
    materielJournal: Array.isArray(lastGear) ? lastGear : []
  }), [level, spot.name, todayScore, lastGear]);

  const suggestions = useMemo(() => {
    const list = [];
    if (todayScore) list.push(`Pourquoi le score est-il de ${todayScore.score} aujourd'hui ?`);
    const water = environment?.marine?.waterTemperature;
    if (water != null) list.push(`Quelle combinaison pour une eau à ${water} °C ?`);
    const uv = environment?.weather?.uvIndex;
    if (uv != null && uv >= 6) list.push('Quelles précautions contre les UV aujourd\u2019hui ?');
    list.push(`Quelle planche pour un niveau ${level} ?`);
    return [...list, ...BASE_QUESTIONS].slice(0, 6);
  }, [todayScore, environment, level]);

  return (
    <div>
      {/* En-tête */}
      <section className="relative isolate overflow-hidden bg-ocean-gradient text-white">
        <Bot className="pointer-events-none absolute -right-8 -top-10 h-64 w-64 text-white/10" aria-hidden="true" />
        <div className="container-app relative py-14">
          <motion.span
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
            className="badge bg-white/15 text-cyan-100 backdrop-blur"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Surf AI Coach
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.05 }}
            className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl"
          >
            Votre coach de surf personnel
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-3 max-w-2xl text-white/85"
          >
            Posez vos questions sur des sujets variés. Pour les produits, l'assistant s'appuie sur le catalogue
            Decathlon ; pour le surf, il tient compte de votre niveau, du spot et des conditions marines du jour.
          </motion.p>
        </div>
      </section>

      <div className="container-app py-12">
        {/* Contexte transmis au coach (données réelles uniquement) */}
        <div className="mb-6 flex flex-wrap gap-2" aria-label="Contexte transmis au coach">
          <span className="badge bg-deca-blue/10 text-deca-blue dark:bg-white/10 dark:text-cyan-200">Niveau : {level}</span>
          <span className="badge bg-deca-blue/10 text-deca-blue dark:bg-white/10 dark:text-cyan-200">Spot : {spot.name}</span>
          {todayScore && (
            <span className="badge bg-deca-blue/10 text-deca-blue dark:bg-white/10 dark:text-cyan-200">
              Score du jour : {todayScore.score}/100 ({scoreLabel(todayScore.score)})
            </span>
          )}
          {lastGear.length > 0 && (
            <span className="badge bg-deca-blue/10 text-deca-blue dark:bg-white/10 dark:text-cyan-200">
              Journal : {lastGear.length} équipement(s)
            </span>
          )}
        </div>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Chat */}
          <div className="lg:col-span-2">
            <SurfCoachChat height="h-[32rem]" profile={profile} suggestions={suggestions} />
          </div>

          {/* Colonne latérale */}
          <aside className="space-y-6">
            {/* Exemples de questions */}
            <div className="card p-5">
              <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-deca-deep/70 dark:text-slate-300">
                <HelpCircle className="h-4 w-4 text-deca-blue" aria-hidden="true" /> Questions suggérées
              </h2>
              <ul className="mt-3 space-y-2">
                {suggestions.map((q) => (
                  <li key={q} className="flex items-start gap-2 text-sm text-deca-deep/80 dark:text-slate-300">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-deca-blue" aria-hidden="true" />
                    {q}
                  </li>
                ))}
              </ul>
            </div>

            {/* Rappel */}
            <div className="rounded-2xl border border-deca-blue/20 bg-deca-foam p-5 text-sm text-deca-deep dark:border-white/10 dark:bg-white/5 dark:text-slate-300">
              <p className="flex items-center gap-2 font-semibold text-deca-deep dark:text-white">
                <Sparkles className="h-4 w-4 text-deca-blue" aria-hidden="true" /> Bon à savoir
              </p>
              <p className="mt-2">
                Pour les produits, le coach s'appuie sur le <strong>catalogue Decathlon</strong>. Pour le surf, il
                peut aussi tenir compte des <strong>conditions marines</strong>. Ses conseils ne remplacent pas
                l'avis d'un professionnel ni les consignes de sécurité du poste de secours.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
