import { CalendarDays, Recycle, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';

const DEMO_SLOTS = [
  { day: 'Lundi', time: '10:00' },
  { day: 'Mercredi', time: '14:30' },
  { day: 'Samedi', time: '11:00' }
];

/** Durabilité et réparabilité, sans score calculé à partir de données qualitatives. */
export default function SecondLifeCard({ product }) {
  const specs = product?.technicalSpecs || {};
  const durability = product?.surfing?.durability || specs.durability || specs.lifespan || null;
  const spareParts = (product?.relatedAccessories || []).filter((item) =>
    item?.name && /rechange|pi[eè]ce|spare|r[eé]paration/i.test(item.relation || '')
  );
  const care = (product?.careInstructions || []).map((item) => item?.name).filter(Boolean);
  const demoWorkshop = product?.displayConfig?.workshopAvailability !== false;

  if (!durability && !spareParts.length && !care.length && !demoWorkshop) return null;

  return (
    <section className="card space-y-5 p-5" aria-labelledby={`second-life-${product.id}`}>
      <header className="flex items-center gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
          <Recycle className="h-5 w-5" aria-hidden="true" />
        </span>
        <div>
          <h2 id={`second-life-${product.id}`} className="text-lg font-extrabold text-deca-deep dark:text-white">
            Seconde Vie & réparabilité
          </h2>
          <p className="text-sm text-deca-deep/65 dark:text-slate-300">Repères issus de la fiche produit.</p>
        </div>
      </header>

      {durability && (
        <div className="rounded-xl bg-deca-foam p-4 dark:bg-white/5">
          <p className="text-xs font-bold uppercase tracking-wide text-deca-deep/55 dark:text-slate-400">Durabilité indiquée</p>
          <p className="mt-1 text-sm text-deca-deep dark:text-slate-100">{durability}</p>
        </div>
      )}

      {spareParts.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-bold text-deca-deep dark:text-white">
            <Wrench className="h-4 w-4 text-deca-blue" aria-hidden="true" /> Pièces de rechange référencées
          </h3>
          <ul className="space-y-2">
            {spareParts.map((part) => (
              <li key={part.supermodelId || part.name} className="rounded-xl border border-deca-deep/10 px-3 py-2 text-sm dark:border-white/10">
                {part.supermodelId ? (
                  <Link className="font-semibold text-deca-blue underline-offset-2 hover:underline" to={`/produit/${part.supermodelId}`}>
                    {part.name}
                  </Link>
                ) : part.name}
                {part.relation && <span className="ml-2 text-deca-deep/60 dark:text-slate-400">({part.relation})</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {care.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-bold text-deca-deep dark:text-white">Gestes d’entretien du catalogue</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm text-deca-deep/75 dark:text-slate-300">
            {care.slice(0, 4).map((item) => <li key={item}>{item}</li>)}
          </ul>
        </div>
      )}

      {(durability || spareParts.length > 0) && (
        <ol className="grid grid-cols-2 gap-2 text-center text-xs sm:grid-cols-4" aria-label="Parcours de vie possible, repère général">
          {['Neuf', 'Réparé', 'Seconde vie', 'Recyclé'].map((stage, index) => (
            <li key={stage} className="rounded-xl border border-deca-deep/10 p-2 dark:border-white/10">
              <span className="block font-bold text-deca-deep dark:text-slate-100">{stage}</span>
              <span className="mt-1 block text-deca-deep/55 dark:text-slate-400">{index < 3 ? 'Étape possible' : 'Fin de vie'}</span>
            </li>
          ))}
        </ol>
      )}

      {demoWorkshop && (
        <div className="rounded-2xl border border-amber-400/50 bg-amber-50 p-4 dark:bg-amber-950/25">
          <h3 className="flex items-center gap-2 text-sm font-bold text-amber-950 dark:text-amber-100">
            <CalendarDays className="h-4 w-4" aria-hidden="true" /> Exemples de créneaux atelier
          </h3>
          <p className="mt-1 text-xs font-semibold text-amber-900 dark:text-amber-200">
            Démonstration — ces créneaux sont fictifs et ne sont pas réservables.
          </p>
          <ul className="mt-3 grid grid-cols-3 gap-2">
            {DEMO_SLOTS.map((slot) => (
              <li key={`${slot.day}-${slot.time}`} className="rounded-lg bg-white/70 px-2 py-2 text-center text-xs text-amber-950 dark:bg-black/20 dark:text-amber-100">
                <span className="block font-bold">{slot.day}</span>
                {slot.time}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
