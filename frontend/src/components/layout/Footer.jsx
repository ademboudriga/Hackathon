import { Link } from 'react-router-dom';
import { Waves, Github, ShieldCheck, Sparkles } from 'lucide-react';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer id="pied-de-page" tabIndex={-1} className="mt-16 border-t border-deca-deep/10 bg-deca-deep text-slate-200 dark:border-white/10 dark:bg-black/40">
      <div className="container-app grid gap-8 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-ocean-gradient"><Waves className="h-5 w-5" aria-hidden="true" /></span>
            <div>
              <p className="text-sm font-black text-white">DECATHLON</p>
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-cyan-300">Smart Sport</p>
            </div>
          </div>
          <p className="mt-4 max-w-xs text-sm text-slate-300/80">
            E-commerce sportif intelligent : Smart Description, Surfing Experience et IA contextuelle.
            Projet Nuit de l'Info 2026.
          </p>
        </div>

        <nav aria-label="Navigation boutique">
          <h2 className="mb-3 text-sm font-bold text-white">Boutique</h2>
          <ul className="space-y-2 text-sm">
            <li><Link to="/boutique" className="hover:text-cyan-300">Tous les produits</Link></li>
            <li><Link to="/boutique?sport=surf" className="hover:text-cyan-300">Surf</Link></li>
            <li><Link to="/boutique?category=Accessoires" className="hover:text-cyan-300">Accessoires</Link></li>
            <li><Link to="/boutique?category=Autres%20sports" className="hover:text-cyan-300">Autres sports</Link></li>
          </ul>
        </nav>

        <nav aria-label="Navigation expérience">
          <h2 className="mb-3 text-sm font-bold text-white">Expérience</h2>
          <ul className="space-y-2 text-sm">
            <li><Link to="/surf" className="hover:text-cyan-300">Suivi des sessions</Link></li>
            <li><Link to="/surf/environnement" className="hover:text-cyan-300">Conditions marines</Link></li>
            <li><Link to="/surf/coach" className="hover:text-cyan-300">Surf AI Coach</Link></li>
            <li><Link to="/recommandations" className="hover:text-cyan-300">Recommandations IA</Link></li>
          </ul>
        </nav>


      </div>

      <div className="border-t border-white/10">
        <div className="container-app flex flex-col items-center justify-between gap-2 py-5 text-xs text-slate-400 sm:flex-row">
          <p>© {year} Decathlon Smart Sport — Projet pédagogique. Marques citées à titre de démonstration.</p>
          <p className="flex items-center gap-2"><Github className="h-4 w-4" aria-hidden="true" /> Nuit de l'Info 2026</p>
        </div>
      </div>
    </footer>
  );
}
