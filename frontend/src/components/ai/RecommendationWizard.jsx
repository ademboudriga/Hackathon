import { useEffect, useRef, useState } from 'react';
import { Wand2, Loader2 } from 'lucide-react';
import { aiApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import ProductCard from '../product/ProductCard';
import EmptyState from '../ui/EmptyState';

const SPORTS = [
  { id: 'surf', label: 'Surf' },
  { id: 'bodyboard', label: 'Bodyboard' },
  { id: 'running', label: 'Running' },
  { id: 'vélo', label: 'Vélo' },
  { id: 'natation', label: 'Natation' }
];
const LEVELS = [
  { id: 'débutant', label: 'Débutant' },
  { id: 'intermédiaire', label: 'Intermédiaire' },
  { id: 'expert', label: 'Expert' }
];

/**
 * RecommendationWizard — Smart Recommendation : l'IA analyse le catalogue
 * selon le sport, le niveau, le budget et les besoins de l'utilisateur.
 */
export default function RecommendationWizard({ initialValues = {}, user = null }) {
  const { user: authenticatedUser } = useAuth();
  const profile = user || authenticatedUser;
  const [form, setForm] = useState({
    sport: initialValues.sport || 'surf',
    level: initialValues.level || 'débutant',
    budget: initialValues.budget || 300,
    needs: initialValues.needs || ''
  });
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const editedFields = useRef(new Set());

  useEffect(() => {
    setForm((current) => ({
      ...current,
      sport: editedFields.current.has('sport')
        ? current.sport
        : profile?.preferredSport || initialValues.sport || 'surf',
      level: editedFields.current.has('level')
        ? current.level
        : profile?.sportLevel || initialValues.level || 'débutant'
    }));
  }, [profile?.preferredSport, profile?.sportLevel, initialValues.sport, initialValues.level]);

  const update = (k, v) => {
    editedFields.current.add(k);
    setForm((f) => ({ ...f, [k]: v }));
    setResult(null);
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    const budget = Number(form.budget);
    if (!Number.isFinite(budget) || budget < 20 || budget > 1500) {
      setError('Choisissez un budget compris entre 20 € et 1 500 €.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const data = await aiApi.recommendations({ ...form, budget });
      if (!data || !Array.isArray(data.products)) {
        throw new Error('La réponse du serveur est invalide. Réessayez dans un instant.');
      }
      setResult({ ...data, products: data.products });
    } catch (err) {
      setResult(null);
      setError(err.friendlyMessage || err.message || 'Impossible de charger les recommandations. Réessayez.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className="card grid gap-4 p-5 sm:grid-cols-2" aria-label="Critères de recommandation">
        <div>
          <label htmlFor="wiz-sport" className="label">Sport pratiqué</label>
          <select id="wiz-sport" value={form.sport} onChange={(e) => update('sport', e.target.value)} className="input">
            {SPORTS.map((sport) => <option key={sport.id} value={sport.id}>{sport.label}</option>)}
          </select>
        </div>

        <div>
          <label htmlFor="wiz-level" className="label">Niveau</label>
          <select id="wiz-level" value={form.level} onChange={(e) => update('level', e.target.value)} className="input">
            {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
        </div>

        <div>
        <label htmlFor="wiz-budget" className="label">Budget maximum : {Number(form.budget).toLocaleString('fr-FR')} €</label>
          <input
            id="wiz-budget" type="range" min="20" max="1500" step="10"
            value={form.budget}
            onChange={(e) => update('budget', e.target.value)}
            className="w-full accent-deca-blue"
          />
        </div>

        <div>
          <label htmlFor="wiz-needs" className="label">Besoins (optionnel)</label>
          <input
            id="wiz-needs" type="text" value={form.needs}
            onChange={(e) => update('needs', e.target.value)}
            placeholder="ex : débuter, progression, entretien…"
            className="input"
          />
        </div>

        <div className="sm:col-span-2">
          <button type="submit" disabled={loading} className="btn-primary w-full sm:w-auto">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Wand2 className="h-4 w-4" aria-hidden="true" />}
            {loading ? 'Analyse en cours…' : 'Obtenir mes recommandations'}
          </button>
        </div>
      </form>

      {error && (
        <div role="alert" className="rounded-xl border border-red-500/30 bg-red-50 px-4 py-3 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-100">
          {error}
        </div>
      )}

      {result && (
        <div aria-live="polite">
          {result.products.length ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {result.products.map((p, i) => <ProductCard key={p.id} product={p} index={i} />)}
            </div>
          ) : (
            <EmptyState
              title="Aucun produit trouvé"
              message="Essayez d’augmenter votre budget, de modifier le niveau ou le sport, ou de préciser un autre besoin."
            />
          )}
        </div>
      )}
    </div>
  );
}
