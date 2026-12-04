export type Unit = 'kg' | 'lb';
export type SetKind = 'warmup' | 'working';
export type LoadKind = 'total' | 'per-hand' | 'machine';
export type NoteKind = 'permanent' | 'temporary';

export type Exercise = {
  id: string;
  name: string;
  loadKind: LoadKind;
};

export type Workout = {
  id: string;
  name: string;
  focus: string;
  slots: readonly {
    id: string;
    exercise: Exercise;
    substitutions: readonly Exercise[];
    sets: readonly SetKind[];
  }[];
};

type SetIdentity = { id: string; kind: SetKind };
export type LoggedSet = SetIdentity & { status: 'logged'; reps: number; load: number; unit: Unit };
export type WorkoutSet = LoggedSet | (SetIdentity & { status: 'pending' | 'skipped' });

export type SessionSlot = {
  id: string;
  planned: Exercise;
  actual: Exercise;
  substitutions: readonly Exercise[];
  sets: WorkoutSet[];
};

export type Session = {
  id: string;
  workoutId: string;
  name: string;
  startedAt: string;
  localDate: string;
  timeZone: string;
  slotIndex: number;
  slots: SessionSlot[];
  completedAt?: string;
  demo?: true;
};

export type Note = { kind: NoteKind; text: string; expiresAt?: string };

export type Ledger = {
  version: 1;
  active: Session | null;
  history: Session[];
  notes: Record<string, Partial<Record<NoteKind, Note>>>;
};

export function localDate(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(date);
  const value = (type: string) => parts.find((part) => part.type === type)?.value;
  return `${value('year')}-${value('month')}-${value('day')}`;
}

export function startSession(
  workout: Workout,
  id: string,
  date: Date,
  timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone,
): Session {
  return {
    id,
    workoutId: workout.id,
    name: workout.name,
    startedAt: date.toISOString(),
    localDate: localDate(date, timeZone),
    timeZone,
    slotIndex: 0,
    slots: workout.slots.map((slot) => ({
      id: slot.id,
      planned: slot.exercise,
      actual: slot.exercise,
      substitutions: slot.substitutions,
      sets: slot.sets.map((kind, index) => ({
        id: `${slot.id}-${index + 1}`,
        kind,
        status: 'pending',
      })),
    })),
  };
}

export function updateSlot(session: Session, slotId: string, update: (slot: SessionSlot) => SessionSlot): Session {
  return { ...session, slots: session.slots.map((slot) => slot.id === slotId ? update(slot) : slot) };
}

export function parseSet(set: WorkoutSet, repsText: string, loadText: string, unit: Unit): LoggedSet | undefined {
  if (!/^\d+$/.test(repsText.trim()) || !/^\d+([.,]\d{1,2})?$/.test(loadText.trim())) return;
  const reps = Number(repsText);
  const load = Number(loadText.trim().replace(',', '.'));
  if (reps < 1 || reps > 999 || load > 9999) return;
  return { id: set.id, kind: set.kind, status: 'logged', reps, load, unit };
}

export function substitute(slot: SessionSlot, exercise: Exercise): SessionSlot {
  if (slot.sets.some((set) => set.status !== 'pending')) return slot;
  const allowed = [slot.planned, ...slot.substitutions].find((candidate) => candidate.id === exercise.id);
  return allowed ? { ...slot, actual: allowed } : slot;
}

export function finishSession(ledger: Ledger, date: Date): Ledger {
  if (!ledger.active || loggedCount(ledger.active) === 0) return ledger;
  return {
    ...ledger,
    active: null,
    history: [{ ...ledger.active, completedAt: date.toISOString() }, ...ledger.history],
  };
}

export function loggedCount(session: Session): number {
  return session.slots.flatMap((slot) => slot.sets).filter((set) => set.status === 'logged').length;
}

export function setOrdinal(slot: SessionSlot, set: WorkoutSet): number {
  const index = slot.sets.findIndex((entry) => entry.id === set.id);
  return slot.sets.slice(0, index + 1).filter((entry) => entry.kind === set.kind).length;
}

