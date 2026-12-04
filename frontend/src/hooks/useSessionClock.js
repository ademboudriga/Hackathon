import { useEffect, useRef, useState } from 'react';

/** Convertit une date SQLite/ISO en timestamp (ms) ou null. */
function parseTs(value) {
  if (!value) return null;
  const iso = String(value).includes('T') ? String(value) : `${String(value).replace(' ', 'T')}Z`;
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? null : t;
}

/**
 * useSessionClock — chronomètre logique d'une session de surf.
 * Le temps écoulé cumule la durée « figée » lors des pauses et le temps courant
 * écoulé depuis la reprise. Seul le statut `active` fait progresser la montre.
 * @param {object|null} session
 * @returns {number} secondes écoulées
 */
export default function useSessionClock(session) {
  const baseRef = useRef(0); // secondes figées lors des pauses
  const anchorRef = useRef(null); // timestamp (ms) de reprise si active
  const idRef = useRef(null);
  const [elapsed, setElapsed] = useState(0);

  const status = session?.status || null;
  const hasSession = Boolean(session && (status === 'active' || status === 'paused'));

  useEffect(() => {
    if (!hasSession) {
      baseRef.current = 0;
      anchorRef.current = null;
      idRef.current = null;
      setElapsed(0);
      return;
    }

    const isNew = idRef.current !== session.id;
    if (isNew) {
      idRef.current = session.id;
      const started = parseTs(session.start_time);
      if (session.status === 'active') {
        baseRef.current = 0;
        anchorRef.current = started ?? Date.now();
      } else {
        baseRef.current = started
          ? Math.max(0, Math.floor((Date.now() - started) / 1000))
          : Math.max(0, Number(session.duration) || 0);
        anchorRef.current = null;
      }
      return;
    }

    if (session.status === 'active' && anchorRef.current == null) {
      anchorRef.current = Date.now();
    } else if (session.status === 'paused' && anchorRef.current != null) {
      baseRef.current += Math.max(0, Math.floor((Date.now() - anchorRef.current) / 1000));
      anchorRef.current = null;
    }
  }, [hasSession, session?.id, session?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!hasSession) return undefined;

    const compute = () => {
      let total = baseRef.current;
      if (anchorRef.current != null) {
        total += Math.max(0, Math.floor((Date.now() - anchorRef.current) / 1000));
      }
      return total;
    };

    setElapsed(compute());
    if (session.status !== 'active') return undefined;

    const timer = setInterval(() => setElapsed(compute()), 1000);
    return () => clearInterval(timer);
  }, [hasSession, session?.id, session?.status]); // eslint-disable-line react-hooks/exhaustive-deps

  return elapsed;
}
