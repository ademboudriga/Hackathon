/**
 * CartContext — Panier.
 * - Utilisateur connecté  : panier persistant côté serveur (SQLite).
 * - Visiteur anonyme      : panier local (LocalStorage), fusionné à la connexion.
 */
import { createContext, useContext, useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { cartApi } from '../api/endpoints';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

const LS_KEY = 'dss_guest_cart';

function readGuestCart() {
  try { return JSON.parse(localStorage.getItem(LS_KEY)) || []; } catch { return []; }
}
function writeGuestCart(items) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(items)); } catch { /* ignore */ }
}

export function CartProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const { notify } = useToast();
  const notifyRef = useRef(notify);
  useEffect(() => { notifyRef.current = notify; }, [notify]);

  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  // refresh ne dépend que de isAuthenticated : notify est lu via une ref
  // pour éviter que l'ajout/suppression de toasts ne recrée refresh et
  // ne relance en boucle l'effet de synchro ci-dessous.
  const refresh = useCallback(async () => {
    if (!isAuthenticated) {
      const guest = readGuestCart();
      setItems(guest);
      setTotal(guest.reduce((s, i) => s + (i.unitPrice || 0) * i.quantity, 0));
      return;
    }
    setLoading(true);
    try {
      const data = await cartApi.get();
      setItems(data.items);
      setTotal(data.total);
    } catch (e) {
      notifyRef.current(e.friendlyMessage || 'Impossible de charger le panier', 'error');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  // À la connexion : fusionne le panier invité vers le serveur.
  // Dépend uniquement de isAuthenticated et user.id pour ne pas boucler.
  useEffect(() => {
    let cancelled = false;
    async function sync() {
      if (isAuthenticated) {
        const guest = readGuestCart();
        if (guest.length) {
          for (const g of guest) {
            try {
              await cartApi.add({ productId: g.productId, quantity: g.quantity, size: g.selectedSize?.label ?? g.selectedSize ?? null, color: g.selectedColor?.label ?? g.selectedColor ?? null });
            } catch { /* produit indisponible : on ignore */ }
          }
          writeGuestCart([]);
        }
      }
      if (!cancelled) refresh();
    }
    sync();
    return () => { cancelled = true; };
  }, [isAuthenticated, refresh, user?.id]);

  const addToCart = useCallback(async (product, { quantity = 1, size = null, color = null } = {}) => {
    if (isAuthenticated) {
      try {
        const data = await cartApi.add({ productId: product.id, quantity, size: size?.label ?? size ?? null, color: color?.label ?? color ?? null });
        setItems(data.items); setTotal(data.total);
        notify(`${product.name} ajouté au panier`, 'success');
      } catch (e) {
        notify(e.friendlyMessage || 'Ajout impossible', 'error');
      }
    } else {
      const guest = readGuestCart();
      const key = `${product.id}|${size || ''}|${color || ''}`;
      const existing = guest.find((i) => i.key === key);
      if (existing) existing.quantity += quantity;
      else guest.push({
        id: key, key, productId: product.id, quantity,
        selectedSize: size, selectedColor: color,
        unitPrice: product.pricing?.price ?? 0,
        name: product.name, brand: product.brand,
        image: product.images?.[0] || null
      });
      writeGuestCart(guest);
      setItems(guest);
      setTotal(guest.reduce((s, i) => s + i.unitPrice * i.quantity, 0));
      notify(`${product.name} ajouté au panier`, 'success');
    }
  }, [isAuthenticated, notify]);

  const updateQuantity = useCallback(async (id, quantity) => {
    if (isAuthenticated) {
      try {
        const data = await cartApi.update(id, quantity);
        setItems(data.items); setTotal(data.total);
      } catch (e) { notify(e.friendlyMessage || 'Modification impossible', 'error'); }
    } else {
      const guest = readGuestCart().map((i) => (i.id === id ? { ...i, quantity } : i));
      writeGuestCart(guest); setItems(guest);
      setTotal(guest.reduce((s, i) => s + i.unitPrice * i.quantity, 0));
    }
  }, [isAuthenticated, notify]);

  const removeItem = useCallback(async (id) => {
    if (isAuthenticated) {
      try {
        const data = await cartApi.remove(id);
        setItems(data.items); setTotal(data.total);
        notify('Article retiré du panier', 'info');
      } catch (e) { notify(e.friendlyMessage || 'Suppression impossible', 'error'); }
    } else {
      const guest = readGuestCart().filter((i) => i.id !== id);
      writeGuestCart(guest); setItems(guest);
      setTotal(guest.reduce((s, i) => s + i.unitPrice * i.quantity, 0));
      notify('Article retiré du panier', 'info');
    }
  }, [isAuthenticated, notify]);

  const clearCart = useCallback(async () => {
    if (isAuthenticated) {
      try {
        const data = await cartApi.clear();
        setItems(data.items); setTotal(data.total);
      } catch (e) { notify(e.friendlyMessage || 'Impossible de vider le panier', 'error'); }
    } else {
      writeGuestCart([]); setItems([]); setTotal(0);
    }
    notify('Panier vidé', 'info');
  }, [isAuthenticated, notify]);

  const count = useMemo(() => items.reduce((n, i) => n + i.quantity, 0), [items]);

  const value = useMemo(() => ({
    items, total, count, loading,
    addToCart, updateQuantity, removeItem, clearCart, refresh
  }), [items, total, count, loading, addToCart, updateQuantity, removeItem, clearCart, refresh]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart doit être utilisé dans CartProvider');
  return ctx;
}
