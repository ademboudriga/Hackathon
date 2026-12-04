import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';
import {
  LogOut, Package, Heart, ShoppingCart, Waves, UserCog, Save, Sun, Moon, Eye,
  MinusCircle, Volume2, Trash2, ArrowRight, Trophy, Clock, TrendingUp, CalendarDays,
  CheckCircle2, PauseCircle, PlayCircle, Mail, User as UserIcon, Loader2
} from 'lucide-react';
import { ordersApi, favoritesApi, surfApi } from '../api/endpoints';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { usePreferences } from '../context/PreferencesContext';
import Spinner from '../components/ui/Spinner';
import Skeleton from '../components/ui/Skeleton';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import ProductImage from '../components/ui/ProductImage';
import NextBestSession from '../components/surf/NextBestSession';
import RecentBadges from '../components/surf/RecentBadges';
import { formatPrice, formatDuration, formatDate, levelLabel } from '../utils/format';

/* ------------------------------------------------------------------ */
/* Constantes                                                          */
/* ------------------------------------------------------------------ */

const LEVELS = [
  { value: 'débutant', label: 'Débutant' },
  { value: 'intermédiaire', label: 'Intermédiaire' },
  { value: 'expert', label: 'Expert' }
];

const SPORTS = [
  { value: 'surf', label: 'Surf' },
  { value: 'running', label: 'Running' },
  { value: 'vélo', label: 'Vélo' },
  { value: 'natation', label: 'Natation' },
  { value: 'bodyboard', label: 'Bodyboard' }
];

const SPORT_LABELS = Object.fromEntries(SPORTS.map((s) => [s.value, s.label]));

const TABS = [
  { id: 'profile', label: 'Profil & préférences', icon: UserCog },
  { id: 'orders', label: 'Commandes', icon: Package },
  { id: 'favorites', label: 'Favoris', icon: Heart },
  { id: 'surf', label: 'Surfing', icon: Waves }
];

const ORDER_STATUS_STYLES = {
  'en attente': 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
  'payée': 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-200',
  'expédiée': 'bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200',
  'livrée': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
  'annulée': 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-200'
};
const ORDER_STATUS_DEFAULT = 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200';

