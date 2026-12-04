import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Minus, Plus, Trash2, ShoppingCart, Truck, ShieldCheck, ArrowRight, ArrowLeft,
  ChevronRight, CheckCircle2, LogIn, Package, CreditCard
} from 'lucide-react';
import { ordersApi } from '../api/endpoints';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import EmptyState from '../components/ui/EmptyState';
import Spinner from '../components/ui/Spinner';
import { formatPrice } from '../utils/format';
import { fallbackImage } from '../utils/images';

const FREE_SHIPPING_THRESHOLD = 50;
const SHIPPING_FEE = 4.99;

/** Cart — page Panier : articles, quantités, récapitulatif et commande. */
export default function Cart() {
  const { items, count, loading, updateQuantity, removeItem, clearCart, refresh } = useCart();
  const { isAuthenticated } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();

  const [placing, setPlacing] = useState(false);
  const [placedOrder, setPlacedOrder] = useState(null);
  const [confirmingClear, setConfirmingClear] = useState(false);

  // Sous-total : utilise le champ serveur `subtotal` si présent, sinon calcule.
  const subtotal = useMemo(
    () => items.reduce((s, i) => s + (i.subtotal != null ? i.subtotal : (i.unitPrice || 0) * i.quantity), 0),
    [items]
  );
  const freeShipping = subtotal >= FREE_SHIPPING_THRESHOLD;
  const shipping = items.length === 0 ? 0 : (freeShipping ? 0 : SHIPPING_FEE);
  const grandTotal = subtotal + shipping;
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  const handleQuantity = (item, delta) => {
    const next = Math.max(1, Math.min(99, item.quantity + delta));
    if (next === item.quantity) return;
    updateQuantity(item.id, next);
  };

  const handleClear = () => {
    if (confirmingClear) {
      clearCart();
      setConfirmingClear(false);
    } else {
      setConfirmingClear(true);
    }
  };

  const handleBack = () => {
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate('/boutique');
    }
  };

  const navHeader = (
    <div className="mb-6">
      <nav aria-label="Fil d'Ariane" className="mb-3">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm text-deca-deep/70 dark:text-slate-400">
          <li>
            <Link to="/" className="hover:text-deca-blue">Accueil</Link>
          </li>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <li>
            <Link to="/boutique" className="hover:text-deca-blue">Boutique</Link>
          </li>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          <li aria-current="page" className="font-semibold text-deca-deep dark:text-slate-100">
            Mon panier
          </li>
        </ol>
      </nav>
      <button
        type="button"
        onClick={handleBack}
        className="btn-ghost -ml-1"
        aria-label="Revenir à la page précédente"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Retour
      </button>
    </div>
  );

  const handleCheckout = async () => {
    if (!isAuthenticated) {
      navigate('/connexion', { state: { from: '/panier' } });
      return;
    }
    setPlacing(true);
    try {
      const data = await ordersApi.create();
      setPlacedOrder(data.order);
      notify('Commande confirmée !', 'success');
      await refresh();
    } catch (e) {
      notify(e.friendlyMessage || 'Impossible de valider la commande', 'error');
    } finally {
      setPlacing(false);
    }
  };

  // --- Écran de succès après validation de la commande ---
  if (placedOrder) {
    return (
      <div className="container-app max-w-2xl py-16">
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
          className="card p-8 text-center"
        >
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300">
            <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl font-extrabold text-deca-deep dark:text-white">Commande confirmée</h1>
          <p className="mt-2 text-sm text-deca-deep/70 dark:text-slate-300">
            Merci ! Votre commande a bien été enregistrée et votre panier a été vidé.
          </p>

          <dl className="mx-auto mt-6 max-w-xs space-y-2 text-left">
            <div className="flex justify-between gap-4 rounded-xl bg-deca-foam px-4 py-2 dark:bg-white/5">
              <dt className="text-sm text-deca-deep/70 dark:text-slate-300">Numéro de commande</dt>
              <dd className="text-sm font-bold text-deca-deep dark:text-white">#{placedOrder.id}</dd>
            </div>
            <div className="flex justify-between gap-4 rounded-xl bg-deca-foam px-4 py-2 dark:bg-white/5">
              <dt className="text-sm text-deca-deep/70 dark:text-slate-300">Montant total</dt>
              <dd className="text-sm font-bold text-deca-deep dark:text-white">{formatPrice(placedOrder.total)}</dd>
            </div>
          </dl>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/dashboard" className="btn-primary">
              <Package className="h-4 w-4" aria-hidden="true" /> Voir mes commandes
            </Link>
            <Link to="/boutique" className="btn-secondary">Continuer mes achats</Link>
          </div>
        </motion.div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container-app py-8 sm:py-12">
        {navHeader}
        <Spinner label="Chargement du panier…" />
      </div>
    );
  }

  // --- Panier vide ---
  if (items.length === 0) {
    return (
      <div className="container-app py-8 sm:py-12">
        {navHeader}
        <h1 className="section-title mb-8">Mon panier</h1>
        <EmptyState
          title="Votre panier est vide"
          message="Ajoutez des produits depuis la boutique pour les retrouver ici."
          icon={ShoppingCart}
          action={(
            <div className="mt-2 flex flex-wrap justify-center gap-3">
              <Link to="/boutique" className="btn-primary">
                Découvrir la boutique <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link to="/" className="btn-secondary">
                Retour à l'accueil
              </Link>
            </div>
          )}
        />
      </div>
    );
  }

  return (
    <div className="container-app py-8">
      {navHeader}
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="section-title">Mon panier</h1>
          <p className="mt-1 text-sm text-deca-deep/70 dark:text-slate-300">
            {`${count} article${count > 1 ? 's' : ''} dans votre panier`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {confirmingClear && (
            <span className="text-xs text-deca-deep/70 dark:text-slate-300">Confirmer ?</span>
          )}
          <button
            type="button"
            onClick={handleClear}
            className={`btn-ghost hover:bg-red-50 dark:hover:bg-red-950/40 ${confirmingClear ? 'text-white bg-red-600 hover:bg-red-700' : 'text-red-600'}`}
            aria-pressed={confirmingClear}
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            {confirmingClear ? 'Confirmer' : 'Vider le panier'}
          </button>
          {confirmingClear && (
            <button
              type="button"
              onClick={() => setConfirmingClear(false)}
              className="btn-ghost text-deca-deep/70 dark:text-slate-300"
            >
              Annuler
            </button>
          )}
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Liste des articles */}
        <section aria-label="Articles du panier" className="space-y-4">
          {items.map((item) => {
            const lineSubtotal = item.subtotal != null ? item.subtotal : (item.unitPrice || 0) * item.quantity;
            return (
              <motion.article key={item.id} layout className="card flex flex-col gap-4 p-4 sm:flex-row">
                <Link
                  to={`/produit/${item.productId}`}
                  className="block h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-deca-foam dark:bg-white/5"
                  aria-label={`Voir ${item.name}`}
                >
                  <img
                    src={item.image || fallbackImage(item.name)}
                    alt={item.name}
                    loading="lazy"
                    onError={(e) => { e.currentTarget.src = fallbackImage(item.name); }}
                    className="h-full w-full object-cover"
                  />
                </Link>

                <div className="flex flex-1 flex-col gap-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      {item.brand && (
                        <p className="text-xs font-bold uppercase tracking-wide text-deca-blue">{item.brand}</p>
                      )}
                      <h2 className="text-sm font-bold text-deca-deep dark:text-white">
                        <Link to={`/produit/${item.productId}`} className="hover:underline">{item.name}</Link>
                      </h2>
                      {item.available === false && (
                        <span className="badge mt-1 bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200">
                          Indisponible
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-deca-deep dark:text-white">{formatPrice(lineSubtotal)}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-deca-deep/70 dark:text-slate-300">
                    {item.selectedSize && (
                      <span className="badge bg-deca-sand text-deca-deep dark:bg-white/10 dark:text-slate-200">
                        Taille : {item.selectedSize}
                      </span>
                    )}
                    {item.selectedColor && (
                      <span className="badge bg-deca-sand text-deca-deep dark:bg-white/10 dark:text-slate-200">
                        Couleur : {item.selectedColor}
                      </span>
                    )}
                    <span>Prix unitaire : {formatPrice(item.unitPrice)}</span>
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center rounded-xl border border-deca-deep/15 dark:border-white/15">
                      <button
                        type="button"
                        onClick={() => handleQuantity(item, -1)}
                        disabled={item.quantity <= 1}
                        className="grid h-9 w-9 place-items-center rounded-l-xl hover:bg-deca-blue/10 disabled:cursor-not-allowed disabled:opacity-40"
                        aria-label={`Diminuer la quantité de ${item.name}`}
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <span
                        className="w-10 text-center text-sm font-bold text-deca-deep dark:text-white"
                        aria-live="polite"
                        aria-label={`Quantité : ${item.quantity}`}
                      >
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQuantity(item, 1)}
                        className="grid h-9 w-9 place-items-center rounded-r-xl hover:bg-deca-blue/10"
                        aria-label={`Augmenter la quantité de ${item.name}`}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.id)}
                      className="btn-ghost text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                      aria-label={`Retirer ${item.name} du panier`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" /> Retirer
                    </button>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </section>

        {/* Récapitulatif */}
        <aside aria-label="Récapitulatif du panier">
          <div className="card sticky top-24 p-6">
            {!isAuthenticated && (
              <div className="mb-5 flex gap-3 rounded-xl border border-deca-blue/30 bg-deca-foam p-4 text-sm text-deca-deep dark:bg-deca-blue/10 dark:text-slate-200">
                <LogIn className="mt-0.5 h-5 w-5 shrink-0 text-deca-blue" aria-hidden="true" />
                <p>Connectez-vous pour valider votre commande. Votre panier sera automatiquement conservé.</p>
              </div>
            )}

            <h2 className="text-lg font-bold text-deca-deep dark:text-white">Récapitulatif</h2>

            <dl className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-deca-deep/70 dark:text-slate-300">Sous-total</dt>
                <dd className="font-semibold text-deca-deep dark:text-white">{formatPrice(subtotal)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-deca-deep/70 dark:text-slate-300">Livraison</dt>
                <dd className={`font-semibold ${freeShipping ? 'text-emerald-600 dark:text-emerald-400' : 'text-deca-deep dark:text-white'}`}>
                  {freeShipping ? 'Livraison offerte' : formatPrice(shipping)}
                </dd>
              </div>
              <div className="flex items-center justify-between border-t border-deca-deep/10 pt-3 dark:border-white/10">
                <dt className="text-base font-bold text-deca-deep dark:text-white">Total</dt>
                <dd className="text-lg font-extrabold text-deca-deep dark:text-white">{formatPrice(grandTotal)}</dd>
              </div>
            </dl>

            {freeShipping ? (
              <div className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                <Truck className="h-4 w-4" aria-hidden="true" /> Livraison offerte
              </div>
            ) : (
              <div className="mt-4">
                <p className="mb-1.5 text-xs text-deca-deep/70 dark:text-slate-300">
                  Plus que <strong>{formatPrice(remainingForFree)}</strong> pour la livraison offerte
                </p>
                <div
                  className="h-2 overflow-hidden rounded-full bg-deca-deep/10 dark:bg-white/10"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={FREE_SHIPPING_THRESHOLD}
                  aria-valuenow={Math.min(subtotal, FREE_SHIPPING_THRESHOLD)}
                  aria-label="Progression vers la livraison offerte"
                >
                  <div
                    className="h-full rounded-full bg-ocean-gradient transition-all"
                    style={{ width: `${Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100)}%` }}
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleCheckout}
              disabled={placing}
              className="btn-primary mt-6 w-full"
            >
              {isAuthenticated ? (
                placing ? (
                  <>
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
                    Validation…
                  </>
                ) : (
                  <>
                    <CreditCard className="h-4 w-4" aria-hidden="true" /> Valider la commande
                  </>
                )
              ) : (
                <>
                  <LogIn className="h-4 w-4" aria-hidden="true" /> Se connecter pour commander
                </>
              )}
            </button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-deca-deep/60 dark:text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Paiement sécurisé · Retour 30 jours
            </p>

            <Link to="/boutique" className="btn-ghost mt-3 w-full">Continuer mes achats</Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
