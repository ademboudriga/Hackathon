import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * useWakeLock — maintient l'écran allumé pendant une session (OPT-IN).
 * Utilise la Screen Wake Lock API si le navigateur la propose. Le verrou est
 * relâché automatiquement au démontage et ré-acquis si l'onglet redevient
 * visible. Aucune erreur n'est propagée si l'API est indisponible : le flag
 * `supported` permet d'afficher un message adapté.
 */
export default function useWakeLock() {
  const supported = typeof navigator !== 'undefined' && 'wakeLock' in navigator;
  const [active, setActive] = useState(false);
  const sentinelRef = useRef(null);

  const request = useCallback(async () => {
    if (!supported) return false;
    try {
      sentinelRef.current = await navigator.wakeLock.request('screen');
      sentinelRef.current.addEventListener('release', () => {
        sentinelRef.current = null;
        setActive(false);
      });
      setActive(true);
      return true;
    } catch {
      sentinelRef.current = null;
      setActive(false);
      return false;
    }
  }, [supported]);

  const release = useCallback(() => {
    const sentinel = sentinelRef.current;
    sentinelRef.current = null;
    if (sentinel) {
      try { sentinel.release(); } catch { /* déjà relâché */ }
    }
    setActive(false);
  }, []);

  // Ré-acquiert le verrou si l'utilisateur revient sur l'onglet.
  useEffect(() => {
    if (!active) return undefined;
    const onVisibility = () => {
      if (document.visibilityState === 'visible' && !sentinelRef.current) request();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, [active, request]);

  useEffect(() => () => {
    const sentinel = sentinelRef.current;
    sentinelRef.current = null;
    if (sentinel) {
      try { sentinel.release(); } catch { /* ignore */ }
    }
  }, []);

  return { supported, active, request, release };
}
