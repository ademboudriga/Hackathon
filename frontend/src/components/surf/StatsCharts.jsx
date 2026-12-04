import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import { CalendarCheck, Clock, Timer, Trophy } from 'lucide-react';
import { formatDuration } from '../../utils/format';

/** « 2026-12-01 » → « 01/12 ». */
function shortDay(day) {
  if (!day) return '';
  const parts = String(day).split('-');
  if (parts.length === 3) return `${parts[2]}/${parts[1]}`;
  return day;
}

function SummaryCard({ icon: Icon, label, value, accent }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-deca-blue/10 ${accent}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wide text-deca-deep/60 dark:text-slate-400">{label}</p>
        <p className="truncate text-lg font-bold text-deca-deep dark:text-white">{value}</p>
      </div>
    </div>
  );
}

/**
 * StatsCharts — Résumé statistique + évolution hebdomadaire (Recharts).
 */
export default function StatsCharts({ statistics }) {
  const stats = statistics || {};
  const weekly = Array.isArray(stats.weekly) ? stats.weekly : [];
  const chartData = weekly.map((d) => ({
    day: shortDay(d.day),
    sessions: Number(d.sessions) || 0,
    durationMin: Math.round((Number(d.duration) || 0) / 60)
  }));

  return (
    <div className="space-y-6">
      {/* Cartes de synthèse */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard icon={CalendarCheck} label="Sessions totales" value={stats.totalSessions ?? 0} accent="text-deca-blue" />
        <SummaryCard icon={Clock} label="Durée totale" value={formatDuration(stats.totalDuration ?? 0)} accent="text-cyan-600" />
        <SummaryCard icon={Timer} label="Durée moyenne" value={formatDuration(stats.averageDuration ?? 0)} accent="text-indigo-600" />
        <SummaryCard icon={Trophy} label="Plus longue session" value={formatDuration(stats.longestSession ?? 0)} accent="text-amber-600" />
      </div>

      {/* Évolution hebdomadaire */}
      <div className="card p-5">
        <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-deca-deep/70 dark:text-slate-300">
          Évolution des 7 derniers jours
        </h3>

        {chartData.length === 0 ? (
          <p className="rounded-xl border border-dashed border-deca-deep/20 py-10 text-center text-sm text-deca-deep/60 dark:border-white/15 dark:text-slate-400">
            Aucune donnée hebdomadaire disponible pour le moment.
          </p>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-deca-deep/10 dark:stroke-white/10" vertical={false} />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} stroke="currentColor" className="text-deca-deep/60 dark:text-slate-400" />
                <YAxis yAxisId="left" allowDecimals={false} tick={{ fontSize: 12 }} stroke="currentColor" className="text-deca-deep/60 dark:text-slate-400" />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 12 }} stroke="currentColor" className="text-deca-deep/60 dark:text-slate-400" />
                <Tooltip
                  formatter={(value, name) => (name === 'Durée (min)' ? [`${value} min`, name] : [value, name])}
                  contentStyle={{ borderRadius: 12, border: '1px solid rgba(0,59,92,0.15)', fontSize: 13 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar yAxisId="left" dataKey="sessions" name="Sessions" fill="#0082C3" radius={[6, 6, 0, 0]} maxBarSize={40} />
                <Bar yAxisId="right" dataKey="durationMin" name="Durée (min)" fill="#0A6E9E" radius={[6, 6, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
