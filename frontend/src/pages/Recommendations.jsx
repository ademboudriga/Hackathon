import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Sparkles, SlidersHorizontal, Wand2, PackageCheck, MapPin, Compass, Loader2, Info, RefreshCw
} from 'lucide-react';
import { productsApi, surfApi, favoritesApi, ordersApi } from '../api/endpoints';
import { SURF_SPOTS } from '../lib/spots';
import { useAuth } from '../context/AuthContext';
import RecommendationQuiz from '../components/reco/RecommendationQuiz';
import RecommendationWizard from '../components/ai/RecommendationWizard';
import RecoResults from '../components/reco/RecoResults';
import Skeleton from '../components/ui/Skeleton';
import ErrorState from '../components/ui/ErrorState';

const STEPS = [
  {
    icon: SlidersHorizontal,
    title: '1. Décrivez votre pratique',
    text: 'Indiquez votre sport, votre niveau, votre budget maximum et vos besoins particuliers.'
  },
  {
    icon: Wand2,
    title: '2. Le moteur analyse le catalogue',
    text: 'Un score de pertinence 0-100 est calculé par critères pondérés : sport, niveau, budget, besoins, conditions et habitudes.'
  },
  {
    icon: PackageCheck,
    title: '3. Recevez votre sélection',
    text: 'Sélection expliquée produit par produit, packs prêts à l’emploi et comparaison côte à côte.'
  }
];

/** Dérive les conditions exploitables depuis la réponse Open-Meteo. */
function deriveConditions(environment) {
  if (!environment) return null;
  const water = environment.marine?.waterTemperature ?? null;
  const uv = environment.weather?.uvIndex ?? null;
  const waveHeight = environment.marine?.waveHeight ?? null;
  if (water == null && uv == null && waveHeight == null) return null;
  return { water, uv, waveHeight, isDemo: Boolean(environment.isDemo) };
}

/**
 * Recommendations — Page publique Smart Recommendation.
 * Questionnaire express (4 étapes) + moteur de pertinence local, mode avancé
 * conservé, recommandation contextuelle (conditions du jour) et packs.
 */
