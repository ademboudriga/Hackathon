import { Waves, Repeat, Sunrise, Wind, Timer, MapPin, Star, Trophy } from 'lucide-react';
import { computeBadges } from '../../lib/sessionInsights';

const ICONS = { Waves, Repeat, Sunrise, Wind, Timer, MapPin, Star };

/**
 * RecentBadges — Widget « Badges récents » du tableau de bord.
 * -----------------------------------------------------------------------------
 * Réutilise la FONCTION PURE `computeBadges` (voir src/lib/sessionInsights.js).
 * Seuls les badges DÉBLOQUÉS sur des données réellement enregistrées sont listés.
 * Si aucun badge n'est débloqué, le widget ne s'affiche pas.
 */
export default function RecentBadges({ sessions, limit = 4 }) {
  const unlocked = computeBadges(sessions).filter((b) => b.unlocked);
  if (!unlocked.length) return null;

  const shown = unlocked.slice(0, limit);

  return (
    <section className="card p-5" aria-labelledby="recent-badges-title">
      <div className="flex items-center justify-between gap-2">
        <h3 id="recent-badges-title" className="flex items-center gap-2 font-bold text-deca-deep dark:text-white">
          <Trophy className="h-5 w-5 text-amber-500" aria-hidden="true" /> Badges récents
        </h3>
        <span className="text-xs text-deca-deep/60 dark:text-slate-400">
          {unlocked.length} débloqué{unlocked.length > 1 ? 's' : ''}
        </span>
      </div>

      <ul className="mt-4 flex flex-wrap gap-3">
        {shown.map((badge) => {
          const Icon = ICONS[badge.icon] || Waves;
          return (
            <li
              key={badge.id}
              className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 dark:border-amber-800 dark:bg-amber-950/30"
            >
              <Icon className="h-5 w-5 text-amber-500" aria-hidden="true" />
              <span>
                <span className="block text-xs font-semibold text-deca-deep dark:text-slate-100">{badge.label}</span>
                <span className="block text-[11px] text-deca-deep/60 dark:text-slate-400">{badge.description}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
