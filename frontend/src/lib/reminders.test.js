/**
 * Tests unitaires — reminders.js (node --test).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReminderPlan, dueReminders, SUNSCREEN_UV_THRESHOLD } from './reminders.js';

test('buildReminderPlan — désactivé = aucun rappel (opt-in strict)', () => {
  assert.deepEqual(buildReminderPlan({ enabled: false, uvIndex: 9 }), []);
});

test('buildReminderPlan — rappel solaire uniquement si UV élevé', () => {
  const low = buildReminderPlan({ enabled: true, uvIndex: SUNSCREEN_UV_THRESHOLD - 1, hydration: false });
  assert.equal(low.some((r) => r.id === 'sunscreen'), false);
  const high = buildReminderPlan({ enabled: true, uvIndex: SUNSCREEN_UV_THRESHOLD, hydration: false });
  assert.equal(high.some((r) => r.id === 'sunscreen'), true);
});

test('buildReminderPlan — UV absent = aucun rappel solaire', () => {
  const plan = buildReminderPlan({ enabled: true, uvIndex: null, hydration: false });
  assert.deepEqual(plan, []);
});

test('buildReminderPlan — hydratation toutes les heures', () => {
  const plan = buildReminderPlan({ enabled: true, hydration: true });
  const h = plan.find((r) => r.id === 'hydration');
  assert.equal(h.intervalMinutes, 60);
});

test('dueReminders — respecte les intervalles', () => {
  const plan = buildReminderPlan({ enabled: true, uvIndex: 8 });
  // 0 min : rien. 60 min : hydratation seule. 120 min : les deux.
  assert.deepEqual(dueReminders(0, plan), []);
  assert.deepEqual(dueReminders(60 * 60, plan).map((r) => r.id), ['hydration']);
  assert.deepEqual(dueReminders(120 * 60, plan).map((r) => r.id).sort(), ['hydration', 'sunscreen']);
  // 90 min : aucun rappel.
  assert.deepEqual(dueReminders(90 * 60, plan), []);
});
