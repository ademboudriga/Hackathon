import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Waves, Mail, Lock, Eye, EyeOff, LogIn, Loader2, ShoppingBag,
  Sparkles, ShieldCheck, Activity, ArrowRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const HIGHLIGHTS = [
  { icon: Activity, title: 'Suivi de sessions', text: 'Démarrez et suivez vos sessions de surf, avec statistiques de progression.' },
  { icon: Sparkles, title: 'IA contextuelle', text: 'Descriptions adaptées à votre niveau et recommandations personnalisées.' },
  { icon: ShieldCheck, title: 'Accessibilité', text: 'Thème sombre, anti-surcharge et synthèse vocale pour tous les usages.' }
];

/** Page de connexion : formulaire email / mot de passe + panneau illustratif. */
export default function Login() {
  const { login } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/dashboard';

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState('');

  const update = (key) => (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setApiError('');
  };

  function validate() {
    const next = {};
    const email = form.email.trim();
    if (!email) next.email = 'L’adresse email est requise.';
    else if (!EMAIL_RE.test(email)) next.email = 'Saisissez une adresse email valide.';
    if (!form.password) next.password = 'Le mot de passe est requis.';
    else if (form.password.length < 6) next.password = 'Le mot de passe doit contenir au moins 6 caractères.';
    return next;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    setApiError('');
    try {
      await login({ email: form.email.trim(), password: form.password });
      notify('Connexion réussie', 'success');
      navigate(from, { replace: true });
    } catch (err) {
      setApiError(err.friendlyMessage || 'Connexion impossible. Vérifiez vos identifiants.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="container-app py-10 lg:py-16">
      <div className="mx-auto grid max-w-5xl items-stretch gap-6 lg:grid-cols-2">
        {/* Formulaire */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="card p-6 sm:p-8"
        >
          <header className="mb-6">
            <span className="badge bg-deca-blue/10 text-deca-blue dark:bg-deca-blue/20 dark:text-cyan-200">
              Espace membre
            </span>
            <h1 className="section-title mt-3">Connexion</h1>
            <p className="mt-2 text-sm text-deca-deep/70 dark:text-slate-300">
              Accédez à votre tableau de bord : commandes, favoris, sessions de surf et préférences.
            </p>
          </header>

          {apiError && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-red-500/40 bg-red-50 px-4 py-3 text-sm font-medium text-red-800 dark:bg-red-950/40 dark:text-red-100"
            >
              {apiError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label htmlFor="email" className="label">Adresse email</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={form.email}
                  onChange={update('email')}
                  className="input pl-10"
                  placeholder="vous@exemple.fr"
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? 'email-error' : undefined}
                />
              </div>
              {errors.email && (
                <p id="email-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.email}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="password" className="label">Mot de passe</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={form.password}
                  onChange={update('password')}
                  className="input pl-10 pr-11"
                  placeholder="••••••••"
                  aria-invalid={!!errors.password}
                  aria-describedby={errors.password ? 'password-error' : undefined}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 hover:bg-deca-blue/10 hover:text-deca-blue"
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
                </button>
              </div>
              {errors.password && (
                <p id="password-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.password}
                </p>
              )}
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Connexion…
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" aria-hidden="true" /> Se connecter
                </>
              )}
            </button>
          </form>

          <div className="mt-5 flex items-start gap-3 rounded-xl border border-deca-blue/20 bg-deca-foam px-4 py-3 text-sm text-deca-deep dark:border-white/10 dark:bg-white/5 dark:text-slate-200">
            <ShoppingBag className="mt-0.5 h-4 w-4 shrink-0 text-deca-blue" aria-hidden="true" />
            <p>
              Votre panier de visiteur sera <strong>automatiquement fusionné</strong> avec votre compte
              dès la connexion : rien n’est perdu.
            </p>
          </div>

          <div className="mt-6 space-y-3">
            <Link to="/boutique" className="btn-secondary w-full">
              Continuer sans compte <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <p className="text-center text-sm text-deca-deep/70 dark:text-slate-300">
              Pas encore de compte ?{' '}
              <Link to="/inscription" className="font-semibold text-deca-blue hover:underline">
                Créer un compte
              </Link>
            </p>
          </div>
        </motion.div>

        {/* Panneau illustratif */}
        <aside className="relative hidden overflow-hidden rounded-2xl bg-ocean-gradient p-8 text-white lg:flex lg:flex-col lg:justify-between">
          <Waves className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 text-white/10" aria-hidden="true" />
          <Waves className="pointer-events-none absolute -bottom-12 -left-8 h-48 w-48 text-white/10" aria-hidden="true" />

          <div className="relative">
            <span className="badge bg-white/15 text-white">Surfing Experience</span>
            <h2 className="mt-4 text-3xl font-black leading-tight">
              L’océan vous attend.
            </h2>
            <p className="mt-3 text-sm text-white/85">
              Votre espace personnel réunit vos commandes, vos favoris, vos sessions de surf et vos
              préférences d’accessibilité — le tout au même endroit.
            </p>

            <ul className="mt-7 space-y-4">
              {HIGHLIGHTS.map(({ icon: Icon, title, text }) => (
                <li key={title} className="flex items-start gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/15">
                    <Icon className="h-5 w-5 text-cyan-200" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-sm font-bold">{title}</span>
                    <span className="block text-xs text-white/75">{text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="relative mt-8 text-xs text-white/70">
            Nuit de l’Info 2026 · Decathlon Smart Sport
          </p>
        </aside>
      </div>
    </div>
  );
}
