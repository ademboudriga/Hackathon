import { Check } from 'lucide-react';

/**
 * ColorSelector — pastilles de couleur sélectionnables.
 * Chaque pastille expose aria-pressed et un aria-label explicite.
 * value : objet couleur sélectionné ({ id, label, hexa }) ou null.
 */
export default function ColorSelector({ colors = [], value, onChange }) {
  const list = Array.isArray(colors) ? colors.filter((c) => c && (c.label || c.hexa)) : [];
  if (!list.length) return null;

  const selectedId = value && typeof value === 'object' ? value.id : value;

  return (
    <div>
      <p className="label mb-1.5">
        Couleur
        {value && (
          <span className="ml-1 font-normal text-deca-deep/60 dark:text-slate-400">
            — {typeof value === 'object' ? value.label : ''}
          </span>
        )}
      </p>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Choix de la couleur">
        {list.map((c) => {
          const selected = String(c.id) === String(selectedId);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => onChange(c)}
              aria-pressed={selected}
              aria-label={`Couleur ${c.label || c.id}${selected ? ' (sélectionnée)' : ''}`}
              title={c.label}
              className={`grid h-9 w-9 place-items-center rounded-full border-2 transition-transform hover:scale-105 ${
                selected
                  ? 'border-deca-blue ring-2 ring-deca-blue/30'
                  : 'border-deca-deep/20 dark:border-white/25'
              }`}
              style={{ backgroundColor: c.hexa || '#CBD5E1' }}
            >
              {selected && (
                <Check
                  className="h-4 w-4"
                  aria-hidden="true"
                  style={{ color: c.hexa ? '#ffffff' : '#003B5C' }}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
