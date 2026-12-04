import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, ShoppingCart, User, Menu, X, Sun, Moon, Accessibility,
  LogOut, LayoutDashboard, Waves, Eye, Type, Volume2, MinusCircle,
  BookOpenCheck, ScanEye, Focus
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { usePreferences } from '../../context/PreferencesContext';

const NAV = [
  { to: '/', label: 'Accueil' },
  { to: '/boutique', label: 'Boutique' },
  { to: '/surf', label: 'Surfing Experience' },
  { to: '/surf/coach', label: 'Surf AI Coach' },
  { to: '/recommandations', label: 'Recommandations' }
];

function Logo() {
  return (
    <Link to="/" className="flex items-center gap-2" aria-label="Decathlon Smart Sport — Accueil">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-ocean-gradient text-white shadow-sm">
        <Waves className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="leading-none">
        <span className="block text-sm font-black tracking-tight text-deca-deep dark:text-white">DECATHLON</span>
        <span className="block text-[11px] font-bold uppercase tracking-[0.18em] text-deca-ocean">Smart Sport</span>
      </span>
    </Link>
  );
}

function AccessibilityPanel({ onClose }) {
  const prefs = usePreferences();
  const panelRef = useRef(null);

  useEffect(() => {
    const panel = panelRef.current;
    const focusable = () => [...panel.querySelectorAll('button:not(:disabled), input:not(:disabled), select:not(:disabled), [href], [tabindex]:not([tabindex="-1"])')];
    focusable()[0]?.focus();
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = focusable();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    panel?.addEventListener('keydown', handleKeyDown);
    return () => panel?.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      ref={panelRef}
      id="panneau-accessibilite"
      className="absolute right-0 z-[100] mt-2 max-h-[80vh] w-80 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-2xl border border-deca-deep/10 bg-white p-4 shadow-card dark:border-white/10 dark:bg-deca-navy"
      role="dialog"
      aria-label="Réglages d'accessibilité"
      aria-modal="true"
      tabIndex={-1}
    >
      <h3 className="mb-3 text-sm font-bold text-deca-deep dark:text-white">Accessibilité</h3>

      <div className="space-y-3">
        <label className="flex items-center justify-between gap-3 text-sm">
          <span className="flex items-center gap-2 text-deca-deep dark:text-slate-200"><Type className="h-4 w-4" aria-hidden="true" /> Taille du texte</span>
          <input
            type="range" min="0.85" max="1.6" step="0.05"
            value={prefs.fontScale}
            onChange={(e) => prefs.update({ fontScale: parseFloat(e.target.value) })}
            className="w-28 accent-deca-blue"
            aria-label="Ajuster la taille du texte"
            aria-valuetext={`${Math.round(prefs.fontScale * 100)} %`}
          />
        </label>

        <label className="flex items-center justify-between gap-3 text-sm">
          <span className="text-deca-deep dark:text-slate-200">Interligne</span>
          <input
            type="range" min="1.3" max="2" step="0.05"
            value={prefs.lineSpacing}
            onChange={(e) => prefs.update({ lineSpacing: Number(e.target.value) })}
            className="w-28 accent-deca-blue"
            aria-label="Régler l’interligne"
            aria-valuetext={prefs.lineSpacing.toFixed(2)}
          />
        </label>

        <label className="flex items-center justify-between gap-3 text-sm">
          <span className="text-deca-deep dark:text-slate-200">Espacement des lettres</span>
          <input
            type="range" min="0" max="0.12" step="0.01"
            value={prefs.letterSpacing}
            onChange={(e) => prefs.update({ letterSpacing: Number(e.target.value) })}
            className="w-28 accent-deca-blue"
            aria-label="Régler l’espacement des lettres"
            aria-valuetext={`${Math.round(prefs.letterSpacing * 100)} %`}
          />
        </label>

        <button
          type="button"
          onClick={() => prefs.update({ dyslexiaFont: !prefs.dyslexiaFont })}
          className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-sm transition-colors ${prefs.dyslexiaFont ? 'border-deca-blue bg-deca-blue/10 text-deca-blue' : 'border-deca-deep/15 dark:border-white/15'}`}
          aria-pressed={prefs.dyslexiaFont}
        >
          <span className="flex items-center gap-2"><BookOpenCheck className="h-4 w-4" aria-hidden="true" /> Police adaptée à la dyslexie</span>
          <span className="text-xs font-bold">{prefs.dyslexiaFont ? 'ON' : 'OFF'}</span>
        </button>

        <label className="label block">
          <span className="flex items-center gap-2"><ScanEye className="h-4 w-4" aria-hidden="true" /> Palette daltonisme</span>
          <select
            className="input mt-1"
            value={prefs.colorVision}
            onChange={(event) => prefs.update({ colorVision: event.target.value })}
            aria-label="Choisir une palette adaptée au daltonisme"
          >
            <option value="standard">Standard</option>
            <option value="protanopia">Protanopie</option>
            <option value="deuteranopia">Deutéranopie</option>
            <option value="tritanopia">Tritanopie</option>
          </select>
        </label>

        <button
          type="button"
          onClick={() => prefs.update({ focusMode: !prefs.focusMode })}
          className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-sm transition-colors ${prefs.focusMode ? 'border-deca-blue bg-deca-blue/10 text-deca-blue' : 'border-deca-deep/15 dark:border-white/15'}`}
          aria-pressed={prefs.focusMode}
        >
          <span className="flex items-center gap-2"><Focus className="h-4 w-4" aria-hidden="true" /> Mode focus des fiches</span>
          <span className="text-xs font-bold">{prefs.focusMode ? 'ON' : 'OFF'}</span>
        </button>

        <button
          onClick={() => prefs.update({ antiOverload: !prefs.antiOverload })}
          className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-sm transition-colors ${prefs.antiOverload ? 'border-deca-blue bg-deca-blue/10 text-deca-blue' : 'border-deca-deep/15 dark:border-white/15'}`}
          aria-pressed={prefs.antiOverload}
        >
          <span className="flex items-center gap-2"><MinusCircle className="h-4 w-4" aria-hidden="true" /> Mode anti-surcharge</span>
          <span className="text-xs font-bold">{prefs.antiOverload ? 'ON' : 'OFF'}</span>
        </button>

        <button
          onClick={() => prefs.update({ simpleMode: !prefs.simpleMode })}
          className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-sm transition-colors ${prefs.simpleMode ? 'border-deca-blue bg-deca-blue/10 text-deca-blue' : 'border-deca-deep/15 dark:border-white/15'}`}
          aria-pressed={prefs.simpleMode}
        >
          <span className="flex items-center gap-2"><Eye className="h-4 w-4" aria-hidden="true" /> Lecture simplifiée</span>
          <span className="text-xs font-bold">{prefs.simpleMode ? 'ON' : 'OFF'}</span>
        </button>

        <button
          type="button"
          onClick={() => prefs.update({ speechEnabled: !prefs.speechEnabled })}
          disabled={!prefs.speechSupported}
          className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-sm transition-colors disabled:opacity-50 ${prefs.speechEnabled ? 'border-deca-blue bg-deca-blue/10 text-deca-blue' : 'border-deca-deep/15 dark:border-white/15'}`}
          aria-pressed={prefs.speechEnabled}
        >
          <span className="flex items-center gap-2"><Volume2 className="h-4 w-4" aria-hidden="true" /> Synthèse vocale</span>
          <span className="text-xs font-bold">{prefs.speechSupported ? (prefs.speechEnabled ? 'ON' : 'OFF') : 'N/A'}</span>
        </button>
        {prefs.speechEnabled && prefs.speechSupported && (
          <label className="flex items-center justify-between gap-3 text-sm">
            <span className="text-deca-deep dark:text-slate-200">Vitesse de lecture</span>
            <input
              type="range" min="0.7" max="1.5" step="0.1"
              value={prefs.speechRate}
              onChange={(e) => prefs.update({ speechRate: Number(e.target.value) })}
              className="w-28 accent-deca-blue"
              aria-label="Régler la vitesse de synthèse vocale"
              aria-valuetext={`${prefs.speechRate.toFixed(1)} fois`}
            />
          </label>
        )}

        <button
          type="button"
          onClick={prefs.toggleOceanSound}
          className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-sm transition-colors ${prefs.oceanSound ? 'border-deca-blue bg-deca-blue/10 text-deca-blue' : 'border-deca-deep/15 dark:border-white/15'}`}
          aria-pressed={prefs.oceanSound}
        >
          <span className="flex items-center gap-2"><Waves className="h-4 w-4" aria-hidden="true" /> Ambiance sonore océan</span>
          <span className="text-xs font-bold">{prefs.oceanSound ? 'ON' : 'OFF'}</span>
        </button>
      </div>
      <button type="button" onClick={onClose} className="btn-secondary mt-4 w-full">Fermer</button>
    </motion.div>
  );
}

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);
  const [query, setQuery] = useState('');
  const { isAuthenticated, user, logout } = useAuth();
  const { count } = useCart();
  const { theme, toggleTheme } = usePreferences();
  const navigate = useNavigate();
  const accessibilityButtonRef = useRef(null);
  const closeAccessibility = useCallback(() => {
    setA11yOpen(false);
    requestAnimationFrame(() => accessibilityButtonRef.current?.focus());
  }, []);

  const submitSearch = (e) => {
    e.preventDefault();
    navigate(`/boutique?q=${encodeURIComponent(query)}`);
    setMobileOpen(false);
  };

  return (
    <header id="navigation-principale" tabIndex={-1} className="sticky top-0 z-50 border-b border-deca-deep/10 bg-white/85 backdrop-blur-md dark:border-white/10 dark:bg-deca-navy/85">
      <div className="container-app flex h-16 items-center gap-4">
        <Logo />

        <nav className="ml-4 hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
          {NAV.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.to === '/'}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${isActive ? 'bg-deca-blue/10 text-deca-blue' : 'text-deca-deep/80 hover:bg-deca-blue/5 hover:text-deca-blue dark:text-slate-200'}`
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>

        <form onSubmit={submitSearch} className="ml-auto hidden max-w-xs flex-1 md:block" role="search">
          <label className="relative block">
            <span className="sr-only">Rechercher un produit</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un produit…"
              className="input pl-9"
            />
          </label>
        </form>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <div className="relative">
            <button
              ref={accessibilityButtonRef}
              onClick={() => {
                if (a11yOpen) closeAccessibility();
                else setA11yOpen(true);
              }}
              className="btn-ghost p-2"
              aria-label="Réglages d'accessibilité"
              aria-expanded={a11yOpen}
              aria-controls="panneau-accessibilite"
            >
              <Accessibility className="h-5 w-5" aria-hidden="true" />
            </button>
            <AnimatePresence>{a11yOpen && <AccessibilityPanel onClose={closeAccessibility} />}</AnimatePresence>
          </div>

          <button onClick={toggleTheme} className="btn-ghost p-2" aria-label={theme === 'dark' ? 'Activer le mode clair' : 'Activer le mode sombre'}>
            {theme === 'dark' ? <Sun className="h-5 w-5" aria-hidden="true" /> : <Moon className="h-5 w-5" aria-hidden="true" />}
          </button>

          <Link id="cart-link" to="/panier" className="btn-ghost relative p-2" aria-label={`Panier, ${count} article(s)`}>
            <ShoppingCart className="h-5 w-5" aria-hidden="true" />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {count}
              </span>
            )}
          </Link>

          {isAuthenticated ? (
            <div className="hidden items-center gap-1 sm:flex">
              <Link to="/dashboard" className="btn-ghost p-2" aria-label="Mon tableau de bord">
                <LayoutDashboard className="h-5 w-5" aria-hidden="true" />
              </Link>
              <button onClick={logout} className="btn-ghost p-2" aria-label="Se déconnecter">
                <LogOut className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <Link to="/connexion" className="btn-primary hidden sm:inline-flex">
              <User className="h-4 w-4" aria-hidden="true" /> Connexion
            </Link>
          )}

          <button onClick={() => setMobileOpen((o) => !o)} className="btn-ghost p-2 lg:hidden" aria-label="Ouvrir le menu" aria-expanded={mobileOpen}>
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-deca-deep/10 bg-white lg:hidden dark:border-white/10 dark:bg-deca-navy"
            aria-label="Navigation mobile"
          >
            <div className="container-app flex flex-col gap-1 py-3">
              <form onSubmit={submitSearch} className="mb-2 md:hidden" role="search">
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher…"
                  className="input"
                  aria-label="Rechercher un produit"
                />
              </form>
              {NAV.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  end={n.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-3 text-sm font-semibold ${isActive ? 'bg-deca-blue/10 text-deca-blue' : 'text-deca-deep dark:text-slate-200'}`
                  }
                >
                  {n.label}
                </NavLink>
              ))}
              {isAuthenticated ? (
                <>
                  <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="rounded-lg px-3 py-3 text-sm font-semibold text-deca-deep dark:text-slate-200">Tableau de bord</Link>
                  <button onClick={() => { logout(); setMobileOpen(false); }} className="rounded-lg px-3 py-3 text-left text-sm font-semibold text-red-600">Se déconnecter</button>
                </>
              ) : (
                <Link to="/connexion" onClick={() => setMobileOpen(false)} className="btn-primary mt-1">Connexion</Link>
              )}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
