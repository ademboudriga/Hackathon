import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Search, SlidersHorizontal, X, RotateCcw, ChevronDown, Waves, Compass,
  Package, Check, Sparkles
} from 'lucide-react';
import { productsApi } from '../api/endpoints';
import ProductGrid from '../components/product/ProductGrid';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';

const PAGE_SIZE = 8;

const SPORT_OPTIONS = [
  { value: '', label: 'Tous' },
  { value: 'surf', label: 'Surf', icon: Waves },
  { value: 'autres', label: 'Autres sports', icon: Compass }
];

const CATEGORIES = [
  { value: '', label: 'Toutes' },
  { value: 'Surf', label: 'Surf' },
  { value: 'Accessoires', label: 'Accessoires' },
  { value: 'Autres sports', label: 'Autres sports' }
];

const TYPES = [
  { value: '', label: 'Tous les types', desc: 'Aucun filtre de structure' },
  { value: 'simple', label: 'Simple', desc: 'Fiche produit classique' },
  { value: 'technical', label: 'Technique', desc: 'Caractéristiques détaillées' },
  { value: 'surfing_equipment', label: 'Surf', desc: 'Équipement de surf dédié' },
  { value: 'wearable', label: 'Connecté', desc: 'Objets connectés' },
  { value: 'protection', label: 'Protection', desc: 'Protection & sécurité' }
];

const PRICE_RANGES = [
  { key: 'all', label: 'Tous les prix', min: '', max: '' },
  { key: 'lt30', label: 'Moins de 30 €', min: '', max: '30' },
  { key: '30-100', label: '30 € – 100 €', min: '30', max: '100' },
  { key: '100-300', label: '100 € – 300 €', min: '100', max: '300' },
  { key: 'gt300', label: 'Plus de 300 €', min: '300', max: '' }
];

const LEVELS = [
  { value: '', label: 'Tous niveaux' },
  { value: 'débutant', label: 'Débutant' },
  { value: 'intermédiaire', label: 'Intermédiaire' },
  { value: 'expert', label: 'Expert' }
];