export default function Recommendations() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  // « Recommander pour aujourd'hui » : conditions et niveau préremplis.
  const today = location.state?.today || null;

  const initialValues = useMemo(() => ({
    sport: user?.preferredSport || 'surf',
    level: user?.sportLevel || 'débutant',
    budget: 300
  }), [user?.preferredSport, user?.sportLevel]);

  /* --- Catalogue --- */
  const [products, setProducts] = useState([]);
  const [catalog, setCatalog] = useState({ loading: true, error: null });

  const loadProducts = useCallback(() => {
    setCatalog({ loading: true, error: null });
    productsApi.list()
      .then((d) => setProducts(d.products || []))
      .catch((e) => setCatalog((s) => ({ ...s, error: e.friendlyMessage || 'Impossible de charger le catalogue.' })))
      .finally(() => setCatalog((s) => ({ ...s, loading: false })));
  }, []);

  useEffect(() => { loadProducts(); }, [loadProducts]);

  /* --- Équipement possédé (favoris + commandes) --- */
  const [ownedProducts, setOwnedProducts] = useState([]);
  useEffect(() => {
    if (!isAuthenticated) { setOwnedProducts([]); return undefined; }
    let alive = true;
    Promise.allSettled([favoritesApi.list(), ordersApi.list()]).then(([favRes, orderRes]) => {
      if (!alive) return;
      const favs = favRes.status === 'fulfilled' ? (favRes.value.favorites || []) : [];
      const orders = orderRes.status === 'fulfilled' ? (orderRes.value.orders || []) : [];
      const fromOrders = orders.flatMap((o) => (o.items || []).map((it) => ({ id: it.productId, name: it.name })));
      setOwnedProducts([...favs.map((f) => ({ id: f.productId, name: f.name })), ...fromOrders]);
    });
    return () => { alive = false; };
  }, [isAuthenticated]);

  /* --- Formulaire : mode express (quiz) ou avancé --- */
  const [mode, setMode] = useState('quiz');
  const [criteria, setCriteria] = useState(() => (today
    ? { sport: 'surf', level: today.level || user?.sportLevel || 'débutant', budget: 300 }
    : null));

  /* --- Recommandation contextuelle (conditions du jour) --- */
  const providedToday = useRef(Boolean(today?.conditions));
  const [useContext, setUseContext] = useState(Boolean(today?.conditions));
  const [spot, setSpot] = useState(() => {
    const found = SURF_SPOTS.find((s) => s.name === today?.spot);
    return found || SURF_SPOTS[0];
  });
  const [conditions, setConditions] = useState(today?.conditions || null);
  const [condsState, setCondsState] = useState({ loading: false, error: null });

  const loadConditions = useCallback((target) => {
    setCondsState({ loading: true, error: null });
    surfApi.environment({ lat: target.lat, lon: target.lon, spot: target.name })
      .then((env) => {
        const derived = deriveConditions(env);
        setConditions(derived);
        if (!derived) setCondsState({ loading: false, error: 'Aucune donnée de conditions exploitable pour ce spot.' });
        else setCondsState({ loading: false, error: null });
      })
      .catch((e) => {
        setConditions(null);
        setCondsState({ loading: false, error: e.friendlyMessage || 'Conditions indisponibles.' });
      });
  }, []);

  useEffect(() => {
    if (!useContext) { setConditions(null); setCondsState({ loading: false, error: null }); return; }
    // Conditions déjà fournies par « Recommander pour aujourd'hui » : on garde.
    if (providedToday.current) { providedToday.current = false; return; }
    loadConditions(spot);
  }, [useContext, spot, loadConditions]);

  const changeSpot = (name) => {
    const target = SURF_SPOTS.find((s) => s.name === name) || SURF_SPOTS[0];
    setSpot(target);
  };

  const activeConditions = useContext ? conditions : null;

  return (
    <div>
      {/* En-tête */}
      <section className="relative isolate overflow-hidden bg-ocean-gradient text-white">
        <Sparkles className="pointer-events-none absolute -left-6 -top-8 h-56 w-56 text-white/10" aria-hidden="true" />
        <div className="container-app relative py-14">
          <motion.span
            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
            className="badge bg-white/15 text-cyan-100 backdrop-blur"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Smart Recommendation
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.05 }}
            className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl"
          >
            L'équipement qui vous correspond
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}
            className="mt-3 max-w-2xl text-white/85"
          >
            Le moteur croise votre sport, votre niveau, votre budget et vos besoins, puis vous propose les
            produits les plus adaptés — avec des recommandations issues du catalogue réel.
          </motion.p>
        </div>
      </section>

      <div className="container-app space-y-12 py-12">
        {/* Assistant de recommandation */}
        <section aria-label="Assistant de recommandation">
          {catalog.loading ? (
            <div className="space-y-4">
              <Skeleton className="h-12 w-2/3" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : catalog.error ? (
            <ErrorState message={catalog.error} onRetry={loadProducts} />
          ) : (
            <>
              {mode === 'quiz' && !criteria && (
                <RecommendationQuiz
                  initialValues={initialValues}
                  onComplete={(values) => setCriteria(values)}
                  onUseAdvanced={() => setMode('advanced')}
                />
              )}

              {mode === 'advanced' && !criteria && (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setMode('quiz')}
                    className="flex items-center gap-1.5 text-xs font-semibold text-deca-blue hover:underline"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> Revenir au questionnaire express
                  </button>
                  <RecommendationWizard initialValues={initialValues} user={user} />
                </div>
              )}

              {criteria && (
                <div className="space-y-6">
                  {/* Recommandation contextuelle */}
                  <div className="card p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-deca-deep dark:text-white">
                        <input
                          type="checkbox"
                          checked={useContext}
                          onChange={(e) => setUseContext(e.target.checked)}
                          className="h-4 w-4 accent-deca-blue"
                        />
                        <Compass className="h-4 w-4 text-deca-blue" aria-hidden="true" />
                        Utiliser mon spot et les conditions du jour
                      </label>

                      {useContext && (
                        <label className="flex items-center gap-2 text-sm">
                          <MapPin className="h-4 w-4 text-deca-blue" aria-hidden="true" />
                          <span className="sr-only">Choisir un spot</span>
                          <select
                            value={spot.name}
                            onChange={(e) => changeSpot(e.target.value)}
                            className="input py-1.5"
                          >
                            {SURF_SPOTS.map((s) => <option key={s.name} value={s.name}>{s.name}</option>)}
                          </select>
                        </label>
                      )}
                    </div>

                    {useContext && (
                      <div className="mt-3 text-xs" aria-live="polite">
                        {condsState.loading ? (
                          <p className="flex items-center gap-1.5 text-deca-deep/60 dark:text-slate-400">
                            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> Récupération des conditions…
                          </p>
                        ) : condsState.error ? (
                          <p className="flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
                            <Info className="h-3.5 w-3.5" aria-hidden="true" /> {condsState.error}
                            <button type="button" onClick={() => loadConditions(spot)} className="inline-flex items-center gap-1 font-semibold underline">
                              <RefreshCw className="h-3 w-3" aria-hidden="true" /> Réessayer
                            </button>
                          </p>
                        ) : conditions ? (
                          <p className="text-deca-deep/70 dark:text-slate-300">
                            Eau {conditions.water != null ? `${conditions.water} °C` : '—'} · UV {conditions.uv != null ? conditions.uv : '—'} · Vagues {conditions.waveHeight != null ? `${conditions.waveHeight} m` : '—'}
                            {conditions.isDemo && (
                              <span className="ml-2 rounded bg-amber-100 px-2 py-0.5 font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                                Données de démonstration (non réelles)
                              </span>
                            )}
                          </p>
                        ) : null}
                      </div>
                    )}
                  </div>

                  <RecoResults
                    products={products}
                    criteria={criteria}
                    conditions={activeConditions}
                    onBudgetChange={(b) => setCriteria((c) => ({ ...c, budget: b }))}
                    onEditCriteria={() => setCriteria(null)}
                    ownedProducts={ownedProducts}
                  />
                </div>
              )}
            </>
          )}
        </section>

        {/* Comment ça marche */}
        <section aria-label="Comment ça marche">
          <h2 className="section-title">Comment ça marche</h2>
          <div className="mt-6 grid gap-5 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.title} className="card p-6">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-ocean-gradient text-white">
                  <s.icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-bold text-deca-deep dark:text-white">{s.title}</h3>
                <p className="mt-1 text-sm text-deca-deep/70 dark:text-slate-400">{s.text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
