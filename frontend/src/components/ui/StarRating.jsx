import { Star } from 'lucide-react';

/** StarRating — note sur 5 (valeurs issues des données, peut être une note démo). */
export default function StarRating({ value = 0, count, size = 'sm', showValue = true }) {
  const v = Number(value) || 0;
  const px = size === 'lg' ? 'h-5 w-5' : 'h-3.5 w-3.5';
  return (
    <div className="flex items-center gap-1.5" aria-label={`Note ${v.toFixed(1)} sur 5${count ? `, ${count} avis` : ''}`}>
      <div className="flex" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={`${px} ${i <= Math.round(v) ? 'fill-amber-400 text-amber-400' : 'text-slate-300 dark:text-slate-600'}`}
          />
        ))}
      </div>
      {showValue && <span className="text-xs font-semibold text-deca-deep/80 dark:text-slate-300">{v.toFixed(1)}</span>}
      {count != null && <span className="text-xs text-deca-deep/50 dark:text-slate-400">({count})</span>}
    </div>
  );
}
