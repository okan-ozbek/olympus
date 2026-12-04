import { View } from 'react-native';
import { setName, setValue } from './ActiveWorkout';
import { Button, Card, Copy, displayDate, InteractiveCard, Page, styles, Title } from './ui';
import { compareSet, comparisonBaseline, loggedCount } from './workouts';
import type { Ledger, Session, Workout } from './workouts';

export function WorkoutList({ workouts, ledger, busy, start, resume, discard }: {
  workouts: readonly Workout[];
  ledger: Ledger;
  busy: boolean;
  start: (workout: Workout) => void;
  resume: () => void;
  discard: () => void;
}) {
  return (
    <Page>
      <Title>Workouts</Title>
      {ledger.active && <View style={styles.stack}>
        <InteractiveCard featured label={`Resume ${ledger.active.name}`} press={resume} disabled={busy}>
          <Copy tone="accent">In progress</Copy>
          <Title small>{ledger.active.name}</Title>
          <View style={styles.spread}>
            <Copy>{loggedCount(ledger.active)} sets saved</Copy>
            <Copy tone="accent" style={{ fontWeight: '700' }}>Resume →</Copy>
          </View>
        </InteractiveCard>
        <Button label="Discard active workout" kind="quiet" disabled={busy} press={discard} />
      </View>}
      {workouts.map((workout, index) => (
        <InteractiveCard key={workout.id} label={`Start ${workout.name}, ${workout.slots.length} exercises`}
          press={() => start(workout)} disabled={busy || Boolean(ledger.active)} featured={index === 0 && !ledger.active}>
          <Title small>{workout.name}</Title>
          <Copy>{workout.focus}</Copy>
          <View style={styles.spread}>
            <Copy>{workout.slots.length} exercises · {workout.slots.reduce((total, slot) => total + slot.sets.length, 0)} sets</Copy>
            <Copy tone="accent" style={{ fontWeight: '700' }}>Start →</Copy>
          </View>
        </InteractiveCard>
      ))}
    </Page>
  );
}

export function History({ history, open }: { history: Session[]; open: (session: Session) => void }) {
  return (
    <Page>
      <Title>History</Title>
      {history.length === 0 && <Copy>Your finished workouts will appear here.</Copy>}
      {history.map((session) => (
        <InteractiveCard key={session.id} label={`View ${session.name}, ${displayDate(session.localDate)}${session.demo ? ', sample' : ''}`}
          press={() => open(session)}>
          <View style={styles.spread}>
            <Title small>{session.name}</Title>
            <Copy tone="accent">View →</Copy>
          </View>
          <Copy>{displayDate(session.localDate)} · {loggedCount(session)} logged sets{session.demo ? ' · Sample' : ''}</Copy>
        </InteractiveCard>
      ))}
    </Page>
  );
}

export function Profile({ history }: { history: Session[] }) {
  const completed = history.filter((session) => !session.demo);
  return (
    <Page>
      <Title>Profile</Title>
      <Card>
        <Title small>Training record</Title>
        <Copy tone="text">{completed.length} workouts finished</Copy>
        <Copy>{completed.reduce((total, session) => total + loggedCount(session), 0)} sets logged</Copy>
      </Card>
      <Card>
        <Title small>Strength rank</Title>
        <Copy>Strength ranks will appear here when benchmark scoring is available.</Copy>
      </Card>
    </Page>
  );
}

export function Summary({ session, history, back, fresh }: {
  session: Session;
  history: Session[];
  back: () => void;
  fresh: boolean;
}) {
  const baseline = comparisonBaseline(history, session);
  const prior = baseline?.session;
  const workingSets = session.slots.flatMap((slot) => slot.sets.filter((set) => set.status === 'logged' && set.kind === 'working'));
  const comparable = session.slots.reduce((count, slot) => count + slot.sets.filter((set) => (
    set.status === 'logged' && set.kind === 'working' && compareSet(slot, set, prior)
  )).length, 0);

  return (
    <Page>
      <Button kind="quiet" label={fresh ? 'Back to workouts' : 'Back to history'} press={back} />
      <Title>{fresh ? 'Workout complete' : session.name}</Title>
      <Copy>{fresh ? `${session.name} · ` : ''}{displayDate(session.localDate)} · {loggedCount(session)} logged sets{session.demo ? ' · Sample' : ''}</Copy>
      <Card>
        <Title small>{baseline?.lastWeek ? 'Compared with last week' : 'Weekly comparison'}</Title>
        <Copy>{prior
          ? `${baseline.lastWeek ? 'Reference' : 'No workout last week. Earlier reference'} · ${displayDate(prior.localDate)}${prior.demo ? ' · Sample' : ''}`
          : 'No earlier completed session from a previous week is available for this workout.'}</Copy>
        {prior && <Copy tone="text">{comparable} of {workingSets.length} logged working sets matched</Copy>}
      </Card>
      {session.slots.map((slot) => (
        <Card key={slot.id}>
          <Title small>{slot.actual.name}</Title>
          {slot.actual.id !== slot.planned.id && <Copy>Substituted for {slot.planned.name}</Copy>}
          {slot.sets.map((set) => {
            if (set.status !== 'logged') {
              return <Copy key={set.id}>{setName(slot, set)} · {set.status === 'skipped' ? 'Skipped' : 'Unlogged'}</Copy>;
            }
            const comparison = set.kind === 'working' ? compareSet(slot, set, prior) : undefined;
            let change: string | undefined;
            let tone: 'secondary' | 'positive' | 'negative' = 'secondary';
            if (comparison) {
              const { loadDifference, repsDifference, sameLoad } = comparison;
              const delta = sameLoad ? repsDifference : repsDifference === 0 ? loadDifference : undefined;
              if (delta !== undefined) {
                tone = delta > 0 ? 'positive' : delta < 0 ? 'negative' : 'secondary';
                change = delta === 0 ? 'Same reps and weight' : `${delta > 0 ? '+' : ''}${delta} ${sameLoad ? 'reps' : set.unit}`;
              }
              change ??= 'Reps and weight changed';
            }
            return (
              <View key={set.id} style={{ gap: 2 }}>
                <Copy tone="text">{setName(slot, set)} · {setValue(set)}</Copy>
                {comparison && <Copy tone={tone}>{change} · Previous {setValue(comparison.previous)}</Copy>}
                {!comparison && prior && set.kind === 'working' && <Copy>No matching set</Copy>}
              </View>
            );
          })}
        </Card>
      ))}
    </Page>
  );
}
