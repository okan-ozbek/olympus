import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createDemoLedger, workouts } from '../src/catalog.ts';
import { compareSet, comparisonBaseline, finishSession, noteExpiry, parseSet, previousSet, startSession, substitute, updateSlot, visibleNotes, writeNote } from '../src/workouts.ts';
import type { Ledger, Session } from '../src/workouts.ts';

const at = (day: string) => new Date(`${day}T12:00:00Z`);

function recorded(day: string, id: string, load = 60): Session {
  const session = startSession(workouts[0], id, at(day), 'Europe/Amsterdam');
  const slot = session.slots[0];
  slot.sets[1] = { ...slot.sets[1], status: 'logged', reps: 8, load, unit: 'kg' };
  return { ...session, completedAt: at(day).toISOString() };
}

test('workout snapshot persists the actual set and resume position and finishes once', () => {
  let ledger = createDemoLedger(at('2026-12-04'));
  let active = startSession(workouts[0], 'current', at('2026-12-04'), 'Europe/Amsterdam');
  assert.deepEqual(active.slots.map((slot) => slot.id), ['press', 'row', 'shoulders']);
  assert.equal(finishSession({ ...ledger, active }, at('2026-12-04')).active?.id, 'current');

  const entered = parseSet(active.slots[0].sets[1], '8', '62,5', 'kg');
  assert.ok(entered);
  active = updateSlot(active, 'press', (slot) => ({
    ...slot, sets: slot.sets.map((set) => set.id === entered.id ? entered : set),
  }));
  ledger = JSON.parse(JSON.stringify({ ...ledger, active: { ...active, slotIndex: 1 } })) as Ledger;
  assert.equal(ledger.active?.slotIndex, 1);
  assert.deepEqual(ledger.active?.slots[0].sets[1], entered);

  const completed = finishSession(ledger, at('2026-12-04'));
  assert.equal(completed.active, null);
  assert.equal(completed.history[0].id, 'current');
  assert.equal(finishSession(completed, at('2026-12-04')), completed);
});

test('logging validates units, decimal separators, and whole reps', () => {
  const slot = startSession(workouts[0], 'current', at('2026-12-04')).slots[0];
  assert.equal(parseSet(slot.sets[0], '8.5', '62.5', 'lb'), undefined);
  assert.equal(parseSet(slot.sets[0], '0', '62.5', 'lb'), undefined);
  assert.equal(parseSet(slot.sets[0], '8', '-1', 'lb'), undefined);
  assert.equal(parseSet(slot.sets[0], '8', '1e2', 'lb'), undefined);
  assert.deepEqual(parseSet(slot.sets[0], '8', '62,5', 'lb'), {
    id: 'press-1', kind: 'warmup', status: 'logged', reps: 8, load: 62.5, unit: 'lb',
  });
});

test('Monday-start comparisons use the latest match last week, with an older fallback', () => {
  const active = startSession(workouts[0], 'current', new Date('2026-12-06T23:15:00Z'), 'Europe/Amsterdam');
  const sunday = recorded('2026-12-06', 'sunday');
  const monday = recorded('2026-11-30', 'monday');
  const older = recorded('2026-11-29', 'older');
  assert.equal(active.localDate, '2026-12-07');
  assert.deepEqual(comparisonBaseline([monday, older, sunday], active), { session: sunday, lastWeek: true });
  assert.deepEqual(comparisonBaseline([older], active), { session: older, lastWeek: false });
  assert.equal(comparisonBaseline([recorded('2026-12-08', 'future')], active), undefined);
});

test('previous values match category and ordinal and leave skipped positions empty', () => {
  const active = startSession(workouts[0], 'current', at('2026-12-04'));
  const last = recorded('2026-11-27', 'last');
  const original = last.slots[0].sets[2];
  last.slots[0].sets[2] = { id: original.id, kind: original.kind, status: 'skipped' };
  const slot = active.slots[0];
  assert.equal(previousSet([last], active, slot, slot.sets[0]), undefined);
  assert.equal(previousSet([last], active, slot, slot.sets[1])?.value.load, 60);
  assert.equal(previousSet([last, recorded('2026-11-20', 'older')], active, slot, slot.sets[2]), undefined);
});

