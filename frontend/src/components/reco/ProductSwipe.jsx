import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useMotionValue, useTransform } from 'framer-motion';
import { X, Heart, RefreshCw } from 'lucide-react';
import { currentPrice } from '../../lib/recommendation';
import { formatPrice, levelLabel } from '../../utils/format';
import ProductImage from '../ui/ProductImage';

const STORAGE_KEY = 'dss_reco_swipe';

/** Lit les décisions mémorisées (favoris/passés) — stockées côté client. */
export function readSwipeDecisions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { kept: [], passed: [] };
    const parsed = JSON.parse(raw);
    return { kept: parsed.kept || [], passed: parsed.passed || [] };
  } catch {
    return { kept: [], passed: [] };
  }
}

function writeSwipeDecisions(decisions) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(decisions));
  } catch {
    /* stockage indisponible : on continue sans persister */
  }
}

/**
 * ProductSwipe — Sélection par « garder / passer » (mobile).
 * -----------------------------------------------------------------------------
 * Chaque choix est mémorisé (localStorage) et remonté via `onDecision` pour
 * affiner les recommandations suivantes. Les boutons « Garder / Passer » offrent
 * une alternative accessible au glissement ; les touches ← / → fonctionnent aussi.
 */
export default function ProductSwipe({ results = [], onDecision, onDone }) {
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState({ kept: [], passed: [] });
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-200, 200], [-12, 12]);
  const opacityKept = useTransform(x, [40, 160], [0, 1]);
  const opacityPassed = useTransform(x, [-160, -40], [1, 0]);

  const current = results[index];
  const finished = index >= results.length;

  const decide = (decision) => {
    if (!current) return;
    const next = {
      kept: decision === 'keep' ? [...history.kept, current.productId] : history.kept,
      passed: decision === 'pass' ? [...history.passed, current.productId] : history.passed
    };
    setHistory(next);
    writeSwipeDecisions(next);
    if (typeof onDecision === 'function') onDecision(current, decision);
    const nextIndex = index + 1;
    setIndex(nextIndex);
    x.set(0);
    if (nextIndex >= results.length && typeof onDone === 'function') onDone(next, results);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); decide('keep'); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); decide('pass'); }
  };

  const reset = () => { setIndex(0); x.set(0); };

  if (!results.length) return null;

  if (finished) {
    return (
      <div className="card p-5 text-center" aria-live="polite">
        <h3 className="font-bold text-deca-deep dark:text-white">Sélection terminée</h3>
        <p className="mt-1 text-sm text-deca-deep/70 dark:text-slate-300">
          {history.kept.length} produit(s) gardé(s), {history.passed.length} passé(s). Vos choix affineront les prochaines recommandations.
        </p>
        <button type="button" onClick={reset} className="btn-secondary mx-auto mt-3">
          <RefreshCw className="h-4 w-4" aria-hidden="true" /> Recommencer
        </button>
      </div>
    );
  }

  return (
    <div className="card p-4" role="group" aria-label="Sélection rapide de produits" tabIndex={0} onKeyDown={handleKeyDown}>
      <p className="mb-2 text-center text-xs text-deca-deep/60 dark:text-slate-400">
        Produit {index + 1} sur {results.length} — glissez ou utilisez les boutons
      </p>

      <motion.div
        key={current.productId}
        drag="x"
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.6}
        onDragEnd={(_, info) => {
          if (info.offset.x > 120) decide('keep');
          else if (info.offset.x < -120) decide('pass');
          else x.set(0);
        }}
        style={{ x, rotate }}
        className="relative mx-auto max-w-xs overflow-hidden rounded-2xl border border-deca-deep/10 bg-white shadow-card dark:border-white/10 dark:bg-slate-900"
      >
        <motion.span style={{ opacity: opacityKept }} className="absolute right-3 top-3 z-10 rounded-lg bg-emerald-500 px-3 py-1 text-sm font-bold text-white">Garder</motion.span>
        <motion.span style={{ opacity: opacityPassed }} className="absolute left-3 top-3 z-10 rounded-lg bg-red-500 px-3 py-1 text-sm font-bold text-white">Passer</motion.span>

        <div className="aspect-[4/3] bg-deca-foam dark:bg-white/5">
          <ProductImage product={current.product} className="h-full w-full" alt="" />
        </div>
        <div className="p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-deca-blue">{current.product.brand}</p>
          <h3 className="mt-0.5 font-bold text-deca-deep dark:text-white">{current.product.name}</h3>
          <div className="mt-1 flex items-center justify-between text-sm">
            <span className="font-bold text-deca-deep dark:text-white">{formatPrice(currentPrice(current.product))}</span>
            {current.product.level && <span className="text-xs text-deca-deep/60 dark:text-slate-400">{levelLabel(current.product.level)}</span>}
          </div>
          <p className="mt-2 rounded-lg bg-deca-blue/5 px-2 py-1 text-xs text-deca-deep/75 dark:bg-white/5 dark:text-slate-300">
            Score {current.score}/100 — {current.reason}
          </p>
          <Link to={`/produit/${current.product.id}`} className="mt-2 inline-block text-xs font-semibold text-deca-blue hover:underline">
            Voir la fiche produit
          </Link>
        </div>
      </motion.div>

      <div className="mt-4 flex items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => decide('pass')}
          className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-red-500/40 text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
          aria-label="Passer ce produit"
        >
          <X className="h-6 w-6" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => decide('keep')}
          className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-emerald-500/40 text-emerald-600 transition-colors hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
          aria-label="Garder ce produit"
        >
          <Heart className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