const SESSION_STATUS = {
  active: { label: 'En cours', icon: PlayCircle, className: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200' },
  paused: { label: 'En pause', icon: PauseCircle, className: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200' },
  finished: { label: 'Terminée', icon: CheckCircle2, className: 'bg-deca-blue/10 text-deca-blue dark:bg-deca-blue/20 dark:text-cyan-200' }
};

function orderStatusStyle(status) {
  return ORDER_STATUS_STYLES[String(status || '').toLowerCase()] || ORDER_STATUS_DEFAULT;
}

/* ------------------------------------------------------------------ */
/* Petits composants locaux                                            */
/* ------------------------------------------------------------------ */

function StatCard({ icon: Icon, label, value, hint, to }) {
  const content = (
    <div className="card flex items-center gap-4 p-4 transition-shadow hover:shadow-card-hover">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-ocean-gradient text-white">
        <Icon className="h-6 w-6" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-deca-deep/60 dark:text-slate-400">{label}</p>
        <p className="truncate text-xl font-extrabold text-deca-deep dark:text-white">{value}</p>
        {hint && <p className="text-xs text-deca-deep/60 dark:text-slate-400">{hint}</p>}
      </div>
    </div>
  );
  return to ? (
    <Link to={to} className="block rounded-2xl focus-visible:outline-none">{content}</Link>
  ) : (
    content
  );
}

function ToggleRow({ icon: Icon, label, description, checked, onToggle, disabled }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={checked}
      className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors disabled:opacity-50 ${
        checked
          ? 'border-deca-blue bg-deca-blue/10'
          : 'border-deca-deep/15 hover:border-deca-blue/50 dark:border-white/15'
      }`}
    >
      <Icon className={`h-5 w-5 shrink-0 ${checked ? 'text-deca-blue' : 'text-deca-deep/60 dark:text-slate-300'}`} aria-hidden="true" />
      <span className="flex-1">
        <span className="block text-sm font-semibold text-deca-deep dark:text-white">{label}</span>
        {description && <span className="block text-xs text-deca-deep/60 dark:text-slate-400">{description}</span>}
      </span>
      <span
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? 'bg-deca-blue' : 'bg-deca-deep/20 dark:bg-white/20'}`}
        aria-hidden="true"
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${checked ? 'left-[1.375rem]' : 'left-0.5'}`} />
      </span>
    </button>
  );
}

function ListSkeleton({ rows = 3 }) {
  return (
    <div className="space-y-4">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="h-12 w-12 shrink-0 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-1/3" />
            <Skeleton className="h-3 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

function WeeklyTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const datum = payload[0].payload || {};
  return (
    <div className="rounded-xl border border-deca-deep/10 bg-white px-3 py-2 text-xs shadow-card dark:border-white/10 dark:bg-deca-navy">
      <p className="font-bold text-deca-deep dark:text-white">{label}</p>
      <p className="text-deca-deep/70 dark:text-slate-300">{datum.sessions || 0} session(s)</p>
      <p className="text-deca-deep/70 dark:text-slate-300">{formatDuration(datum.duration || 0)}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function Dashboard() {
  const { user, loading, logout, updateProfile } = useAuth();
  const { count: cartCount, total: cartTotal, loading: cartLoading } = useCart();
  const { notify } = useToast();
  const prefs = usePreferences();

  const [tab, setTab] = useState('profile');

  const [orders, setOrders] = useState({ data: [], loading: true, error: null });
  const [favorites, setFavorites] = useState({ data: [], loading: true, error: null });
  const [sessions, setSessions] = useState({ data: [], loading: true, error: null });
  const [stats, setStats] = useState({ data: null, loading: true, error: null });

  const [profile, setProfile] = useState({ name: '', sportLevel: 'débutant', preferredSport: 'surf' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [removingId, setRemovingId] = useState(null);

  /* --- Chargements --- */
  const loadOrders = useCallback(() => {
    setOrders((s) => ({ ...s, loading: true, error: null }));
    ordersApi.list()
      .then((d) => setOrders({ data: d.orders || [], loading: false, error: null }))
      .catch((e) => setOrders({ data: [], loading: false, error: e.friendlyMessage || 'Impossible de charger les commandes' }));
  }, []);

  const loadFavorites = useCallback(() => {
    setFavorites((s) => ({ ...s, loading: true, error: null }));
    favoritesApi.list()
      .then((d) => setFavorites({ data: d.favorites || [], loading: false, error: null }))
      .catch((e) => setFavorites({ data: [], loading: false, error: e.friendlyMessage || 'Impossible de charger les favoris' }));
  }, []);

  const loadSessions = useCallback(() => {
    setSessions((s) => ({ ...s, loading: true, error: null }));
    surfApi.list()
      .then((d) => setSessions({ data: d.sessions || [], loading: false, error: null }))
      .catch((e) => setSessions({ data: [], loading: false, error: e.friendlyMessage || 'Impossible de charger les sessions' }));
  }, []);

  const loadStats = useCallback(() => {
    setStats((s) => ({ ...s, loading: true, error: null }));
    surfApi.statistics()
      .then((d) => setStats({ data: d, loading: false, error: null }))
      .catch((e) => setStats({ data: null, loading: false, error: e.friendlyMessage || 'Impossible de charger les statistiques' }));
  }, []);

  useEffect(() => { loadOrders(); }, [loadOrders]);
  useEffect(() => { loadFavorites(); }, [loadFavorites]);
  useEffect(() => { loadSessions(); }, [loadSessions]);
  useEffect(() => { loadStats(); }, [loadStats]);

  // Synchronise le formulaire de profil avec l'utilisateur courant.
  useEffect(() => {
    if (user) {
      setProfile({
        name: user.name || '',
        sportLevel: user.sportLevel || 'débutant',
        preferredSport: user.preferredSport || 'surf'
      });
    }
  }, [user]);

  /* --- Dérivés --- */
  const firstName = (user?.name || '').trim().split(/\s+/)[0] || 'Sportif';
  const recentSessions = useMemo(
    () => [...sessions.data]
      .sort((a, b) => String(b.start_time || '').localeCompare(String(a.start_time || '')))
      .slice(0, 5),
    [sessions.data]
  );
  const weeklyData = stats.data?.weekly || [];
  const hasChart = weeklyData.length > 0 && (stats.data?.totalSessions || 0) > 0;

  /* --- Actions --- */
  async function saveProfile(e) {
    e.preventDefault();
    if (profile.name.trim().length < 2) {
      notify('Le nom doit contenir au moins 2 caractères.', 'warning');
      return;
    }
    setSavingProfile(true);
    try {
      await updateProfile({
        name: profile.name.trim(),
        sportLevel: profile.sportLevel,
        preferredSport: profile.preferredSport
      });
      notify('Profil mis à jour', 'success');
    } catch (err) {
      notify(err.friendlyMessage || 'Mise à jour impossible', 'error');
    } finally {
      setSavingProfile(false);
    }
  }

  async function removeFavorite(productId) {
    setRemovingId(productId);
    try {
      const d = await favoritesApi.remove(productId);
      setFavorites((s) => ({ ...s, data: d.favorites || [] }));
      notify('Retiré des favoris', 'info');
    } catch (err) {
      notify(err.friendlyMessage || 'Retrait impossible', 'error');
    } finally {
      setRemovingId(null);
    }
  }

  function handleLogout() {
    logout();
    notify('Vous êtes déconnecté', 'info');
  }

  /* --- Garde de chargement --- */
  if (loading) {
    return (
      <div className="container-app py-16">
        <Spinner label="Chargement de votre espace…" />
      </div>
    );
  }
  if (!user) return null;

  return (
    <div className="container-app py-8">
      {/* EN-TÊTE */}
      <motion.header
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative overflow-hidden rounded-3xl bg-ocean-gradient p-6 text-white sm:p-8"
      >
        <Waves className="pointer-events-none absolute -right-8 -top-8 h-48 w-48 text-white/10" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/15 text-2xl font-black">
              {firstName.charAt(0).toUpperCase()}
            </span>
            <div>
              <p className="text-sm text-white/80">Bonjour,</p>
              <h1 className="text-2xl font-black leading-tight sm:text-3xl">{firstName}</h1>
              <div className="mt-2 flex flex-wrap gap-2">
                <span className="badge bg-white/15 text-white">
                  Niveau : {levelLabel(user.sportLevel)}
                </span>
                <span className="badge bg-white/15 text-white">
                  Sport : {SPORT_LABELS[user.preferredSport] || user.preferredSport || '—'}
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="btn inline-flex w-fit items-center gap-2 rounded-xl border border-white/40 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" /> Se déconnecter
          </button>
        </div>
      </motion.header>

      {/* CARTES DE STATISTIQUES */}
      <section aria-label="Résumé" className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Package}
          label="Commandes"
          value={orders.loading ? '—' : orders.data.length}
          hint="Historique de vos achats"
        />
        <StatCard
          icon={Heart}
          label="Favoris"
          value={favorites.loading ? '—' : favorites.data.length}
          hint="Produits enregistrés"
        />
        <StatCard
          icon={ShoppingCart}
          label="Panier"
          value={cartLoading ? '—' : cartCount}
          hint={cartCount > 0 ? formatPrice(cartTotal) : 'Panier vide'}
          to="/panier"
        />
        <StatCard
          icon={Trophy}
          label="Sessions surf"
          value={stats.loading ? '—' : (stats.data?.totalSessions ?? 0)}
          hint={stats.data ? formatDuration(stats.data.totalDuration) + ' cumulées' : 'Suivi de progression'}
        />
      </section>

      {/* ONGLETS */}
      <div className="mt-8 flex flex-wrap gap-2" role="tablist" aria-label="Sections du tableau de bord">
        {TABS.map((t) => {
          const Icon = t.icon;
          const selected = tab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={selected}
              aria-controls={`panel-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
                selected
                  ? 'border-deca-blue bg-deca-blue text-white'
                  : 'border-deca-deep/15 bg-white text-deca-deep hover:border-deca-blue hover:text-deca-blue dark:border-white/15 dark:bg-white/5 dark:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" /> {t.label}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {/* ONGLET PROFIL */}
        {tab === 'profile' && (
          <motion.div
            role="tabpanel"
            id="panel-profile"
            aria-labelledby="tab-profile"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="grid gap-6 lg:grid-cols-2"
          >
            <section className="card p-6" aria-labelledby="profile-title">
              <h2 id="profile-title" className="text-lg font-bold text-deca-deep dark:text-white">
                Informations personnelles
              </h2>
              <form onSubmit={saveProfile} className="mt-5 space-y-5">
                <div>
                  <label htmlFor="profile-name" className="label">Nom complet</label>
                  <div className="relative">
                    <UserIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                    <input
                      id="profile-name"
                      type="text"
                      value={profile.name}
                      onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                      className="input pl-10"
                      autoComplete="name"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="profile-email" className="label">Adresse email</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                    <input id="profile-email" type="email" value={user.email || ''} className="input pl-10 opacity-70" readOnly disabled />
                  </div>
                  <p className="mt-1.5 text-xs text-deca-deep/60 dark:text-slate-400">L’adresse email ne peut pas être modifiée.</p>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="profile-level" className="label">Niveau sportif</label>
                    <select
                      id="profile-level"
                      value={profile.sportLevel}
                      onChange={(e) => setProfile((p) => ({ ...p, sportLevel: e.target.value }))}
                      className="input"
                    >
                      {LEVELS.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="profile-sport" className="label">Sport préféré</label>
                    <select
                      id="profile-sport"
                      value={profile.preferredSport}
                      onChange={(e) => setProfile((p) => ({ ...p, preferredSport: e.target.value }))}
                      className="input"
                    >
                      {SPORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </div>
                </div>

                <button type="submit" disabled={savingProfile} className="btn-primary w-full sm:w-auto">
                  {savingProfile ? (
                    <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Enregistrement…</>
                  ) : (
                    <><Save className="h-4 w-4" aria-hidden="true" /> Enregistrer</>
                  )}
                </button>
              </form>
            </section>

            <section className="card p-6" aria-labelledby="prefs-title">
              <h2 id="prefs-title" className="text-lg font-bold text-deca-deep dark:text-white">
                Préférences d’accessibilité
              </h2>
              <p className="mt-1 text-sm text-deca-deep/60 dark:text-slate-400">
                Adaptez l’interface à vos besoins.
              </p>
              <div className="mt-5 space-y-3">
                <ToggleRow
                  icon={prefs.theme === 'dark' ? Moon : Sun}
                  label="Mode sombre"
                  description="Réduit la fatigue visuelle dans un environnement peu éclairé."
                  checked={prefs.theme === 'dark'}
                  onToggle={prefs.toggleTheme}
                />
                <ToggleRow
                  icon={MinusCircle}
                  label="Mode anti-surcharge"
                  description="Masque les informations secondaires pour se concentrer sur l’essentiel."
                  checked={prefs.antiOverload}
                  onToggle={() => prefs.update({ antiOverload: !prefs.antiOverload })}
                />
                <ToggleRow
                  icon={Eye}
                  label="Lecture simplifiée"
                  description="Agrandit le texte principal pour une lecture plus confortable."
                  checked={prefs.simpleMode}
                  onToggle={() => prefs.update({ simpleMode: !prefs.simpleMode })}
                />
                <ToggleRow
                  icon={Volume2}
                  label="Synthèse vocale"
                  description={prefs.speechSupported ? 'La page peut être lue à voix haute.' : 'Non pris en charge par ce navigateur.'}
                  checked={prefs.speechEnabled}
                  disabled={!prefs.speechSupported}
                  onToggle={() => prefs.update({ speechEnabled: !prefs.speechEnabled })}
                />
              </div>
            </section>
          </motion.div>
        )}

        {/* ONGLET COMMANDES */}
        {tab === 'orders' && (
          <motion.section
            role="tabpanel"
            id="panel-orders"
            aria-labelledby="tab-orders"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="card p-6"
          >
            <h2 className="text-lg font-bold text-deca-deep dark:text-white">Mes commandes</h2>

            {orders.loading ? (
              <div className="mt-5"><ListSkeleton rows={3} /></div>
            ) : orders.error ? (
              <div className="mt-5"><ErrorState message={orders.error} onRetry={loadOrders} /></div>
            ) : orders.data.length === 0 ? (
              <div className="mt-5">
                <EmptyState
                  icon={Package}
                  title="Aucune commande"
                  message="Vos futures commandes apparaîtront ici."
                  action={<Link to="/boutique" className="btn-primary mt-1">Explorer la boutique <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>}
                />
              </div>
            ) : (
              <ul className="mt-5 space-y-5">
                {orders.data.map((order) => {
                  const itemCount = (order.items || []).reduce((n, it) => n + (it.quantity || 0), 0);
                  return (
                    <li key={order.id} className="rounded-2xl border border-deca-deep/10 p-4 dark:border-white/10">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-sm font-bold text-deca-deep dark:text-white">
                            Commande #{order.id}
                          </p>
                          <p className="flex items-center gap-1.5 text-xs text-deca-deep/60 dark:text-slate-400">
                            <CalendarDays className="h-3.5 w-3.5" aria-hidden="true" /> {formatDate(order.createdAt)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`badge ${orderStatusStyle(order.status)}`}>{order.status || 'En attente'}</span>
                          <span className="text-sm font-bold text-deca-deep dark:text-white">{formatPrice(order.total)}</span>
                        </div>
                      </div>

                      <p className="mt-2 text-xs text-deca-deep/60 dark:text-slate-400">
                        {`${itemCount} article${itemCount > 1 ? 's' : ''}`}
                      </p>

                      {(order.items || []).length > 0 && (
                        <ul className="mt-3 divide-y divide-deca-deep/10 dark:divide-white/10">
                          {order.items.map((it) => (
                            <li key={it.id ?? it.productId} className="flex items-center gap-3 py-2.5">
                              <ProductImage
                                product={{ name: it.name, brand: it.brand, images: it.image ? [it.image] : [] }}
                                alt={it.name}
                                className="h-12 w-12 shrink-0 rounded-lg"
                              />
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-semibold text-deca-deep dark:text-white">{it.name}</p>
                                <p className="text-xs text-deca-deep/60 dark:text-slate-400">
                                  {it.brand} · ×{it.quantity}
                                </p>
                              </div>
                              <span className="text-sm font-bold text-deca-deep dark:text-white">{formatPrice(it.subtotal)}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </motion.section>
        )}

        {/* ONGLET FAVORIS */}
        {tab === 'favorites' && (
          <motion.section
            role="tabpanel"
            id="panel-favorites"
            aria-labelledby="tab-favorites"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="card p-6"
          >
            <h2 className="text-lg font-bold text-deca-deep dark:text-white">Mes produits favoris</h2>

            {favorites.loading ? (
              <div className="mt-5"><ListSkeleton rows={3} /></div>
            ) : favorites.error ? (
              <div className="mt-5"><ErrorState message={favorites.error} onRetry={loadFavorites} /></div>
            ) : favorites.data.length === 0 ? (
              <div className="mt-5">
                <EmptyState
                  icon={Heart}
                  title="Aucun favori"
                  message="Ajoutez des produits à vos favoris pour les retrouver facilement."
                  action={<Link to="/boutique" className="btn-primary mt-1">Découvrir des produits <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>}
                />
              </div>
            ) : (
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {favorites.data.map((fav) => (
                  <article key={fav.id} className="card overflow-hidden">
                    <Link to={`/produit/${fav.productId}`} className="block">
                      <div className="aspect-[4/3] overflow-hidden bg-deca-foam dark:bg-white/5">
                        <ProductImage
                          product={{ name: fav.name, brand: fav.brand, productType: fav.productType, images: fav.image ? [fav.image] : [] }}
                          alt={fav.name}
                          className="h-full w-full transition-transform duration-500 hover:scale-105"
                        />
                      </div>
                    </Link>
                    <div className="p-4">
                      <p className="text-xs font-bold uppercase tracking-wide text-deca-blue">{fav.brand}</p>
                      <h3 className="mt-1 line-clamp-2 min-h-[2.6rem] text-sm font-bold leading-snug text-deca-deep dark:text-white">
                        <Link to={`/produit/${fav.productId}`}>{fav.name}</Link>
                      </h3>
                      <div className="mt-3 flex items-center justify-between gap-2">
                        <span className="text-lg font-extrabold text-deca-deep dark:text-white">{formatPrice(fav.price)}</span>
                        <button
                          type="button"
                          onClick={() => removeFavorite(fav.productId)}
                          disabled={removingId === fav.productId}
                          className="btn-danger px-3 py-2 text-xs"
                          aria-label={`Retirer ${fav.name} des favoris`}
                        >
                          {removingId === fav.productId ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          )}
                          Retirer
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </motion.section>
        )}

        {/* ONGLET SURFING */}
        {tab === 'surf' && (
          <motion.section
            role="tabpanel"
            id="panel-surf"
            aria-labelledby="tab-surf"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {stats.loading ? (
              <div className="card p-6"><ListSkeleton rows={2} /></div>
            ) : stats.error ? (
              <ErrorState message={stats.error} onRetry={loadStats} />
            ) : (
              <>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <StatCard icon={Trophy} label="Sessions" value={stats.data?.totalSessions ?? 0} hint="Total enregistrées" />
                  <StatCard icon={Clock} label="Durée totale" value={formatDuration(stats.data?.totalDuration || 0)} hint="Temps de pratique cumulé" />
                  <StatCard icon={TrendingUp} label="Durée moyenne" value={formatDuration(stats.data?.averageDuration || 0)} hint="Par session terminée" />
                  <StatCard icon={Waves} label="Plus longue" value={formatDuration(stats.data?.longestSession || 0)} hint="Meilleure session" />
                </div>

                {/* Widgets : prochaine meilleure session + badges récents */}
                <div className="grid gap-6 lg:grid-cols-2">
                  <NextBestSession level={user.sportLevel || 'intermédiaire'} />
                  <RecentBadges sessions={sessions.data} />
                </div>

                {hasChart && (
                  <div className="card p-6">
                    <h2 className="text-lg font-bold text-deca-deep dark:text-white">Sessions par jour</h2>
                    <p className="mt-1 text-sm text-deca-deep/60 dark:text-slate-400">Nombre de sessions et durée sur les 7 derniers jours.</p>
                    <div className="mt-4 h-[280px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={weeklyData} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.2)" vertical={false} />
                          <XAxis dataKey="day" tick={{ fill: '#64748b', fontSize: 12 }} tickLine={false} axisLine={false} />
                          <YAxis allowDecimals={false} tick={{ fill: '#64748b', fontSize: 12 }} tickLine={false} axisLine={false} />
                          <Tooltip content={<WeeklyTooltip />} cursor={{ fill: 'rgba(0,130,195,0.08)' }} />
                          <Bar dataKey="sessions" name="Sessions" fill="#0082C3" radius={[6, 6, 0, 0]} maxBarSize={44} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="card p-6">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-deca-deep dark:text-white">Dernières sessions</h2>
                <Link to="/surf" className="flex items-center gap-1 text-sm font-semibold text-deca-blue hover:underline">
                  Ouvrir Surfing Experience <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              {sessions.loading ? (
                <div className="mt-5"><ListSkeleton rows={3} /></div>
              ) : sessions.error ? (
                <div className="mt-5"><ErrorState message={sessions.error} onRetry={loadSessions} /></div>
              ) : recentSessions.length === 0 ? (
                <div className="mt-5">
                  <EmptyState
                    icon={Waves}
                    title="Aucune session"
                    message="Démarrez votre première session de surf pour suivre votre progression."
                    action={<Link to="/surf" className="btn-primary mt-1">Démarrer une session <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>}
                  />
                </div>
              ) : (
                <ul className="mt-5 divide-y divide-deca-deep/10 dark:divide-white/10">
                  {recentSessions.map((s) => {
                    const meta = SESSION_STATUS[s.status] || SESSION_STATUS.finished;
                    const StatusIcon = meta.icon;
                    return (
                      <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div className="flex items-center gap-3">
                          <StatusIcon className="h-5 w-5 text-deca-blue" aria-hidden="true" />
                          <div>
                            <p className="text-sm font-semibold text-deca-deep dark:text-white">{formatDate(s.start_time)}</p>
                            <p className="text-xs text-deca-deep/60 dark:text-slate-400">
                              Durée : {formatDuration(s.duration || 0)}
                            </p>
                          </div>
                        </div>
                        <span className={`badge ${meta.className}`}>{meta.label}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </motion.section>
        )}
      </div>
    </div>
  );
}