function olderSessions(history: Session[], session: Session): Session[] {
  return history.filter((entry) => (
    entry.id !== session.id && entry.completedAt && entry.completedAt <= session.startedAt
  )).sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

function matchingVariant(a: Exercise, b: Exercise): boolean {
  return a.id === b.id && a.loadKind === b.loadKind;
}

function matchingSet(slot: SessionSlot, set: WorkoutSet, prior?: SessionSlot): LoggedSet | undefined {
  if (!prior || !matchingVariant(slot.actual, prior.actual)) return;
  const priorSet = prior.sets.filter((entry) => entry.kind === set.kind)[setOrdinal(slot, set) - 1];
  if (priorSet?.status === 'logged') return priorSet;
}

export function previousSet(history: Session[], session: Session, slot: SessionSlot, set: WorkoutSet) {
  const older = olderSessions(history, session);
  const previous = older.find((entry) => entry.workoutId === session.workoutId);
  const previousSlot = previous?.slots.find((entry) => entry.id === slot.id);
  const value = matchingSet(slot, set, previousSlot);
  if (value && previous) return { value, session: previous, fallback: false };
  if (slot.actual.id === slot.planned.id || (previousSlot && matchingVariant(slot.actual, previousSlot.actual))) return;

  for (const candidate of older) {
    if (candidate.id === previous?.id) continue;
    const candidateSlot = candidate.slots.find((entry) => matchingVariant(slot.actual, entry.actual));
    const alternate = matchingSet(slot, set, candidateSlot);
    if (alternate) return { value: alternate, session: candidate, fallback: true };
  }
}

export function comparisonBaseline(history: Session[], session: Session) {
  const monday = new Date(`${session.localDate}T00:00:00Z`);
  monday.setUTCDate(monday.getUTCDate() - (monday.getUTCDay() + 6) % 7);
  const end = monday.toISOString().slice(0, 10);
  monday.setUTCDate(monday.getUTCDate() - 7);
  const start = monday.toISOString().slice(0, 10);

  const older = olderSessions(history, session).filter((entry) => entry.workoutId === session.workoutId);
  const lastWeek = older.find((entry) => entry.localDate >= start && entry.localDate < end);
  if (lastWeek) return { session: lastWeek, lastWeek: true };
  const earlier = older.find((entry) => entry.localDate < start);
  if (earlier) return { session: earlier, lastWeek: false };
}

const kilograms = (set: LoggedSet) => set.load * (set.unit === 'lb' ? 0.45359237 : 1);

export function compareSet(slot: SessionSlot, set: LoggedSet, baseline: Session | undefined) {
  const previous = matchingSet(slot, set, baseline?.slots.find((entry) => entry.id === slot.id));
  if (!previous) return;

  const differenceKg = kilograms(set) - kilograms(previous);
  const sameLoad = set.unit === previous.unit ? set.load === previous.load : Math.abs(differenceKg) < 0.01;
  const loadDifference = Math.round(differenceKg / (set.unit === 'lb' ? 0.45359237 : 1) * 100) / 100;
  const repsDifference = set.reps - previous.reps;
  return { previous, loadDifference, repsDifference, sameLoad };
}

function noteKey(workoutId: string, slotId: string): string {
  return JSON.stringify([workoutId, slotId]);
}

export function visibleNotes(ledger: Ledger, session: Session, slotId: string, now: Date): Note[] {
  const notes = ledger.notes[noteKey(session.workoutId, slotId)];
  return [notes?.permanent, notes?.temporary].filter((note): note is Note => (
    Boolean(note && (!note.expiresAt || Date.parse(note.expiresAt) > now.getTime()))
  ));
}

export function noteExpiry(now: Date): string {
  const expiry = new Date(now);
  expiry.setDate(expiry.getDate() + 7);
  return expiry.toISOString();
}

export function writeNote(ledger: Ledger, session: Session, slotId: string, kind: NoteKind, text: string, now: Date): Ledger {
  const key = noteKey(session.workoutId, slotId);
  const notes = { ...ledger.notes[key] };
  const current = visibleNotes(ledger, session, slotId, now).find((note) => note.kind === kind);
  const trimmed = text.trim();
  if (trimmed) {
    notes[kind] = kind === 'temporary'
      ? { kind, text: trimmed, expiresAt: current?.expiresAt ?? noteExpiry(now) }
      : { kind, text: trimmed };
  } else {
    delete notes[kind];
  }
  return { ...ledger, notes: { ...ledger.notes, [key]: notes } };
}
