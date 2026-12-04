import { Link } from 'react-router-dom';
import { Lightbulb, ArrowRight } from 'lucide-react';
import { helpedSuggestions } from '../../lib/sessionInsights';

/**
 * WhatHelpedBlock — « Ce qui t'aurait aidé ce jour-là ».
 * Suggère du matériel selon les conditions ENREGISTRÉES de la session, en
 * excluant ce qui était déjà journalisé. Chaque suggestion pointe vers un
 * produit réel du catalogue. Aucune suggestion si les conditions sont absentes.
 */
export default function WhatHelpedBlock({ session, level }) {
  const suggestions = helpedSuggestions(session, { level });
  if (!suggestions.length) return null;

  return (
    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/30">
      <p className="flex items-center gap-2 text-sm font-semibold text-deca-deep dark:text-white">
        <Lightbulb className="h-4 w-4 text-amber-500" aria-hidden="true" /> Ce qui t'aurait aidé ce jour-là
      </p>
      <ul className="mt-2 space-y-1.5 text-sm">
        {suggestions.map((s) => (
          <li key={s.id}>
            <Link to={`/produit/${s.productId}`} className="inline-flex items-center gap-1 font-medium text-deca-blue hover:underline">
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" /> {s.label}
            </Link>
            <span className="text-slate-600 dark:text-slate-300"> — {s.reason}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
