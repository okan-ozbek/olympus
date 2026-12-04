import { useState } from 'react';
import { Modal, Pressable, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ActionDialog, Button, Card, color, Copy, displayDate, Page, styles, Title } from './ui';
import type { Dialog } from './ui';
import { loggedCount, noteExpiry, parseSet, previousSet, setOrdinal, substitute, updateSlot, visibleNotes, writeNote } from './workouts';
import type { Exercise, Ledger, LoggedSet, NoteKind, Session, SessionSlot, Unit, WorkoutSet } from './workouts';

type Commit = (next: Ledger) => Promise<boolean>;

export function setValue(set: LoggedSet): string {
  return `${set.reps} reps × ${set.load} ${set.unit}`;
}

export function setName(slot: SessionSlot, set: WorkoutSet): string {
  return `${set.kind === 'warmup' ? 'Warm-up' : 'Set'} ${setOrdinal(slot, set)}`;
}

function SetEntry({ set, slot, previous, disabled, save, skip }: {
  set: WorkoutSet;
  slot: SessionSlot;
  previous?: LoggedSet;
  disabled: boolean;
  save: (set: LoggedSet) => Promise<boolean>;
  skip: () => void;
}) {
  const [reps, setReps] = useState(set.status === 'logged' ? String(set.reps) : '');
  const [load, setLoad] = useState(set.status === 'logged' ? String(set.load) : '');
  const [unit, setUnit] = useState<Unit>(set.status === 'logged' ? set.unit : previous?.unit ?? 'kg');
  const [invalid, setInvalid] = useState(false);
  const loadLabel = slot.actual.loadKind === 'per-hand' ? 'Weight per hand' : 'Weight';
  const submit = async () => {
    const entry = parseSet(set, reps, load, unit);
    setInvalid(!entry);
    if (entry) await save(entry);
  };

  return (
    <View style={styles.stack}>
      <View style={styles.row}>
        <View style={{ flex: 1, minWidth: 105 }}>
          <Copy>Reps</Copy>
          <TextInput value={reps} onChangeText={setReps} keyboardType="number-pad" editable={!disabled}
            maxLength={3} accessibilityLabel={`${setName(slot, set)} reps`} style={styles.input} placeholder="0" placeholderTextColor={color.secondary} />
        </View>
        <View style={{ flex: 1.4, minWidth: 130 }}>
          <Copy>{loadLabel} ({unit})</Copy>
          <TextInput value={load} onChangeText={setLoad} keyboardType="decimal-pad" editable={!disabled}
            maxLength={8} accessibilityLabel={`${setName(slot, set)} ${loadLabel.toLowerCase()} in ${unit}`}
            style={styles.input} placeholder="0" placeholderTextColor={color.secondary} />
        </View>
      </View>
      {invalid && <Copy tone="negative">Enter 1–999 reps and a weight of 0–9999 with up to two decimal places.</Copy>}
      <View style={styles.row}>
        <Button kind="quiet" label={`Use ${unit === 'kg' ? 'lb' : 'kg'}`} disabled={disabled} press={() => setUnit(unit === 'kg' ? 'lb' : 'kg')} />
        {previous && <Button kind="quiet" label="Use previous" disabled={disabled} press={() => {
          setReps(String(previous.reps));
          setLoad(String(previous.load));
          setUnit(previous.unit);
          setInvalid(false);
        }} />}
      </View>
      <View style={styles.row}>
        <Button label={set.status === 'logged' ? 'Save set' : 'Log set'} disabled={disabled} press={() => void submit()} />
        {set.status !== 'skipped' && <Button label="Skip set" disabled={disabled} kind="quiet" press={skip} />}
      </View>
    </View>
  );
}

