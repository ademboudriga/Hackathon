import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Waves, Sparkles, ArrowRight, Search, Brain, Activity, ShieldCheck,
  Watch, Droplets, Compass, ChevronRight
} from 'lucide-react';
import { productsApi } from '../api/endpoints';
import ProductGrid from '../components/product/ProductGrid';
import ErrorState from '../components/ui/ErrorState';
import { HERO_SURF_IMAGE, THEME_IMAGES } from '../utils/images';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = [
  { key: 'Surf', label: 'Surf', icon: Waves, desc: 'Planches, combinaisons, accessoires', to: '/boutique?category=Surf' },
  { key: 'Accessoires', label: 'Accessoires', icon: Watch, desc: 'Montres, lunettes, protection', to: '/boutique?category=Accessoires' },
  { key: 'Autres sports', label: 'Autres sports', icon: Compass, desc: 'Running, vélo, natation', to: '/boutique?category=Autres%20sports' },
  { key: 'surf-equipment', label: 'Équipement de surf', icon: Droplets, desc: 'Smart Description surf dédiée', to: '/boutique?type=surfing_equipment' }
];

const AI_FEATURES = [
  { icon: Sparkles, title: 'Smart Description', text: 'La fiche produit s\'adapte à votre niveau : débutant, intermédiaire ou expert.' },
  { icon: Brain, title: 'Smart Recommendation', text: 'Le catalogue analysé selon votre sport, votre budget et vos besoins.' },
  { icon: Waves, title: 'Surf AI Coach', text: 'Un assistant généraliste qui répond aussi à vos questions sur le surf et les produits.' },
  { icon: Activity, title: 'Surfing Experience', text: 'Suivi de sessions, conditions marines et statistiques de progression.' }
];

