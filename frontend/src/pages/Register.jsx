import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Waves, Mail, Lock, Eye, EyeOff, User, UserPlus, Loader2,
  Gauge, Compass, Sparkles, ShieldCheck, ArrowRight
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

const HIGHLIGHTS = [
  { icon: Gauge, title: 'Fiche produit adaptative', text: 'La Smart Description s’adapte à votre niveau sportif.' },
  { icon: Sparkles, title: 'Recommandations IA', text: 'Des suggestions d’équipement selon vos besoins réels.' },
  { icon: ShieldCheck, title: 'Surfing Experience', text: 'Suivi de sessions et conditions marines en temps réel.' }
];

/** Page d'inscription : création de compte + profil sportif. */
export default function Register() {
  const { register } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    sportLevel: 'débutant',
    preferredSport: 'surf'
  });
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
    const name = form.name.trim();
    const email = form.email.trim();
    if (!name) next.name = 'Le nom est requis.';
    else if (name.length < 2) next.name = 'Le nom doit contenir au moins 2 caractères.';
    if (!email) next.email = 'L’adresse email est requise.';
    else if (!EMAIL_RE.test(email)) next.email = 'Saisissez une adresse email valide.';
    if (!form.password) next.password = 'Le mot de passe est requis.';
    else if (form.password.length < 6) next.password = 'Le mot de passe doit contenir au moins 6 caractères.';
    if (!form.confirmPassword) next.confirmPassword = 'Veuillez confirmer le mot de passe.';
    else if (form.confirmPassword !== form.password) next.confirmPassword = 'Les mots de passe ne correspondent pas.';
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
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        sportLevel: form.sportLevel,
        preferredSport: form.preferredSport
      });
      notify('Compte créé avec succès', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const status = err.response?.status;
      if (status === 409) {
        setApiError(err.friendlyMessage || 'Cette adresse email est déjà utilisée.');
      } else {
        setApiError(err.friendlyMessage || 'Inscription impossible pour le moment.');
      }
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
              Nouveau membre
            </span>
            <h1 className="section-title mt-3">Créer un compte</h1>
            <p className="mt-2 text-sm text-deca-deep/70 dark:text-slate-300">
              Quelques informations et votre expérience Smart Sport est personnalisée.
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
              <label htmlFor="name" className="label">Nom complet</label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  value={form.name}
                  onChange={update('name')}
                  className="input pl-10"
                  placeholder="Camille Surfer"
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? 'name-error' : undefined}
                />
              </div>
              {errors.name && (
                <p id="name-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.name}
                </p>
              )}
            </div>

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

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="password" className="label">Mot de passe</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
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

              <div>
                <label htmlFor="confirmPassword" className="label">Confirmation</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={form.confirmPassword}
                    onChange={update('confirmPassword')}
                    className="input pl-10"
                    placeholder="••••••••"
                    aria-invalid={!!errors.confirmPassword}
                    aria-describedby={errors.confirmPassword ? 'confirm-error' : undefined}
                  />
                </div>
                {errors.confirmPassword && (
                  <p id="confirm-error" role="alert" className="mt-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="sportLevel" className="label">Niveau sportif</label>
                <select
                  id="sportLevel"
                  name="sportLevel"
                  value={form.sportLevel}
                  onChange={update('sportLevel')}
                  className="input"
                >
                  {LEVELS.map((l) => (
                    <option key={l.value} value={l.value}>{l.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="preferredSport" className="label">Sport préféré</label>
                <select
                  id="preferredSport"
                  name="preferredSport"
                  value={form.preferredSport}
                  onChange={update('preferredSport')}
                  className="input"
                >
                  {SPORTS.map((s) => (
                    <option key={s.value} value={s.value}>{s.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Création du compte…
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" aria-hidden="true" /> Créer mon compte
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-deca-deep/70 dark:text-slate-300">
            Vous avez déjà un compte ?{' '}
            <Link to="/connexion" className="font-semibold text-deca-blue hover:underline">
              Se connecter
            </Link>
          </p>
        </motion.div>

        {/* Panneau illustratif */}
        <aside className="relative hidden overflow-hidden rounded-2xl bg-ocean-gradient p-8 text-white lg:flex lg:flex-col lg:justify-between">
          <Waves className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 text-white/10" aria-hidden="true" />
          <Compass className="pointer-events-none absolute -bottom-12 -left-10 h-48 w-48 text-white/10" aria-hidden="true" />

          <div className="relative">
            <span className="badge bg-white/15 text-white">Rejoignez Smart Sport</span>
            <h2 className="mt-4 text-3xl font-black leading-tight">
              Surfez plus loin.
            </h2>
            <p className="mt-3 text-sm text-white/85">
              Créez votre profil sportif et bénéficiez d’une expérience d’achat et de suivi qui
              s’adapte réellement à votre niveau.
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

          <Link
            to="/boutique"
            className="relative mt-8 inline-flex w-fit items-center gap-2 text-sm font-semibold text-white/90 hover:text-white"
          >
            Découvrir la boutique <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
