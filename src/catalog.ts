import { startSession } from './workouts.ts';
import type { Exercise, Ledger, Session, Workout } from './workouts.ts';

const bench: Exercise = { id: 'barbell-bench', name: 'Barbell bench press', loadKind: 'total' };
const dumbbellBench: Exercise = { id: 'dumbbell-bench', name: 'Dumbbell bench press', loadKind: 'per-hand' };
const row: Exercise = { id: 'cable-row', name: 'Seated cable row', loadKind: 'machine' };
const dumbbellRow: Exercise = { id: 'dumbbell-row', name: 'Chest-supported dumbbell row', loadKind: 'per-hand' };
const shoulder: Exercise = { id: 'dumbbell-shoulder', name: 'Dumbbell shoulder press', loadKind: 'per-hand' };
const machineShoulder: Exercise = { id: 'machine-shoulder', name: 'Machine shoulder press', loadKind: 'machine' };
const squat: Exercise = { id: 'barbell-squat', name: 'Barbell back squat', loadKind: 'total' };
const legPress: Exercise = { id: 'leg-press', name: 'Leg press', loadKind: 'machine' };
const deadlift: Exercise = { id: 'barbell-rdl', name: 'Romanian deadlift', loadKind: 'total' };
const dumbbellDeadlift: Exercise = { id: 'dumbbell-rdl', name: 'Dumbbell Romanian deadlift', loadKind: 'per-hand' };
const legCurl: Exercise = { id: 'seated-leg-curl', name: 'Seated leg curl', loadKind: 'machine' };
const proneCurl: Exercise = { id: 'prone-leg-curl', name: 'Lying leg curl', loadKind: 'machine' };

export const workouts: readonly Workout[] = [
  {
    id: 'upper', name: 'Upper body', focus: 'Chest, back, and shoulders',
    slots: [
      { id: 'press', exercise: bench, substitutions: [dumbbellBench], sets: ['warmup', 'working', 'working', 'working'] },
      { id: 'row', exercise: row, substitutions: [dumbbellRow], sets: ['working', 'working', 'working'] },
      { id: 'shoulders', exercise: shoulder, substitutions: [machineShoulder], sets: ['working', 'working'] },
    ],
  },
  {
    id: 'lower', name: 'Lower body', focus: 'Quads, glutes, and hamstrings',
    slots: [
      { id: 'squat', exercise: squat, substitutions: [legPress], sets: ['warmup', 'working', 'working', 'working'] },
      { id: 'hinge', exercise: deadlift, substitutions: [dumbbellDeadlift], sets: ['working', 'working', 'working'] },
      { id: 'curl', exercise: legCurl, substitutions: [proneCurl], sets: ['working', 'working'] },
    ],
  },
];

export function createDemoLedger(now = new Date()): Ledger {
  const history: Session[] = [];
  for (const weeksBack of [1, 2]) {
    for (const workout of workouts) {
      const date = new Date(now);
      date.setDate(date.getDate() - weeksBack * 7);
      const session = startSession(workout, `demo-${workout.id}-${weeksBack}`, date);
      const loads = workout.id === 'upper' ? [55, 37.5, 15] : [70, 55, 30];
      session.slots = session.slots.map((slot, index) => {
        const exchanged = workout.id === 'lower' && weeksBack === 1 && index === 1;
        const actual = exchanged ? dumbbellDeadlift : slot.actual;
        return {
          ...slot,
          actual,
          sets: slot.sets.map((set) => ({
            ...set,
            status: 'logged',
            reps: set.kind === 'warmup' ? 6 : 8,
            load: set.kind === 'warmup' ? 20 : (exchanged ? 20 : loads[index]) - (weeksBack - 1) * 2.5,
            unit: 'kg',
          })),
        };
      });
      session.completedAt = new Date(date.getTime() + 25 * 60_000).toISOString();
      session.demo = true;
      history.push(session);
    }
  }
  return { version: 1, active: null, history, notes: {} };
}