export default function Home() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');

  useEffect(() => {
    let alive = true;
    productsApi.list()
      .then((d) => { if (alive) setProducts(d.products); })
      .catch((e) => { if (alive) setError(e.friendlyMessage || 'Impossible de charger le catalogue'); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const popular = [...products].sort((a, b) => (b.reviews?.notation || 0) - (a.reviews?.notation || 0)).slice(0, 8);
  const surfProducts = products.filter((p) => p.category === 'Surf').slice(0, 8);

  return (
    <div>
      {/* HERO */}
      <section className="relative isolate overflow-hidden">
        <img
          src={HERO_SURF_IMAGE}
          alt="Surfeur glissant sur une vague"
          className="absolute inset-0 h-full w-full object-cover"
          fetchpriority="high"
        />
        <div className="absolute inset-0 bg-surf-overlay" aria-hidden="true" />
        <div className="container-app relative flex min-h-[560px] flex-col justify-center py-20 text-white">
          <motion.p
            initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
            className="mb-4 inline-flex w-fit items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-widest backdrop-blur"
          >
            <Waves className="h-3.5 w-3.5" aria-hidden="true" /> Nuit de l'Info 2026 · Thème Surfing
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.05 }}
            className="max-w-3xl text-4xl font-black leading-tight tracking-tight sm:text-6xl"
          >
            Surfez plus loin avec une expérience sportive <span className="text-cyan-300">intelligente</span>.
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.12 }}
            className="mt-5 max-w-2xl text-base text-white/85 sm:text-lg"
          >
            Decathlon Smart Sport combine un catalogue sportif complet, une fiche produit qui s'adapte
            à votre niveau (défi Description Produit Caméléon) et un module Surfing Experience avec IA.
          </motion.p>

          <motion.form
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.18 }}
            onSubmit={(e) => { e.preventDefault(); navigate(`/boutique?q=${encodeURIComponent(search)}`); }}
            className="mt-8 flex max-w-xl gap-2" role="search"
          >
            <label className="relative flex-1">
              <span className="sr-only">Rechercher un produit</span>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input
                type="search" value={search} onChange={(e) => setSearch(e.target.value)}
                placeholder="Planche, combinaison, montre, running…"
                className="w-full rounded-xl border-0 bg-white px-4 py-3 pl-11 text-deca-deep shadow-lg focus:ring-2 focus:ring-cyan-300"
              />
            </label>
            <button type="submit" className="btn-primary">Rechercher</button>
          </motion.form>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/boutique" className="btn-primary">Explorer la boutique <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            <Link to="/surf" className="rounded-xl border border-white/40 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur transition-colors hover:bg-white/20">
              {isAuthenticated ? 'Ouvrir Surfing Experience' : 'Découvrir Surfing Experience'}
            </Link>
          </div>
        </div>
      </section>

      {/* CONCEPT */}
      <section className="container-app py-14">
        <div className="grid items-center gap-8 lg:grid-cols-2">
          <div>
            <span className="badge bg-deca-blue/10 text-deca-blue dark:bg-deca-blue/20 dark:text-cyan-200">Le concept</span>
            <h2 className="section-title mt-3">Un e-commerce qui s'adapte à vous</h2>
            <p className="mt-4 text-deca-deep/75 dark:text-slate-300">
              La <strong>Smart Description</strong> détecte automatiquement le type de produit et change réellement la
              structure de la fiche : chaussettes, vélo gravel, planche de surf, objet connecté ou protection.
              L'<strong>IA contextuelle</strong> adapte le contenu à votre niveau et vous recommande le bon matériel.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/produit/300219" className="btn-secondary">Voir un produit simple</Link>
              <Link to="/produit/342976" className="btn-secondary">Voir un produit technique</Link>
            </div>
          </div>
          <div className="card overflow-hidden">
            <img src={THEME_IMAGES.surf} alt="Ambiance surf Decathlon" className="h-full w-full object-cover" />
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="container-app pb-14">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="section-title">Catégories sportives</h2>
          <Link to="/boutique" className="flex items-center gap-1 text-sm font-semibold text-deca-blue hover:underline">
            Tout voir <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((c) => (
            <Link key={c.key} to={c.to} className="card group flex items-center gap-4 p-5 transition-shadow hover:shadow-card-hover">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-ocean-gradient text-white">
                <c.icon className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <p className="font-bold text-deca-deep dark:text-white">{c.label}</p>
                <p className="text-xs text-deca-deep/60 dark:text-slate-400">{c.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* IA */}
      <section className="bg-deca-deep py-16 text-white dark:bg-black/40">
        <div className="container-app">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <span className="badge bg-cyan-400/20 text-cyan-200">Intelligence Artificielle</span>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight">Une IA qui comprend le sport</h2>
              <p className="mt-4 text-slate-300">
                L'IA Smart Sport n'est pas un simple chatbot : elle adapte les descriptions, recommande des
                produits, résume les avis et accompagne les surfeurs avec des conseils liés au catalogue.
              </p>
              <Link to="/recommandations" className="btn-primary mt-6">
                <Sparkles className="h-4 w-4" aria-hidden="true" /> Tester les recommandations IA
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {AI_FEATURES.map((f) => (
                <div key={f.title} className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur">
                  <f.icon className="h-6 w-6 text-cyan-300" aria-hidden="true" />
                  <p className="mt-3 font-bold">{f.title}</p>
                  <p className="mt-1 text-sm text-slate-300">{f.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PRODUITS POPULAIRES */}
      <section className="container-app py-14">
        <div className="mb-6 flex items-end justify-between">
          <h2 className="section-title">Produits populaires</h2>
          <Link to="/boutique" className="flex items-center gap-1 text-sm font-semibold text-deca-blue hover:underline">
            Tout voir <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        {error ? (
          <ErrorState message={error} onRetry={() => window.location.reload()} />
        ) : (
          <ProductGrid products={popular} loading={loading} />
        )}
      </section>

      {/* PRODUITS SURF */}
      <section className="bg-deca-foam py-14 dark:bg-white/5">
        <div className="container-app">
          <div className="mb-6 flex items-end justify-between">
            <div>
              <span className="badge bg-cyan-100 text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-200">
                <Waves className="h-3 w-3" aria-hidden="true" /> Surf
              </span>
              <h2 className="section-title mt-2">L'univers du surf</h2>
            </div>
            <Link to="/boutique?category=Surf" className="flex items-center gap-1 text-sm font-semibold text-deca-blue hover:underline">
              Tout voir <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <ProductGrid products={surfProducts} loading={loading} />
        </div>
      </section>

      {/* CTA SURF EXPERIENCE */}
      <section className="container-app py-16">
        <div className="relative overflow-hidden rounded-3xl bg-ocean-gradient p-8 text-white sm:p-12">
          <div className="relative z-10 max-w-2xl">
            <ShieldCheck className="h-8 w-8 text-cyan-300" aria-hidden="true" />
            <h2 className="mt-4 text-3xl font-extrabold tracking-tight">SURFING EXPERIENCE</h2>
            <p className="mt-3 text-white/85">
              Démarrez une session, suivez sa durée, consultez les conditions marines réelles (UV, vent,
              température de l'eau, hauteur des vagues) et obtenez des conseils de sécurité personnalisés.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/surf" className="btn bg-white text-deca-deep hover:bg-slate-100">Démarrer une session</Link>
              <Link to="/surf/environnement" className="rounded-xl border border-white/40 px-4 py-2.5 text-sm font-semibold hover:bg-white/10">
                Voir les conditions marines
              </Link>
            </div>
          </div>
          <Waves className="pointer-events-none absolute -right-8 -top-8 h-64 w-64 text-white/10" aria-hidden="true" />
        </div>
      </section>
    </div>
  );
}