/** Panneau de filtres partagé (sidebar desktop / panneau repliable mobile). */
function FiltersPanel({
  category, type, sport, level, priceKey,
  onCategory, onType, onSport, onLevel, onPrice,
  onReset, activeCount
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-deca-deep dark:text-white">
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          Filtres
          {activeCount > 0 && <span className="badge bg-deca-blue text-white">{activeCount}</span>}
        </h2>
        {activeCount > 0 && (
          <button type="button" onClick={onReset} className="text-xs font-semibold text-deca-blue hover:underline">
            Réinitialiser
          </button>
        )}
      </div>

      <fieldset>
        <legend className="label">Sport</legend>
        <div className="flex flex-wrap gap-2">
          {SPORT_OPTIONS.map((o) => {
            const Icon = o.icon;
            return (
              <button
                key={o.value || 'all'} type="button" onClick={() => onSport(o.value)}
                className={`chip ${sport === o.value ? 'chip-active' : ''}`}
                aria-pressed={sport === o.value}
              >
                {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
                {o.label}
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Catégorie</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((o) => (
            <button
              key={o.value || 'all'} type="button" onClick={() => onCategory(o.value)}
              className={`chip ${category === o.value ? 'chip-active' : ''}`}
              aria-pressed={category === o.value}
            >
              {o.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Type Smart Description</legend>
        <div className="space-y-1.5">
          {TYPES.map((o) => {
            const isActive = type === o.value;
            return (
              <button
                key={o.value || 'all'} type="button" onClick={() => onType(o.value)}
                aria-pressed={isActive}
                className={`flex w-full items-start gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${isActive ? 'border-deca-blue bg-deca-blue/10' : 'border-deca-deep/15 hover:border-deca-blue dark:border-white/15'}`}
              >
                <span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${isActive ? 'border-deca-blue bg-deca-blue text-white' : 'border-deca-deep/30 dark:border-white/30'}`}>
                  {isActive && <Check className="h-3 w-3" aria-hidden="true" />}
                </span>
                <span>
                  <span className="block text-sm font-semibold text-deca-deep dark:text-slate-100">{o.label}</span>
                  {o.desc && <span className="block text-xs text-deca-deep/60 dark:text-slate-400">{o.desc}</span>}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Prix</legend>
        <div className="flex flex-wrap gap-2">
          {PRICE_RANGES.map((o) => (
            <button
              key={o.key} type="button" onClick={() => onPrice(o)}
              className={`chip ${priceKey === o.key ? 'chip-active' : ''}`}
              aria-pressed={priceKey === o.key}
            >
              {o.label}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Niveau</legend>
        <div className="flex flex-wrap gap-2">
          {LEVELS.map((o) => (
            <button
              key={o.value || 'all'} type="button" onClick={() => onLevel(o.value)}
              className={`chip ${level === o.value ? 'chip-active' : ''}`}
              aria-pressed={level === o.value}
            >
              {o.label}
            </button>
          ))}
        </div>
      </fieldset>
    </div>
  );
}

/** Shop — page Boutique : recherche, filtres, tri, pagination progressive. */
export default function Shop() {
  const [searchParams, setSearchParams] = useSearchParams();

  const qParam = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const type = searchParams.get('type') || '';
  const sport = searchParams.get('sport') || '';
  const sort = searchParams.get('sort') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';

  const [query, setQuery] = useState(qParam);
  const [level, setLevel] = useState('');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(null);
  const [moreError, setMoreError] = useState(null);
  // Pagination par curseur : `nextCursor` vient du backend, `hasMore` indique
  // s'il reste des pages, `total` = nombre de produits correspondant aux filtres.
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [total, setTotal] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  /** Met à jour l'URL (vide/null => suppression du paramètre). */
  const updateParams = useCallback((patch) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(patch).forEach(([k, v]) => {
        if (v === '' || v == null) next.delete(k);
        else next.set(k, v);
      });
      return next;
    });
  }, [setSearchParams]);

  // Synchronise le champ de recherche si l'URL change (ex. réinitialisation).
  useEffect(() => { setQuery(qParam); }, [qParam]);

  // Recherche dynamique (debounce) : met à jour l'URL et recharge les produits.
  useEffect(() => {
    const t = setTimeout(() => {
      const trimmed = query.trim();
      if (trimmed === qParam) return;
      updateParams({ q: trimmed });
    }, 380);
    return () => clearTimeout(t);
  }, [query, qParam, updateParams]);

  /** Construit les paramètres de requête (filtres + curseur) pour l'API. */
  const buildParams = useCallback((cursor) => {
    const params = { limit: PAGE_SIZE };
    if (qParam) params.q = qParam;
    if (category) params.category = category;
    if (type) params.type = type;
    if (sport) params.sport = sport; // 'surf' ou 'autres' (filtrés côté serveur)
    if (level) params.level = level;
    if (minPrice) params.minPrice = minPrice;
    if (maxPrice) params.maxPrice = maxPrice;
    if (sort) params.sort = sort;
    if (cursor) params.cursor = cursor;
    return params;
  }, [qParam, category, type, sport, level, minPrice, maxPrice, sort]);

  // Première page : rechargée dès qu'un filtre, un tri ou la recherche change.
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError(null);
    setMoreError(null);
    setProducts([]);
    setNextCursor(null);
    setHasMore(false);
    setTotal(0);

    productsApi.list(buildParams())
      .then((d) => {
        if (!alive) return;
        setProducts(d.products || []);
        setNextCursor(d.nextCursor || null);
        setHasMore(Boolean(d.hasMore));
        setTotal(typeof d.total === 'number' ? d.total : (d.products || []).length);
      })
      .catch((e) => { if (alive) setError(e.friendlyMessage || 'Impossible de charger le catalogue'); })
      .finally(() => { if (alive) setLoading(false); });

    return () => { alive = false; };
  }, [buildParams, reloadKey]);

  // Page suivante : on ajoute les produits suivants grâce au curseur renvoyé.
  const loadMore = useCallback(async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const d = await productsApi.list(buildParams(nextCursor));
      setProducts((prev) => [...prev, ...(d.products || [])]);
      setNextCursor(d.nextCursor || null);
      setHasMore(Boolean(d.hasMore));
      if (typeof d.total === 'number') setTotal(d.total);
    } catch (e) {
      setMoreError(e.friendlyMessage || 'Impossible de charger la suite du catalogue.');
    } finally {
      setLoadingMore(false);
    }
  }, [nextCursor, loadingMore, buildParams]);

  const priceKey = useMemo(() => {
    const found = PRICE_RANGES.find((r) => String(r.min) === String(minPrice) && String(r.max) === String(maxPrice));
    return found ? found.key : 'custom';
  }, [minPrice, maxPrice]);

  const activeCount =
    (category ? 1 : 0) + (type ? 1 : 0) + (sport ? 1 : 0) +
    (level ? 1 : 0) + ((minPrice || maxPrice) ? 1 : 0) + (qParam ? 1 : 0);

  const handleCategory = (v) => updateParams({ category: v });
  const handleType = (v) => updateParams({ type: v });
  const handleSport = (v) => updateParams({ sport: v });
  const handlePrice = (range) => updateParams({ minPrice: range.min, maxPrice: range.max });

  const resetFilters = () => {
    setLevel('');
    setQuery('');
    setSearchParams({});
  };

  const filterProps = {
    category, type, sport, level, priceKey,
    onCategory: handleCategory, onType: handleType, onSport: handleSport,
    onLevel: setLevel, onPrice: handlePrice, onReset: resetFilters, activeCount
  };

  const resultLabel = loading
    ? 'Chargement…'
    : `${total} produit${total > 1 ? 's' : ''} trouvé${total > 1 ? 's' : ''}`;

  return (
    <div className="container-app py-8">
      <header className="mb-6">
        <p className="badge bg-deca-blue/10 text-deca-blue dark:bg-deca-blue/20 dark:text-cyan-200">
          <Sparkles className="h-3 w-3" aria-hidden="true" /> Catalogue Smart Description
        </p>
        <h1 className="section-title mt-3">Boutique</h1>
        
      </header>

      <form
        role="search"
        onSubmit={(e) => { e.preventDefault(); updateParams({ q: query.trim() }); }}
        className="mb-6 flex gap-2"
      >
        <label className="relative flex-1">
          <span className="sr-only">Rechercher un produit</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Rechercher un produit, une marque, un sport…"
            className="input pl-10 pr-10"
            aria-label="Rechercher un produit"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-deca-deep dark:hover:text-white"
              aria-label="Effacer la recherche"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </label>
        <button type="submit" className="btn-primary hidden sm:inline-flex">Rechercher</button>
      </form>

      <div className="grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
        {/* Sidebar desktop */}
        <aside className="hidden lg:block" aria-label="Filtres produits">
          <div className="card sticky top-24 p-5">
            <FiltersPanel {...filterProps} />
          </div>
        </aside>

        <section aria-labelledby="resultats-produits-titre">
          <h2 id="resultats-produits-titre" className="sr-only">Résultats produits</h2>
          {/* Barre d'outils */}
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              className="btn-secondary lg:hidden"
              aria-expanded={mobileOpen}
              aria-controls="filtres-mobile"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> Filtres{activeCount > 0 ? ` (${activeCount})` : ''}
            </button>

            <p className="text-sm font-semibold text-deca-deep dark:text-slate-200" aria-live="polite">
              {resultLabel}
            </p>

            <div className="ml-auto flex items-center gap-2">
              {activeCount > 0 && (
                <button type="button" onClick={resetFilters} className="btn-ghost hidden text-xs sm:inline-flex">
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Réinitialiser
                </button>
              )}
              <label htmlFor="tri" className="text-sm text-deca-deep/70 dark:text-slate-300">Trier&nbsp;:</label>
              <select
                id="tri"
                value={sort}
                onChange={(e) => updateParams({ sort: e.target.value })}
                className="input w-auto py-2"
                aria-label="Trier les produits"
              >
                <option value="">Pertinence</option>
                <option value="price-asc">Prix croissant</option>
                <option value="price-desc">Prix décroissant</option>
                <option value="name-asc">Nom A → Z</option>
                <option value="name-desc">Nom Z → A</option>
              </select>
            </div>
          </div>

          {/* Panneau filtres mobile */}
          <AnimatePresence>
            {mobileOpen && (
              <motion.div
                id="filtres-mobile"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="mb-4 overflow-hidden lg:hidden"
              >
                <div className="card p-5">
                  <FiltersPanel {...filterProps} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Résultats */}
          {error ? (
            <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />
          ) : loading ? (
            <ProductGrid loading skeletonCount={PAGE_SIZE} />
          ) : products.length === 0 ? (
            <EmptyState
              title="Aucun produit trouvé"
              message="Aucun produit ne correspond à votre recherche ou à vos filtres actuels. Essayez d'élargir vos critères."
              icon={Package}
              action={(
                <button type="button" onClick={resetFilters} className="btn-primary mt-2">
                  <RotateCcw className="h-4 w-4" aria-hidden="true" /> Réinitialiser les filtres
                </button>
              )}
            />
          ) : (
            <>
              <ProductGrid products={products} />
              {moreError && (
                <p className="mt-6 text-center text-sm text-red-600 dark:text-red-400" role="alert">
                  {moreError}
                </p>
              )}
              {hasMore && (
                <div className="mt-8 flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={loadMore}
                    disabled={loadingMore}
                    className="btn-secondary disabled:opacity-60"
                  >
                    {loadingMore ? 'Chargement…' : 'Charger plus'} <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <p className="text-xs text-deca-deep/60 dark:text-slate-400" aria-live="polite">
                    {products.length} sur {total} produits affichés
                  </p>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
