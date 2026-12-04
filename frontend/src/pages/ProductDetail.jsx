import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ChevronRight, ArrowLeft, PackageSearch, Sparkles } from 'lucide-react';
import { productsApi } from '../api/endpoints';
import Skeleton from '../components/ui/Skeleton';
import ErrorState from '../components/ui/ErrorState';
import EmptyState from '../components/ui/EmptyState';
import ProductGrid from '../components/product/ProductGrid';
import SimpleProductPage from '../components/smart/SimpleProductPage';
import TechnicalProductPage from '../components/smart/TechnicalProductPage';
import SurfProductPage from '../components/smart/SurfProductPage';
import WearableProductPage from '../components/smart/WearableProductPage';
import ProtectionProductPage from '../components/smart/ProtectionProductPage';
import GenericProductPage from '../components/smart/GenericProductPage';
import DailyProductConditions from '../components/surf/DailyProductConditions';

/** Association type de produit → fiche dédiée. */
const TYPE_COMPONENTS = {
  simple: SimpleProductPage,
  technical: TechnicalProductPage,
  surfing_equipment: SurfProductPage,
  wearable: WearableProductPage,
  protection: ProtectionProductPage
};

/** Squelette de chargement reproduisant la structure de la fiche. */
function ProductSkeleton() {
  return (
    <div className="container-app py-8">
      <Skeleton className="mb-6 h-4 w-64" />
      <div className="grid gap-8 lg:grid-cols-2">
        <Skeleton className="aspect-square w-full rounded-2xl" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
      <div className="mt-10 space-y-4">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    </div>
  );
}

/**
 * ProductDetail — fiche produit "caméléon".
 * Elle détecte le type du produit et délègue le rendu à la page de type
 * correspondante, ce qui fait varier la STRUCTURE de la fiche (et pas seulement
 * un libellé). Elle gère les états chargement / erreur / introuvable, le fil
 * d'Ariane, le bouton retour et la section de recommandations par type.
 */
export default function ProductDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [status, setStatus] = useState('loading'); // loading | ready | error | notfound
  const [product, setProduct] = useState(null);
  const [displayConfig, setDisplayConfig] = useState(null);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [related, setRelated] = useState([]);
  const [relatedLoading, setRelatedLoading] = useState(false);

  // Chargement du produit à chaque changement d'identifiant (ou réessai).
  useEffect(() => {
    let alive = true;
    setStatus('loading');
    setError(null);

    productsApi
      .get(id)
      .then((data) => {
        if (!alive) return;
        if (!data || !data.product) {
          setStatus('notfound');
          return;
        }
        setProduct(data.product);
        setDisplayConfig(data.displayConfig || null);
        setStatus('ready');
      })
      .catch((e) => {
        if (!alive) return;
        if (e?.response?.status === 404) {
          setStatus('notfound');
        } else {
          setError(e?.friendlyMessage || 'Impossible de charger ce produit.');
          setStatus('error');
        }
      });

    return () => { alive = false; };
  }, [id, reloadKey]);

  // Remonte en haut de page à chaque changement de produit.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [id]);

  // Chargement des produits du même type (recommandations "Vous aimerez aussi").
  useEffect(() => {
    if (status !== 'ready' || !product?.productType) {
      setRelated([]);
      return undefined;
    }
    let alive = true;
    setRelatedLoading(true);
    productsApi
      .byType(product.productType)
      .then((d) => {
        if (!alive) return;
        const list = (d?.products || []).filter((p) => String(p.id) !== String(product.id));
        setRelated(list.slice(0, 4));
      })
      .catch(() => { if (alive) setRelated([]); })
      .finally(() => { if (alive) setRelatedLoading(false); });

    return () => { alive = false; };
  }, [status, product]);

  const retry = useCallback(() => setReloadKey((k) => k + 1), []);

  const PageComponent = useMemo(
    () => (product && (TYPE_COMPONENTS[product.productType] || GenericProductPage)),
    [product]
  );

  if (status === 'loading') return <ProductSkeleton />;

  if (status === 'notfound') {
    return (
      <div className="container-app py-16">
        <EmptyState
          icon={PackageSearch}
          title="Produit introuvable"
          message="Ce produit n'existe pas ou n'est plus disponible. Découvrez le reste de notre catalogue."
          action={(
            <Link to="/boutique" className="btn-primary mt-2">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Retour à la boutique
            </Link>
          )}
        />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="container-app py-16">
        <ErrorState
          title="Impossible de charger le produit"
          message={error}
          onRetry={retry}
        />
      </div>
    );
  }

  return (
    <div className="container-app py-6 sm:py-8">
      {/* Fil d'Ariane */}
      <nav aria-label="Fil d'Ariane" className="mb-4">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-deca-deep/70 dark:text-slate-400">
          <li>
            <Link to="/" className="hover:text-deca-blue">Accueil</Link>
          </li>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <li>
            <Link to="/boutique" className="hover:text-deca-blue">Boutique</Link>
          </li>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <li aria-current="page" className="truncate font-semibold text-deca-deep dark:text-slate-100">
            {product.name}
          </li>
        </ol>
      </nav>

      <button
        type="button"
        onClick={() => {
          if (window.history.state && window.history.state.idx > 0) navigate(-1);
          else navigate('/boutique');
        }}
        className="btn-ghost mb-6 -ml-1"
        aria-label="Revenir à la page précédente"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Retour
      </button>

      {/* Fiche produit adaptée au type */}
      <PageComponent product={product} displayConfig={displayConfig} />

      {/* Conditions du jour (uniquement pour les produits de surf) */}
      <DailyProductConditions product={product} />

      {/* Recommandations par type */}
      {(relatedLoading || related.length > 0) && (
        <section className="mt-14" aria-labelledby="related-title">
          <h2 id="related-title" className="section-title mb-5 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-deca-blue" aria-hidden="true" />
            Vous aimerez aussi
          </h2>
          <ProductGrid
            products={related}
            loading={relatedLoading}
            skeletonCount={4}
          />
        </section>
      )}
    </div>
  );
}