function NoteEditor({ kind, ledger, session, slot, now, busy, commit, close }: {
  kind: NoteKind;
  ledger: Ledger;
  session: Session;
  slot: SessionSlot;
  now: Date;
  busy: boolean;
  commit: Commit;
  close: () => void;
}) {
  const existing = visibleNotes(ledger, session, slot.id, now).find((note) => note.kind === kind);
  const [message, setMessage] = useState(existing?.text ?? '');
  const [failed, setFailed] = useState(false);
  const expires = existing?.expiresAt;
  const save = async (text: string) => {
    const editedAt = new Date();
    if (expires && Date.parse(expires) <= editedAt.getTime()) {
      close();
      return;
    }
    setFailed(false);
    if (await commit(writeNote(ledger, session, slot.id, kind, text, editedAt))) close();
    else setFailed(true);
  };

  return (
    <Modal visible animationType="slide" onRequestClose={close}>
      <SafeAreaView style={{ flex: 1, backgroundColor: color.background }}>
        <Page>
          <Title>{kind === 'temporary' ? 'Temporary note' : 'Permanent note'}</Title>
          <Copy>{slot.planned.name} · {session.name}</Copy>
          <Copy>{expires
            ? `Carries over until ${new Date(expires).toLocaleString()}.`
            : kind === 'temporary'
              ? `Carries over for seven days, until approximately ${new Date(noteExpiry(now)).toLocaleString()}.`
              : 'Carries over whenever you repeat this workout.'}</Copy>
          <TextInput accessibilityLabel="Note" multiline maxLength={500} value={message} onChangeText={setMessage}
            editable={!busy} placeholder="Rep range, load, or a substitute to remember"
            placeholderTextColor={color.secondary} style={[styles.input, { minHeight: 125, textAlignVertical: 'top' }]} />
          {failed && <Copy tone="negative">The note couldn’t be saved. Try again.</Copy>}
          <Button label="Save note" disabled={busy || !message.trim()} press={() => void save(message)} />
          {existing && <Button label="Remove note" kind="danger" disabled={busy} press={() => void save('')} />}
          <Button label="Cancel" kind="quiet" disabled={busy} press={close} />
        </Page>
      </SafeAreaView>
    </Modal>
  );
}

