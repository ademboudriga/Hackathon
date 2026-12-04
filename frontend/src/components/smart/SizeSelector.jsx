import { useMemo } from 'react';
import { formatPrice } from '../../utils/format';

/**
 * SizeSelector — sélection de taille sous forme de radio-group accessible.
 * Les tailles indisponibles (available === false) sont désactivées.
 * value : libellé de la taille sélectionnée (string) ou null.
 */
export default function SizeSelector({ sizes = [], value, onChange, currency = 'EUR', name = 'size' }) {
  const list = Array.isArray(sizes) ? sizes.filter((s) => s && s.label) : [];

  // Affiche le prix par taille uniquement si celui-ci varie.
  const prices = useMemo(() => {
    const set = new Set(list.map((s) => s.price).filter((p) => typeof p === 'number'));
    return set;
  }, [list]);
  const showPrice = prices.size > 1;

  if (!list.length) return null;

  const anyAvailable = list.some((s) => s.available !== false);

  return (
    <fieldset>
      <legend className="label mb-1.5">Taille</legend>
      <div className="flex flex-wrap gap-2">
        {list.map((s) => {
          const disabled = s.available === false;
          const id = `${name}-${s.skuId || s.label}`.replace(/\s+/g, '-').toLowerCase();
          const selected = value === s.label;
          return (
            <label
              key={id}
              htmlFor={id}
              className={`relative flex min-w-[3.25rem] cursor-pointer flex-col items-center rounded-xl border px-3 py-2 text-sm font-semibold transition-colors ${
                disabled
                  ? 'cursor-not-allowed border-deca-deep/10 text-deca-deep/30 line-through dark:border-white/10 dark:text-slate-600'
                  : selected
                    ? 'border-deca-blue bg-deca-blue text-white'
                    : 'border-deca-deep/15 text-deca-deep hover:border-deca-blue dark:border-white/15 dark:text-slate-100'
              }`}
            >
              <input
                id={id}
                type="radio"
                name={name}
                value={s.label}
                checked={selected}
                disabled={disabled}
                onChange={() => onChange(s.label)}
                className="sr-only"
              />
              <span>{s.label}</span>
              {showPrice && typeof s.price === 'number' && (
                <span className={`text-[10px] font-medium ${disabled ? '' : selected ? 'text-white/85' : 'text-deca-deep/60 dark:text-slate-400'}`}>
                  {formatPrice(s.price, currency)}
                </span>
              )}
              {!disabled && typeof s.stock === 'number' && (
                <span className={`text-[10px] font-medium ${selected ? 'text-white/85' : 'text-emerald-600 dark:text-emerald-400'}`}>
                  Qté : {s.stock}
                </span>
              )}
              {disabled && <span className="sr-only"> — indisponible</span>}
            </label>
          );
        })}
      </div>
      {!anyAvailable && (
        <p className="mt-2 text-xs font-medium text-amber-600 dark:text-amber-400">
          Aucune taille en stock actuellement.
        </p>
      )}
    </fieldset>
  );
}
