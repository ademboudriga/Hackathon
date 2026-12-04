import { Loader2 } from 'lucide-react';

export default function Spinner({ label = 'Chargement…', className = '' }) {
  return (
    <div className={`flex items-center justify-center gap-2 py-8 text-deca-deep/70 dark:text-slate-300 ${className}`} role="status">
      <Loader2 className="h-5 w-5 animate-spin text-deca-blue" aria-hidden="true" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
