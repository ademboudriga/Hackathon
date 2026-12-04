import { Minus, Plus } from 'lucide-react';

/**
 * QuantityStepper — sélecteur de quantité borné (1..99) avec boutons -/+.
 */
export default function QuantityStepper({ value = 1, onChange, min = 1, max = 99, disabled = false }) {
  const clamp = (n) => Math.min(max, Math.max(min, n));
  const current = clamp(Number(value) || min);

  const set = (n) => {
    if (disabled) return;
    onChange(clamp(n));
  };

  return (
    <div>
      <p className="label mb-1.5">Quantité</p>
      <div className="inline-flex items-center rounded-xl border border-deca-deep/15 dark:border-white/15">
        <button
          type="button"
          onClick={() => set(current - 1)}
          disabled={disabled || current <= min}
          aria-label="Diminuer la quantité"
          className="grid h-10 w-10 place-items-center rounded-l-xl text-deca-deep transition-colors hover:bg-deca-blue/10 disabled:opacity-40 dark:text-slate-100"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <input
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={current}
          disabled={disabled}
          onChange={(e) => set(e.target.value === '' ? min : parseInt(e.target.value, 10))}
          aria-label="Quantité"
          className="h-10 w-14 border-x border-deca-deep/15 bg-transparent text-center text-sm font-semibold text-deca-deep focus:outline-none dark:border-white/15 dark:text-slate-100"
        />
        <button
          type="button"
          onClick={() => set(current + 1)}
          disabled={disabled || current >= max}
          aria-label="Augmenter la quantité"
          className="grid h-10 w-10 place-items-center rounded-r-xl text-deca-deep transition-colors hover:bg-deca-blue/10 disabled:opacity-40 dark:text-slate-100"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
