import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';

function isEditable(target) {
  return target?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target?.tagName || '');
}

/** Aide clavier globale, ouvrable avec la touche ?. */
export default function AccessibilityHelp() {
  const [open, setOpen] = useState(false);
  const dialogRef = useRef(null);
  const closeRef = useRef(null);
  const returnFocusRef = useRef(null);

  const close = useCallback(() => {
    setOpen(false);
    requestAnimationFrame(() => returnFocusRef.current?.focus?.());
  }, []);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (!open && event.key === '?' && !event.altKey && !event.ctrlKey && !event.metaKey && !isEditable(event.target)) {
        event.preventDefault();
        returnFocusRef.current = document.activeElement;
        setOpen(true);
        return;
      }
      if (!open) return;
      if (event.key === 'Escape') {
        event.preventDefault();
        close();
        return;
      }
      if (event.key !== 'Tab') return;
      const items = [...(dialogRef.current?.querySelectorAll('button:not(:disabled), a[href]') || [])];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, close]);

  useEffect(() => {
    if (open) closeRef.current?.focus();
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[200] grid place-items-center bg-slate-950/60 p-4"
      onMouseDown={(event) => { if (event.target === event.currentTarget) close(); }}
    >
      <section
        ref={dialogRef}
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-deca-navy"
        role="dialog"
        aria-modal="true"
        aria-labelledby="raccourcis-title"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-deca-blue">Accessibilité</p>
            <h2 id="raccourcis-title" className="mt-1 text-xl font-extrabold text-deca-deep dark:text-white">Raccourcis clavier</h2>
          </div>
          <button ref={closeRef} type="button" className="btn-ghost p-2" onClick={close} aria-label="Fermer l’aide clavier">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex items-start justify-between gap-4 rounded-xl bg-deca-foam p-3 dark:bg-white/5">
            <dt className="font-semibold text-deca-deep dark:text-white">Ouvrir cette aide</dt>
            <dd><kbd className="rounded border px-2 py-1 font-mono">?</kbd></dd>
          </div>
          <div className="flex items-start justify-between gap-4 rounded-xl bg-deca-foam p-3 dark:bg-white/5">
            <dt className="font-semibold text-deca-deep dark:text-white">Changer de section en mode focus</dt>
            <dd><kbd className="rounded border px-2 py-1 font-mono">←</kbd> <kbd className="rounded border px-2 py-1 font-mono">→</kbd></dd>
          </div>
          <div className="flex items-start justify-between gap-4 rounded-xl bg-deca-foam p-3 dark:bg-white/5">
            <dt className="font-semibold text-deca-deep dark:text-white">Fermer une fenêtre</dt>
            <dd><kbd className="rounded border px-2 py-1 font-mono">Échap</kbd></dd>
          </div>
        </dl>
        <p className="mt-4 text-xs text-deca-deep/65 dark:text-slate-300">Les flèches restent disponibles dans les champs de saisie et menus de sélection.</p>
      </section>
    </div>
  );
}
