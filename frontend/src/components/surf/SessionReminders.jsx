import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Droplet, X, SunMedium } from 'lucide-react';
import { usePreferences } from '../../context/PreferencesContext';
import useSessionClock from '../../hooks/useSessionClock';
import { buildReminderPlan, dueReminders, SUNSCREEN_UV_THRESHOLD } from '../../lib/reminders';

const ICONS = { Sun: SunMedium, Droplet };

/**
 * SessionReminders — rappels pendant la session, STRICTEMENT opt-in.
 * - Crème solaire toutes les 2 h si l'UV est élevé (≥ 6).
 * - Hydratation toutes les heures.
 * Les rappels sont aussi poussés en notification système si l'utilisateur l'a
 * autorisée ; sinon un bandeau visuel (aria-live) sert de repli accessible.
 */
export default function SessionReminders({ session, uvIndex }) {
  const { remindersEnabled, sunscreenReminder, hydrationReminder, update } = usePreferences();
  const elapsed = useSessionClock(session);
  const [alerts, setAlerts] = useState([]);
  const [permission, setPermission] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const firedRef = useRef(new Set());

  const plan = useMemo(
    () => buildReminderPlan({
      enabled: remindersEnabled,
      uvIndex,
      sunscreen: sunscreenReminder,
      hydration: hydrationReminder
    }),
    [remindersEnabled, uvIndex, sunscreenReminder, hydrationReminder]
  );

  const isActive = Boolean(session && session.status === 'active');

  // Nouvelle session → on remet à zéro les rappels déjà déclenchés.
  useEffect(() => {
    firedRef.current = new Set();
    setAlerts([]);
  }, [session?.id]);

  // Déclenche les rappels dus (déterministe : multiples d'intervalle).
  useEffect(() => {
    if (!isActive || !plan.length || elapsed <= 0) return;
    dueReminders(elapsed, plan).forEach((reminder) => {
      if (firedRef.current.has(reminder.id)) return;
      firedRef.current.add(reminder.id);
      setAlerts((prev) => [...prev, { ...reminder, at: Date.now() }]);
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification('Rappel surf', { body: reminder.label });
        } catch { /* notification refusée : le bandeau visuel suffit */ }
      }
    });
  }, [elapsed, plan, isActive]);

  const enableReminders = async (next) => {
    if (next && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      try {
        setPermission(await Notification.requestPermission());
      } catch { /* ignore */ }
    }
    update({ remindersEnabled: next });
  };

  const dismiss = (id) => setAlerts((prev) => prev.filter((a) => `${a.id}-${a.at}` !== id));

  const uvKnown = uvIndex != null;

  return (
    <section aria-label="Rappels de session" className="card p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 font-semibold">
          <Bell className="h-4 w-4 text-deca-blue" aria-hidden="true" /> Rappels de session
        </h3>
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 text-deca-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deca-blue"
            checked={remindersEnabled}
            onChange={(e) => enableReminders(e.target.checked)}
          />
          <span>Activer</span>
        </label>
      </div>

      <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
        Optionnel et désactivable à tout moment. Aucune notification n'est envoyée sans votre accord.
      </p>

      {remindersEnabled && (
        <fieldset className="mt-4 space-y-2">
          <legend className="sr-only">Choisir les rappels</legend>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-deca-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deca-blue"
              checked={hydrationReminder}
              onChange={(e) => update({ hydrationReminder: e.target.checked })}
            />
            <Droplet className="h-4 w-4 text-sky-500" aria-hidden="true" /> Hydratation (toutes les heures)
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 rounded border-slate-300 text-deca-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deca-blue"
              checked={sunscreenReminder}
              onChange={(e) => update({ sunscreenReminder: e.target.checked })}
              disabled={!uvKnown || uvIndex < SUNSCREEN_UV_THRESHOLD}
            />
            <SunMedium className="h-4 w-4 text-amber-500" aria-hidden="true" /> Crème solaire (toutes les 2 h)
            {uvKnown && uvIndex < SUNSCREEN_UV_THRESHOLD && (
              <span className="text-xs text-slate-500">— UV faible ({uvIndex})</span>
            )}
            {!uvKnown && <span className="text-xs text-slate-500">— UV indisponible</span>}
          </label>
        </fieldset>
      )}

      {remindersEnabled && permission === 'denied' && (
        <p className="mt-3 text-xs text-amber-700 dark:text-amber-300">
          Notifications refusées par le navigateur : les rappels s'afficheront ici, à l'écran.
        </p>
      )}

      {/* Zone de rappels actifs (repli visuel + aria-live). */}
      <div className="mt-4 space-y-2" aria-live="polite" aria-atomic="false">
        {alerts.map((alert) => {
          const Icon = ICONS[alert.icon] || Droplet;
          const key = `${alert.id}-${alert.at}`;
          return (
            <div
              key={key}
              className="flex items-center justify-between gap-3 rounded-xl border border-cyan-200 bg-cyan-50 px-3 py-2 text-sm text-deca-deep dark:border-cyan-800 dark:bg-cyan-950/40 dark:text-cyan-100"
            >
              <span className="flex items-center gap-2">
                <Icon className="h-4 w-4" aria-hidden="true" /> {alert.label}
              </span>
              <button
                type="button"
                onClick={() => dismiss(key)}
                className="rounded-lg p-1 hover:bg-cyan-100 dark:hover:bg-cyan-900"
                aria-label={`Masquer le rappel : ${alert.label}`}
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
        {remindersEnabled && isActive && alerts.length === 0 && (
          <p className="text-xs text-slate-500">Aucun rappel pour l'instant — ils apparaîtront au fil de la session.</p>
        )}
      </div>
    </section>
  );
}
