import { PackageOpen } from 'lucide-react';

export default function EmptyState({ title = 'Aucun résultat', message, icon: Icon = PackageOpen, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-deca-deep/20 bg-white/50 py-14 px-6 text-center dark:border-white/15 dark:bg-white/5">
      <div className="grid h-14 w-14 place-items-center rounded-full bg-deca-blue/10 text-deca-blue">
        <Icon className="h-7 w-7" aria-hidden="true" />
      </div>
      <h2 className="text-lg font-bold text-deca-deep dark:text-white">{title}</h2>
      {message && <p className="max-w-md text-sm text-deca-deep/70 dark:text-slate-300">{message}</p>}
      {action}
    </div>
  );
}