export function ActiveWorkout({ ledger, session, now, busy, commit, finish, back }: {
  ledger: Ledger;
  session: Session;
  now: Date;
  busy: boolean;
  commit: Commit;
  finish: () => void;
  back: () => void;
}) {
  const slot = session.slots[session.slotIndex];
  const [selected, setSelected] = useState<string | null>();
  const [editingNote, setEditingNote] = useState<{ kind: NoteKind; expiresAt?: string }>();
  const [dialog, setDialog] = useState<Dialog>();
  const activeSet = selected === undefined ? slot.sets.find((set) => set.status === 'pending')?.id : selected;
  const notes = visibleNotes(ledger, session, slot.id, now);
  const openNote = editingNote?.expiresAt && Date.parse(editingNote.expiresAt) <= now.getTime() ? undefined : editingNote;
  const canSubstitute = slot.sets.every((set) => set.status === 'pending');
  const alternate = slot.actual.id !== slot.planned.id;

  async function changeSlot(change: (slot: SessionSlot) => SessionSlot) {
    return commit({ ...ledger, active: updateSlot(session, slot.id, change) });
  }

  async function saveSet(set: WorkoutSet) {
    const saved = await changeSlot((current) => ({
      ...current, sets: current.sets.map((entry) => entry.id === set.id ? set : entry),
    }));
    if (saved) setSelected(undefined);
    return saved;
  }

  function chooseExercise() {
    const choices: readonly Exercise[] = alternate ? [slot.planned, ...slot.substitutions] : slot.substitutions;
    setDialog({
      title: 'Substitute exercise',
      message: 'Choose what you will perform in this session.',
      actions: choices.filter((exercise) => exercise.id !== slot.actual.id).map((exercise) => ({
        label: exercise.name, press: () => void changeSlot((current) => substitute(current, exercise)),
      })),
    });
  }

  function moveExercise(index: number) {
    void commit({ ...ledger, active: { ...session, slotIndex: index } });
  }

  return (
    <Page>
      <View style={styles.spread}>
        <Button label="Workouts" kind="quiet" press={back} disabled={busy} />
        <Copy>{session.name} · {session.slotIndex + 1} of {session.slots.length}</Copy>
      </View>
      <Title>{slot.actual.name}</Title>
      {alternate && <Copy>Substituted for {slot.planned.name}</Copy>}
      <View style={styles.row}>
        {canSubstitute && <Button label="Substitute" kind="quiet" press={chooseExercise} disabled={busy} />}
        {(['permanent', 'temporary'] as const).map((kind) => (
          <Button key={kind} kind="quiet" disabled={busy} press={() => setEditingNote({ kind, expiresAt: notes.find((note) => note.kind === kind)?.expiresAt })}
            label={`${notes.some((note) => note.kind === kind) ? 'Edit' : 'Add'} ${kind} note`} />
        ))}
      </View>
      {notes.map((note) => (
        <Card key={note.kind}>
            <Copy tone="accent">{note.expiresAt ? `Temporary note · expires ${new Date(note.expiresAt).toLocaleDateString()}` : 'Permanent note'}</Copy>
          <Copy tone="text">{note.text}</Copy>
        </Card>
      ))}
      {slot.sets.map((set) => {
        const previous = previousSet(ledger.history, session, slot, set);
        const previousLabel = previous
          ? `${previous.fallback ? 'Earlier substitute' : 'Previous'} · ${displayDate(previous.session.localDate)}${previous.session.demo ? ' · Sample' : ''}`
          : undefined;
        return (
          <Card key={set.id}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: activeSet === set.id, disabled: busy }} disabled={busy}
              onPress={() => setSelected(activeSet === set.id ? null : set.id)} style={[styles.spread, { minHeight: 44 }]}>
              <Copy tone="text" style={{ fontWeight: '700' }}>{setName(slot, set)}</Copy>
              <Copy tone={set.status === 'logged' ? 'positive' : 'secondary'}>{
                set.status === 'logged' ? setValue(set) : set.status === 'skipped' ? 'Skipped' : 'Open set'
              }</Copy>
            </Pressable>
            <Copy>{previous ? `${previousLabel} · ${setValue(previous.value)}` : 'No previous set'}</Copy>
            {activeSet === set.id && <SetEntry key={`${set.id}-${slot.actual.id}`} set={set} slot={slot} previous={previous?.value}
              disabled={busy} save={saveSet} skip={() => void saveSet({ id: set.id, kind: set.kind, status: 'skipped' })} />}
          </Card>
        );
      })}
      <Button label="Add working set" kind="quiet" disabled={busy} press={() => {
        const id = `${slot.id}-${slot.sets.length + 1}`;
        void changeSlot((current) => ({
          ...current, sets: [...current.sets, { id, kind: 'working', status: 'pending' }],
        })).then((saved) => { if (saved) setSelected(id); });
      }} />
      <View style={styles.row}>
        {session.slotIndex > 0 && <Button label="Previous exercise" kind="quiet" disabled={busy} press={() => moveExercise(session.slotIndex - 1)} />}
        {session.slotIndex + 1 < session.slots.length && <Button label="Next exercise" disabled={busy} press={() => moveExercise(session.slotIndex + 1)} />}
        <Button label="Finish workout" kind={session.slotIndex + 1 < session.slots.length ? 'quiet' : 'primary'}
          disabled={busy || loggedCount(session) === 0} press={finish} />
      </View>
      {openNote && <NoteEditor key={openNote.kind} kind={openNote.kind} ledger={ledger} session={session}
        slot={slot} now={now} busy={busy} commit={commit} close={() => setEditingNote(undefined)} />}
      {dialog && <ActionDialog dialog={dialog} close={() => setDialog(undefined)} />}
    </Page>
  );
}
