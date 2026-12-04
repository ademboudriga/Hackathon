import { Children, isValidElement, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useReducedMotion } from 'framer-motion';
import {
  Heart, ShoppingCart, Truck, Store, Package, ShieldCheck, Link2, Sparkles,
  Info, ListChecks, ChevronDown, ArrowLeft, ArrowRight, Volume2, CircleStop
} from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { usePreferences } from '../../context/PreferencesContext';
import { favoritesApi } from '../../api/endpoints';
import { formatPrice, levelLabel } from '../../utils/format';
import { TypeBadge, LevelBadge, PriceTag } from '../ui/Badges';
import StarRating from '../ui/StarRating';
import SmartDescriptionPanel from '../ai/SmartDescriptionPanel';
import SmartReviewsPanel from '../ai/SmartReviewsPanel';
import ProductGallery from './ProductGallery';
import ColorSelector from './ColorSelector';
import SizeSelector from './SizeSelector';
import QuantityStepper from './QuantityStepper';
import { getProductArtDirection } from './productArtDirection';
import WaveDivider from '../ui/WaveDivider';

/* ==========================================================================
   Blocs de section réutilisables (exportés pour les pages de type)
   ========================================================================== */

/**
 * InfoSection — carte de section avec titre.
 * En mode lecture simplifiée, les sections marquées `secondary` sont repliées.
 */
export function InfoSection({ id, title, icon: Icon = Info, secondary = false, description, children }) {
  const { simpleMode } = usePreferences();
  if (children == null || children === false) return null;

  const headingId = id || `section-${title.replace(/\s+/g, '-').toLowerCase()}`;

  const header = (
    <span className="flex items-center gap-2">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-deca-blue/10 text-deca-blue">
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="text-lg font-extrabold text-deca-deep dark:text-white">{title}</span>
    </span>
  );

  if (simpleMode && secondary) {
    return (
      <details className="card group overflow-hidden" id={headingId}>
        <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 [&::-webkit-details-marker]:hidden">
          {header}
          <ChevronDown className="h-4 w-4 text-deca-deep/50 transition-transform group-open:rotate-180 dark:text-slate-400" aria-hidden="true" />
        </summary>
        <div className="border-t border-deca-deep/10 px-5 py-4 dark:border-white/10">{children}</div>
      </details>
    );
  }

  return (
    <section className="card p-5" aria-labelledby={headingId}>
      <h2 id={headingId} className="mb-3">
        {header}
      </h2>
      {description && <p className="mb-3 text-sm text-deca-deep/70 dark:text-slate-300">{description}</p>}
      {children}
    </section>
  );
}