test('substitutions only compare exactly matched exercise variants and conventions', () => {
  const ledger = createDemoLedger(at('2026-12-04'));
  const active = startSession(workouts[1], 'current', at('2026-12-04'));
  const slot = active.slots[1];
  const swapped = substitute(slot, slot.substitutions[0]);
  const baseline = comparisonBaseline(ledger.history, active)?.session;
  assert.equal(swapped.planned.id, 'barbell-rdl');
  assert.equal(swapped.actual.id, 'dumbbell-rdl');
  assert.equal(previousSet(ledger.history, active, slot, slot.sets[0]), undefined);
  assert.equal(previousSet(ledger.history, active, swapped, swapped.sets[0])?.value.load, 20);
  const current = parseSet(slot.sets[0], '8', '23', 'kg');
  assert.ok(current);
  assert.equal(compareSet(slot, current, baseline), undefined);
  assert.equal(compareSet(swapped, current, baseline)?.loadDifference, 3);
  assert.equal(compareSet({ ...swapped, actual: { ...swapped.actual, loadKind: 'total' } }, current, baseline), undefined);
  const loggedSlot = { ...swapped, sets: [current] };
  assert.equal(substitute(loggedSlot, slot.planned), loggedSlot);
});

test('a substitution can show dated history from an earlier matching session', () => {
  const last = recorded('2026-11-27', 'last');
  const earlier = recorded('2026-11-20', 'earlier');
  const active = startSession(workouts[0], 'current', at('2026-12-04'));
  const slot = substitute(active.slots[0], active.slots[0].substitutions[0]);
  earlier.slots[0].actual = slot.actual;
  const previous = previousSet([last, earlier], active, slot, slot.sets[1]);
  assert.equal(previous?.session.id, 'earlier');
  assert.equal(previous?.fallback, true);
});

test('different units compare using the same physical load', () => {
  const previous = recorded('2026-11-27', 'previous', 45.36);
  const active = startSession(workouts[0], 'active', at('2026-12-04'));
  const slot = active.slots[0];
  const set = parseSet(slot.sets[1], '9', '100', 'lb');
  assert.ok(set);
  const comparison = compareSet(slot, set, previous);
  assert.equal(comparison?.sameLoad, true);
  assert.equal(comparison?.repsDifference, 1);
  assert.equal(compareSet(slot, { ...set, unit: 'kg', load: 45.37 }, previous)?.sameLoad, false);
});

test('temporary notes stay in their slot and expire after seven local days even across DST', () => {
  const originalTZ = process.env.TZ;
  process.env.TZ = 'Europe/Amsterdam';
  try {
    const now = new Date('2026-03-26T17:00:00Z');
    const expiry = noteExpiry(now);
    assert.equal(expiry, '2026-04-02T16:00:00.000Z');
    let ledger = createDemoLedger(now);
    const active = startSession(workouts[0], 'active', now);
    const repeat = startSession(workouts[0], 'repeat', at('2026-03-29'));
    ledger = writeNote(ledger, active, 'press', 'permanent', 'Aim for 8–10 reps', now);
    ledger = writeNote(ledger, active, 'press', 'temporary', 'Use dumbbells', now);
    ledger = writeNote(ledger, repeat, 'press', 'temporary', 'Use 20 kg dumbbells', at('2026-03-30'));
    process.env.TZ = 'America/New_York';
    const before = new Date(Date.parse(expiry) - 1);
    assert.deepEqual(visibleNotes(ledger, repeat, 'press', before).map((note) => note.text), ['Aim for 8–10 reps', 'Use 20 kg dumbbells']);
    assert.equal(visibleNotes(ledger, repeat, 'row', before).length, 0);
    assert.deepEqual(visibleNotes(ledger, repeat, 'press', new Date(expiry)).map((note) => note.text), ['Aim for 8–10 reps']);
  } finally {
    if (originalTZ === undefined) delete process.env.TZ;
    else process.env.TZ = originalTZ;
  }
});
