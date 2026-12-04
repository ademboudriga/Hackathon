import { Waves, Repeat, Sunrise, Wind, Timer, MapPin, Star, Trophy, Lock, Unlock } from 'lucide-react';
import { computeBadges, computeWeeklyGoal, WEEKLY_SESSION_GOAL } from '../../lib/sessionInsights';

const ICONS = { Waves, Repeat, Sunrise, Wind, Timer, MapPin, Star };

/**
 * SessionBadges — badges et objectif hebdomadaire.
 * Les badges ne se débloquent QUE sur des données réellement enregistrées.
 */
export default function SessionBadges({ sessions }) {
  const badges = computeBadges(sessions);
  const goal = computeWeeklyGoal(sessions, WEEKLY_SESSION_GOAL);
  const unlocked = badges.filter((b) => b.unlocked).length;

  return (
    <section aria-label="Badges et objectifs" className="card p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-semibold">
          <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" /> Badges et objectifs
        </h3>
        <span className="text-xs text-slate-500">{unlocked} / {badges.length} débloqués</span>
      </div>

      {/* Objectif hebdomadaire */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-sm">
          <span className="font-medium">Objectif de la semaine</span>
          <span className="text-slate-600 dark:text-slate-300">{goal.count} / {goal.target} sessions</span>
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={goal.target}
          aria-valuenow={goal.count}
          aria-label={`Objectif hebdomadaire : ${goal.count} sur ${goal.target} sessions`}
          className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
        >
          <div
            className={`h-full rounded-full ${goal.done ? 'bg-emerald-500' : 'bg-deca-blue'}`}
            style={{ width: `${goal.progress * 100}%` }}
          />
        </div>
        {goal.done && <p className="mt-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">Objectif atteint, bravo !</p>}
      </div>

      {/* Badges */}
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {badges.map((badge) => {
          const Icon = ICONS[badge.icon] || Waves;
          return (
            <li
              key={badge.id}
              className={`flex flex-col items-center gap-1 rounded-xl border p-3 text-center ${
                badge.unlocked
                  ? 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30'
                  : 'border-slate-200 opacity-70 dark:border-slate-700'
              }`}
            >
              <span className="relative">
                <Icon className={`h-6 w-6 ${badge.unlocked ? 'text-amber-500' : 'text-slate-400'}`} aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold leading-tight">{badge.label}</span>
              <span className="text-[11px] leading-tight text-slate-500 dark:text-slate-400">{badge.description}</span>
              <span className="mt-1 flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400" aria-hidden="true">
                {badge.unlocked ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                {badge.unlocked ? 'Débloqué' : `${badge.progress}/${badge.target}`}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