/** Liste des fonctionnalités (titre + valeur). */
export function FunctionalitiesList({ functionalities = [] }) {
  const list = (functionalities || []).filter((f) => f && (f.functionalityTitle || f.functionalityValue));
  if (!list.length) return null;
  return (
    <ul className="space-y-3">
      {list.map((f, i) => (
        <li key={i} className="rounded-xl border border-deca-deep/10 p-3 dark:border-white/10">
          {f.functionalityTitle && (
            <p className="text-sm font-bold text-deca-blue">{f.functionalityTitle}</p>
          )}
          {f.functionalityValue && (
            <p className="mt-1 whitespace-pre-line text-sm text-deca-deep/80 dark:text-slate-300">
              {f.functionalityValue}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Composition / matériaux avec répartition en pourcentage. */
export function MaterialsList({ materials = [] }) {
  const list = (materials || []).filter((m) => m && (m.material || m.part));
  if (!list.length) return null;
  return (
    <ul className="space-y-2.5">
      {list.map((m, i) => (
        <li key={i}>
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="font-semibold text-deca-deep dark:text-slate-100">{m.part || 'Composant'}</span>
            <span className="text-deca-deep/70 dark:text-slate-300">{m.material}</span>
          </div>
          {typeof m.percentage === 'number' && (
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-deca-deep/10 dark:bg-white/10" aria-hidden="true">
              <div className="h-full rounded-full bg-ocean-gradient" style={{ width: `${Math.min(100, Math.max(0, m.percentage))}%` }} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Entretien : consignes texte + symboles de lavage. */
export function CareGuide({ instructions = [], symbols = [] }) {
  const instr = (instructions || []).filter((c) => c && c.name);
  const syms = (symbols || []).filter((s) => s && s.careSymbolLabel);
  if (!instr.length && !syms.length) return null;
  return (
    <div className="space-y-3">
      {instr.length > 0 && (
        <ul className="list-disc space-y-1.5 pl-5 text-sm text-deca-deep/80 dark:text-slate-300">
          {instr.map((c) => <li key={c.id || c.name}>{c.name}</li>)}
        </ul>
      )}
      {syms.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {syms.map((s) => (
            <span key={s.careSymbolId || s.careSymbolLabel} className="chip text-deca-deep dark:text-slate-200">
              {s.careSymbolLabel}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** Dimensions + poids. */
export function DimensionsBlock({ dimensions, weight }) {
  const dims = dimensions || null;
  const weightText =
    typeof weight === 'string'
      ? weight
      : weight && typeof weight === 'object'
        ? [weight.value != null ? `${weight.value} ${weight.unit || ''}`.trim() : null, weight.note]
            .filter(Boolean)
            .join(' — ')
        : null;

  const rows = [];
  if (dims) {
    const unit = dims.unit || 'cm';
    if (dims.length != null) rows.push(['Longueur', `${dims.length} ${unit}`]);
    if (dims.width != null) rows.push(['Largeur', `${dims.width} ${unit}`]);
    if (dims.height != null) rows.push(['Épaisseur / hauteur', `${dims.height} ${unit}`]);
    if (dims.braceletLength) rows.push(['Longueur du bracelet', dims.braceletLength]);
  }
  if (weightText) rows.push(['Poids', weightText]);

  if (!rows.length && !(dims && dims.note)) return null;

  return (
    <div className="space-y-3">
      {rows.length > 0 && (
        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {rows.map(([k, v]) => (
            <div key={k} className="rounded-xl bg-deca-foam px-3.5 py-2.5 dark:bg-white/5">
              <dt className="text-xs font-semibold uppercase tracking-wide text-deca-deep/55 dark:text-slate-400">{k}</dt>
              <dd className="text-sm font-medium text-deca-deep dark:text-slate-100">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {dims && dims.note && (
        <p className="text-xs text-deca-deep/60 dark:text-slate-400">{dims.note}</p>
      )}
    </div>
  );
}

/** Liste de conseils (sécurité, usage…). */
export function TipList({ tips = [], icon: Icon = ListChecks, tone = 'blue' }) {
  const list = (tips || []).filter(Boolean);
  if (!list.length) return null;
  const toneCls =
    tone === 'amber'
      ? 'text-amber-600 dark:text-amber-400'
      : tone === 'cyan'
        ? 'text-cyan-600 dark:text-cyan-300'
        : 'text-deca-blue';
  return (
    <ul className="space-y-2">
      {list.map((t, i) => (
        <li key={i} className="flex items-start gap-2 text-sm text-deca-deep/85 dark:text-slate-200">
          <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${toneCls}`} aria-hidden="true" />
          <span>{typeof t === 'string' ? t : t.label || t.name}</span>
        </li>
      ))}
    </ul>
  );
}

/** Indicateur de disponibilité et de stock. */
export function AvailabilityBlock({ product }) {
  if (!product) return null;
  const sizes = Array.isArray(product.sizes) ? product.sizes : [];
  const availableSizes = sizes.filter((s) => s.available !== false);
  const totalStock = availableSizes.reduce((sum, s) => sum + (typeof s.stock === 'number' ? s.stock : 0), 0);

  const rows = [];
  rows.push([
    product.availableOnline ? 'Disponible en ligne' : 'Indisponible en ligne',
    product.availableOnline,
    product.availableOnline ? <Truck key="t" className="h-4 w-4" aria-hidden="true" /> : null
  ]);
  if (product.sellableOnline != null) {
    rows.push([product.sellableOnline ? 'Commandable en ligne' : 'Non commandable en ligne', product.sellableOnline, null]);
  }
  if (sizes.length) {
    rows.push([`${availableSizes.length} taille(s) disponible(s)`, availableSizes.length > 0, null]);
    if (totalStock > 0) rows.push([`${totalStock} article(s) en stock`, true, <Package key="p" className="h-4 w-4" aria-hidden="true" />]);
  }

  return (
    <ul className="space-y-2">
      {rows.map(([label, ok, icon], i) => (
        <li key={i} className="flex items-center gap-2 text-sm">
          {icon || <Store className="h-4 w-4 text-deca-deep/50 dark:text-slate-400" aria-hidden="true" />}
          <span className={ok ? 'font-medium text-emerald-600 dark:text-emerald-400' : 'font-medium text-deca-deep/60 dark:text-slate-400'}>
            {label}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Liens vers les accessoires associés. */
export function AccessoryLinks({ accessories = [] }) {
  const list = (accessories || []).filter((a) => a && a.name && a.supermodelId);
  if (!list.length) return null;
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {list.map((a) => (
        <li key={a.supermodelId}>
          <Link
            to={`/produit/${a.supermodelId}`}
            className="flex items-center justify-between gap-2 rounded-xl border border-deca-deep/10 px-3.5 py-2.5 text-sm transition-colors hover:border-deca-blue hover:text-deca-blue dark:border-white/10"
          >
            <span className="font-medium text-deca-deep dark:text-slate-100">{a.name}</span>
            {a.relation && <span className="text-[11px] uppercase tracking-wide text-deca-deep/50 dark:text-slate-400">{a.relation}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function getSectionLabel(node, index) {
  if (isValidElement(node)) {
    const props = node.props || {};
    if (props.title) return String(props.title);
    if (props['aria-label']) return String(props['aria-label']);
    const componentLabels = {
      SurfInfo: 'Programme surf',
      SizeGuide: 'Guide des tailles',
      SecondLifeCard: 'Seconde Vie & réparabilité',
      FieldContext: 'Mise en situation terrain',
      ProductCompare: 'Comparer des produits',
      SessionPack: 'Composer mon pack session',
      HotspotViewer: 'Explorer les détails du produit'
    };
    const componentLabel = componentLabels[node.type?.name];
    if (componentLabel) return componentLabel;
    const nested = Children.toArray(props.children).map((child) => getSectionLabel(child, -1)).find((label) => label && label !== 'Section');
    if (nested) return nested;
  }
  return index >= 0 ? `Section ${index + 1}` : '';
}

function FocusSections({ children, enabled, productId }) {
  const sections = Children.toArray(children);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeRef = useRef(null);
  const {
    speechEnabled, speechSupported, speak, stopSpeak,
    speechHighlight, speechStatus
  } = usePreferences();

  useEffect(() => {
    setActiveIndex(0);
    stopSpeak();
  }, [productId, stopSpeak]);

  useEffect(() => {
    if (enabled) activeRef.current?.focus();
  }, [enabled, activeIndex]);

  useEffect(() => {
    if (!enabled || sections.length < 2) return undefined;
    const onKeyDown = (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target;
      if (target?.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(target?.tagName || '')) return;
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        setActiveIndex((index) => (index + 1) % sections.length);
        stopSpeak();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setActiveIndex((index) => (index - 1 + sections.length) % sections.length);
        stopSpeak();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [enabled, sections.length, stopSpeak]);

  if (!sections.length) return null;

  const visible = enabled ? [{ node: sections[activeIndex], index: activeIndex }] : sections.map((node, index) => ({ node, index }));
  const label = getSectionLabel(sections[activeIndex], activeIndex);

  const narrate = (index, container) => {
    if (!speechEnabled || !speechSupported || !container) return;
    const copy = container.cloneNode(true);
    copy.querySelectorAll('button, svg, [aria-hidden="true"], .sr-only, input, select, textarea').forEach((item) => item.remove());
    const text = copy.innerText || copy.textContent || '';
    if (text.trim()) speak(text);
    setActiveIndex(index);
  };

  return (
    <div className="space-y-5">
      {enabled && (
        <div className="focus-mode-controls sticky top-20 z-20 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-deca-blue/20 bg-white/95 p-3 shadow-card backdrop-blur dark:bg-deca-navy/95">
          <div>
            <p className="text-sm font-bold text-deca-deep dark:text-white">Mode focus · {label}</p>
            <p className="text-xs text-deca-deep/65 dark:text-slate-300" aria-live="polite">
              Section {activeIndex + 1} sur {sections.length} · utilisez les flèches gauche et droite
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => { setActiveIndex((index) => (index - 1 + sections.length) % sections.length); stopSpeak(); }}
              aria-label="Afficher la section précédente"
              disabled={sections.length < 2}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Précédente
            </button>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => { setActiveIndex((index) => (index + 1) % sections.length); stopSpeak(); }}
              aria-label="Afficher la section suivante"
              disabled={sections.length < 2}
            >
              Suivante <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {speechStatus !== 'idle' && (
        <div className="speech-highlight-caption rounded-xl border border-amber-400/40 bg-amber-50 p-3 text-sm dark:bg-amber-950/25" aria-live="polite">
          <p className="font-semibold text-deca-deep dark:text-white">
            {speechStatus === 'playing' ? 'Lecture en cours' : 'Lecture terminée'}
          </p>
          {speechHighlight && <p className="mt-1 text-deca-deep dark:text-slate-100"><mark>{speechHighlight}</mark></p>}
          {speechStatus === 'playing' && (
            <button type="button" className="btn-secondary mt-2" onClick={stopSpeak}>
              <CircleStop className="h-4 w-4" aria-hidden="true" /> Arrêter la lecture
            </button>
          )}
        </div>
      )}

      <div className="space-y-5">
        {visible.map(({ node, index }) => {
          const sectionLabel = getSectionLabel(node, index);
          return (
            <div
              key={`focus-section-${productId}-${index}`}
              ref={enabled ? activeRef : undefined}
              role={enabled ? 'region' : undefined}
              aria-label={enabled ? sectionLabel : undefined}
              tabIndex={enabled ? -1 : undefined}
            >
              <div className="mb-2 flex justify-end">
                <button
                  type="button"
                  className="btn-ghost px-3 py-2 text-xs"
                  onClick={(event) => narrate(index, event.currentTarget.parentElement.nextElementSibling)}
                  disabled={!speechEnabled || !speechSupported}
                  aria-label={`Lire la section ${sectionLabel}`}
                  title={!speechEnabled ? 'Activez la synthèse vocale dans les réglages d’accessibilité' : undefined}
                >
                  <Volume2 className="h-4 w-4" aria-hidden="true" /> Lire cette section
                </button>
              </div>
              <div data-narratable-section="true">{node}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ==========================================================================
   Squelette principal de la fiche produit
   ========================================================================== */

export default function SmartLayout({ product, displayConfig, children }) {
  const dc = displayConfig || product?.displayConfig || {};
  const { addToCart } = useCart();
  const { isAuthenticated } = useAuth();
  const { notify } = useToast();
  const { simpleMode, antiOverload, focusMode } = usePreferences();
  const prefersReducedMotion = useReducedMotion();
  const artDirection = getProductArtDirection(product);

  const [quantity, setQuantity] = useState(1);
  const [size, setSize] = useState(null);
  const [color, setColor] = useState(null);
  const [favorite, setFavorite] = useState(false);
  const [favBusy, setFavBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [boardFlight, setBoardFlight] = useState(null);
  const addButtonRef = useRef(null);
  const flightTimerRef = useRef(null);

  useEffect(() => () => window.clearTimeout(flightTimerRef.current), []);

  const sizes = Array.isArray(product?.sizes) ? product.sizes : [];
  const colors = Array.isArray(product?.colors) ? product.colors : [];
  const showSize = dc.sizeSelector !== false && sizes.length > 0;
  const showColor = dc.colorSelector !== false && colors.length > 0;
  const showGallery = dc.gallery !== false;
  const requireSize = showSize;
  const missingSize = requireSize && !size;
  const selectedSizeObj = sizes.find((s) => s.label === size) || (sizes.length === 1 ? sizes[0] : null);
  const maxStock = typeof selectedSizeObj?.stock === 'number' && selectedSizeObj.stock > 0 ? selectedSizeObj.stock : 20;

  // Réinitialise la sélection lors d'un changement de fiche produit.
  useEffect(() => {
    setQuantity(1);
    setColor(null);
    setSize(sizes.length === 1 ? sizes[0].label : null);
  }, [product?.id]);

  // Récupère l'état favori de l'utilisateur connecté.
  useEffect(() => {
    let alive = true;
    if (!isAuthenticated || !product?.id) {
      setFavorite(false);
      return () => { alive = false; };
    }
    favoritesApi
      .list()
      .then((data) => {
        const list = data?.favorites || [];
        if (alive) setFavorite(list.some((f) => String(f.productId) === String(product.id)));
      })
      .catch(() => { /* silencieux : simple indicateur */ });
    return () => { alive = false; };
  }, [isAuthenticated, product?.id]);

  const unitPrice = useMemo(() => {
    if (!product?.pricing) return null;
    const { price, promoPrice, isPromo } = product.pricing;
    const onSale = isPromo || (promoPrice != null && promoPrice < price);
    return onSale ? promoPrice : price;
  }, [product?.pricing]);

  if (!product) return null;

  const animateBoardToCart = () => {
    if (antiOverload || prefersReducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cart = document.getElementById('cart-link')?.getBoundingClientRect();
    const button = addButtonRef.current?.getBoundingClientRect();
    if (!cart || !button) return;
    const flight = {
      id: Date.now(),
      x: button.left + button.width / 2 - 22,
      y: button.top + button.height / 2 - 6,
      dx: cart.left + cart.width / 2 - (button.left + button.width / 2),
      dy: cart.top + cart.height / 2 - (button.top + button.height / 2)
    };
    setBoardFlight({ ...flight, moving: false });
    requestAnimationFrame(() => setBoardFlight((current) => current?.id === flight.id ? { ...current, moving: true } : current));
    window.clearTimeout(flightTimerRef.current);
    flightTimerRef.current = window.setTimeout(() => setBoardFlight(null), 720);
  };

  const handleAdd = async () => {
    if (missingSize) {
      notify('Veuillez choisir une taille avant d\'ajouter au panier.', 'warning');
      return;
    }
    setAdding(true);
    try {
      await addToCart(product, { quantity, size, color: color?.label ?? null });
      animateBoardToCart();
    } finally {
      setAdding(false);
    }
  };

  const toggleFavorite = async () => {
    if (!isAuthenticated) {
      notify('Connectez-vous pour ajouter aux favoris.', 'info');
      return;
    }
    setFavBusy(true);
    try {
      if (favorite) {
        await favoritesApi.remove(product.id);
        setFavorite(false);
        notify('Retiré des favoris.', 'info');
      } else {
        await favoritesApi.add(product.id);
        setFavorite(true);
        notify('Ajouté aux favoris.', 'success');
      }
    } catch (e) {
      notify(e.friendlyMessage || 'Action impossible pour le moment.', 'error');
    } finally {
      setFavBusy(false);
    }
  };

  const accessories = dc.compatibleAccessories !== false ? (product.relatedAccessories || []) : [];
  const reviews = product.reviews || null;
  const artStyle = {
    '--accent': artDirection.accent,
    '--accent-2': artDirection.accent2,
    '--surface': artDirection.surface,
    '--hero-gradient': artDirection.heroGradient,
    '--hero-ink': artDirection.heroInk,
    '--art-ink': artDirection.ink
  };

  return (
    <div className="product-art-page space-y-8 sm:space-y-10" style={artStyle}>
      <section
        className="product-art-banner relative isolate overflow-hidden rounded-3xl border px-6 py-7 sm:px-9 sm:py-9"
        aria-label={`Univers visuel : ${artDirection.title}`}
      >
        <div
          className={`product-art-pattern product-art-pattern--${artDirection.motif}`}
          aria-hidden="true"
        />
        {!antiOverload && (
          <WaveDivider className="ocean-decoration absolute inset-x-0 bottom-0 z-0 h-20 sm:h-28" />
        )}
        <div className="relative z-10 flex min-h-32 items-end justify-between gap-5">
          <div className="max-w-2xl">
            <p className="mb-3 flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.2em] product-art-accent">
              <span className="h-px w-7 bg-current" aria-hidden="true" />
              Édition {artDirection.edition} · {product.brand || 'Collection sport'}
            </p>
            <h1 className="max-w-xl font-display text-xl font-bold leading-tight tracking-tight text-[color:var(--hero-ink)] sm:text-2xl">
              {product.name}
            </h1>
            <p className="product-art-title mt-3 max-w-4xl" aria-label={artDirection.title}>
              {artDirection.title}
            </p>
            {product.catchline && (
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-[color:var(--hero-ink)]/90 sm:text-base">
                {product.catchline}
              </p>
            )}
          </div>
          <span
            className="hidden select-none font-black leading-none text-[color:var(--art-accent)]/15 sm:block sm:text-8xl lg:text-9xl"
            aria-hidden="true"
          >
            {artDirection.edition}
          </span>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        {showGallery && (
          <div className="lg:sticky lg:top-20 lg:self-start">
            <ProductGallery product={product} artDirection={artDirection} />
          </div>
        )}

        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="product-art-accent text-xs font-bold uppercase tracking-wide">{product.brand}</span>
            <TypeBadge productType={product.productType} />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {reviews && <StarRating value={reviews.notation || 0} count={reviews.count} size="lg" />}
            <LevelBadge level={product.level} />
          </div>

          <div className="flex items-center gap-3">
            <span className="text-2xl font-extrabold text-deca-deep dark:text-white">
              <PriceTag pricing={product.pricing} />
            </span>
            {!product.availableOnline && (
              <span className="badge bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-200">
                Vente en magasin
              </span>
            )}
          </div>

          {product.description && (
            <p className="whitespace-pre-line text-sm leading-relaxed text-deca-deep/80 dark:text-slate-300">
              {product.description}
            </p>
          )}

          {product.designedFor && (
            <p className="rounded-xl bg-deca-foam p-3 text-sm text-deca-deep/80 dark:bg-white/5 dark:text-slate-300">
              <strong className="font-semibold">Conçu pour</strong> {product.designedFor}
            </p>
          )}

          {showColor && (
            <ColorSelector colors={colors} value={color} onChange={setColor} />
          )}

          {showSize && (
            <div>
              <SizeSelector sizes={sizes} value={size} onChange={setSize} currency={product.pricing?.currency} />
              {missingSize && (
                <p className="mt-2 text-xs font-medium text-amber-600 dark:text-amber-400">
                  Choisissez une taille pour continuer.
                </p>
              )}
            </div>
          )}

          <div className="space-y-2">
            <QuantityStepper value={quantity} onChange={setQuantity} max={maxStock} />
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
              En stock — {maxStock} unité{maxStock > 1 ? 's' : ''} disponible{maxStock > 1 ? 's' : ''}
              {selectedSizeObj?.label ? ` (${selectedSizeObj.label})` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              ref={addButtonRef}
              type="button"
              onClick={handleAdd}
              disabled={missingSize || adding}
              className="cart-wave-button btn-primary flex-1"
              aria-label={`Ajouter ${product.name} au panier`}
            >
              <span className="inline-flex items-center gap-2">
                <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                {missingSize ? 'Choisissez une taille' : adding ? 'Ajout…' : 'Ajouter au panier'}
              </span>
            </button>
            <button
              type="button"
              onClick={toggleFavorite}
              disabled={favBusy}
              aria-pressed={favorite}
              aria-label={favorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              className={`btn-secondary ${favorite ? 'text-red-500' : ''}`}
            >
              <Heart className={`h-4 w-4 ${favorite ? 'fill-red-500' : ''}`} aria-hidden="true" />
              <span className="sr-only sm:not-sr-only">{favorite ? 'Dans les favoris' : 'Favori'}</span>
            </button>
          </div>

          {unitPrice != null && quantity > 1 && (
            <p className="text-sm text-deca-deep/70 dark:text-slate-300">
              Total : <strong className="font-bold text-deca-deep dark:text-white">{formatPrice(unitPrice * quantity, product.pricing?.currency)}</strong>
            </p>
          )}

          {Array.isArray(product.benefits) && product.benefits.length > 0 && (
            <ul className="grid gap-2 sm:grid-cols-2">
              {product.benefits.map((b, i) => (
                <li key={i} className="flex items-start gap-2 rounded-xl border border-deca-deep/10 p-3 dark:border-white/10">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-deca-blue" aria-hidden="true" />
                  <span className="text-sm">
                    {b.productBenefitLabel && <strong className="font-semibold text-deca-deep dark:text-slate-100">{b.productBenefitLabel} : </strong>}
                    <span className="text-deca-deep/80 dark:text-slate-300">{b.productBenefitValue}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}

          {product.level && (
            <p className="flex items-center gap-1.5 text-xs text-deca-deep/60 dark:text-slate-400">
              <Info className="h-3.5 w-3.5" aria-hidden="true" /> Niveau recommandé : {levelLabel(product.level)}
            </p>
          )}
        </div>
      </div>

      {/* Sections spécifiques injectées par la page de type */}
      <FocusSections enabled={focusMode} productId={product.id}>
        {children}
        {accessories.length > 0 && (
          <InfoSection title="Accessoires associés" icon={Link2} secondary>
            <AccessoryLinks accessories={accessories} />
          </InfoSection>
        )}
        {simpleMode ? (
          <details className="card overflow-hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-2 text-lg font-extrabold text-deca-deep dark:text-white">
                <span className="grid h-8 w-8 place-items-center rounded-lg bg-ocean-gradient text-white">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </span>
                Description & avis intelligents
              </span>
              <ChevronDown className="h-4 w-4 text-deca-deep/50 dark:text-slate-400" aria-hidden="true" />
            </summary>
            <div className="space-y-5 border-t border-deca-deep/10 p-5 dark:border-white/10">
              <SmartDescriptionPanel product={product} />
              <SmartReviewsPanel product={product} />
            </div>
          </details>
        ) : (
          <div className="space-y-5">
            <SmartDescriptionPanel product={product} />
            <SmartReviewsPanel product={product} />
          </div>
        )}
      </FocusSections>

      {!antiOverload && (
        <WaveDivider className="ocean-decoration h-12 w-full sm:h-16" />
      )}
      {boardFlight && (
        <span
          key={boardFlight.id}
          className={`cart-flight-board ${boardFlight.moving ? 'is-moving' : ''}`}
          style={{
            left: `${boardFlight.x}px`,
            top: `${boardFlight.y}px`,
            '--flight-x': `${boardFlight.dx}px`,
            '--flight-y': `${boardFlight.dy}px`,
            backgroundColor: artDirection.accent
          }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
