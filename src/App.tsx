import { randomUUID } from 'expo-crypto';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, BackHandler, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ActiveWorkout } from './ActiveWorkout';
import { workouts } from './catalog';
import { History, Profile, Summary, WorkoutList } from './Overview';
import { readLedger, saveLedger } from './storage';
import { ActionDialog, Button, color, Copy, Page, Title } from './ui';
import type { Dialog } from './ui';
import { finishSession, startSession } from './workouts';
import type { Ledger, Workout } from './workouts';

const tabs = ['Workouts', 'History', 'Profile'] as const;
type Tab = typeof tabs[number];
type Screen = { kind: 'tab'; tab: Tab } | { kind: 'active' } | { kind: 'summary'; id: string; fresh: boolean };

function Tracker() {
  const [ledger, setLedger] = useState<Ledger>();
  const [screen, setScreen] = useState<Screen>({ kind: 'tab', tab: 'Workouts' });
  const [loadError, setLoadError] = useState<string>();
  const [writeError, setWriteError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<Dialog>();
  const committing = useRef(false);
  const [now, setNow] = useState(() => new Date());

  const load = useCallback(async () => {
    setLoadError(undefined);
    try {
      setLedger(await readLedger());
    } catch (error) {
      setLoadError(error instanceof Error && error.message.includes('requires an Olympus development build')
        ? error.message
        : 'Olympus could not open your saved workouts.');
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(new Date());
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!ledger) return;
    const expires = Object.values(ledger.notes)
      .map((notes) => Date.parse(notes.temporary?.expiresAt ?? ''))
      .filter((timestamp) => timestamp > now.getTime())
      .sort((a, b) => a - b)[0];
    if (expires === undefined) return;
    const timer = setTimeout(() => setNow(new Date()), Math.min(2_147_483_647, Math.max(0, expires - Date.now())));
    return () => clearTimeout(timer);
  }, [ledger, now]);

  const goTo = useCallback((tab: Tab) => setScreen({ kind: 'tab', tab }), []);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (committing.current) return true;
      if (screen.kind === 'tab' && screen.tab === 'Workouts') return false;
      goTo(screen.kind === 'summary' && !screen.fresh ? 'History' : 'Workouts');
      return true;
    });
    return () => subscription.remove();
  }, [goTo, screen]);

  async function commit(next: Ledger): Promise<boolean> {
    if (committing.current) return false;
    committing.current = true;
    setBusy(true);
    setWriteError(false);
    try {
      await saveLedger(next);
      setLedger(next);
      setNow(new Date());
      return true;
    } catch {
      setWriteError(true);
      return false;
    } finally {
      committing.current = false;
      setBusy(false);
    }
  }

  if (!ledger) {
    return (
      <Page>
        <Title>Olympus</Title>
        <Copy>{loadError ?? 'Opening your workouts…'}</Copy>
        {loadError && <Button label="Try again" press={() => void load()} />}
      </Page>
    );
  }

  const current = ledger;
  async function begin(workout: Workout) {
    if (!current.active && await commit({ ...current, active: startSession(workout, randomUUID(), new Date()) })) {
      setScreen({ kind: 'active' });
    }
  }

  function discard() {
    setDialog({
      title: 'Discard this workout?',
      message: 'The sets logged in this workout will be removed.',
      actions: [{ label: 'Discard workout', danger: true, press: () => void commit({ ...current, active: null }) }],
      cancel: 'Keep workout',
    });
  }

  function finish() {
    const active = current.active;
    if (!active) return;
    const save = async () => {
      const next = finishSession(current, new Date());
      if (next !== current && await commit(next)) setScreen({ kind: 'summary', id: active.id, fresh: true });
    };
    if (active.slots.some((slot) => slot.sets.some((set) => set.status === 'pending'))) {
      setDialog({
        title: 'Finish workout?',
        message: 'There are still unlogged sets in this workout.',
        actions: [{ label: 'Finish workout', press: () => void save() }],
        cancel: 'Keep logging',
      });
    } else {
      void save();
    }
  }

  const summary = screen.kind === 'summary' ? ledger.history.find((entry) => entry.id === screen.id) : undefined;

  return (
    <>
      <View style={appStyles.header}>
        <View style={appStyles.mark} accessible={false} />
        <Text style={appStyles.brand}>OLYMPUS</Text>
        {Platform.OS === 'web' && <Copy>Browser preview · Reload resets changes</Copy>}
      </View>
      {writeError && <View style={appStyles.error}><Copy tone="negative">Changes couldn’t be saved. Try the action again.</Copy></View>}
      {screen.kind === 'active' && ledger.active && <ActiveWorkout key={`${ledger.active.id}-${ledger.active.slotIndex}`}
        ledger={ledger} session={ledger.active} now={now} busy={busy} commit={commit} finish={finish} back={() => goTo('Workouts')} />}
      {screen.kind === 'summary' && summary && <Summary session={summary} history={ledger.history} fresh={screen.fresh}
        back={() => goTo(screen.fresh ? 'Workouts' : 'History')} />}
      {screen.kind === 'tab' && <>
        {screen.tab === 'Workouts' && <WorkoutList workouts={workouts} ledger={ledger} busy={busy} start={(workout) => void begin(workout)}
          resume={() => setScreen({ kind: 'active' })} discard={discard} />}
        {screen.tab === 'History' && <History history={ledger.history} open={(session) => setScreen({ kind: 'summary', id: session.id, fresh: false })} />}
        {screen.tab === 'Profile' && <Profile history={ledger.history} />}
        <View style={appStyles.tabs}>
          {tabs.map((tab) => <Pressable key={tab} accessibilityRole="tab" accessibilityState={{ selected: screen.tab === tab, disabled: busy }}
            disabled={busy} onPress={() => goTo(tab)} style={[appStyles.tab, screen.tab === tab && appStyles.selectedTab]}>
            <Text style={[appStyles.tabLabel, screen.tab === tab && appStyles.selectedLabel]}>{tab}</Text>
          </Pressable>)}
        </View>
      </>}
      {dialog && <ActionDialog dialog={dialog} close={() => setDialog(undefined)} />}
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <SafeAreaView style={appStyles.root}>
        <StatusBar style="light" />
        <KeyboardAvoidingView style={appStyles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Tracker />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const appStyles = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.background },
  header: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10, paddingHorizontal: 24, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: color.border },
  mark: { width: 10, height: 10, backgroundColor: color.accent, transform: [{ rotate: '45deg' }] },
  brand: { color: color.accent, fontSize: 13, fontWeight: '800', letterSpacing: 2.8 },
  error: { paddingHorizontal: 20, paddingVertical: 8, backgroundColor: color.panel },
  tabs: { flexDirection: 'row', gap: 4, padding: 8, borderTopWidth: 1, borderTopColor: color.border, width: '100%', maxWidth: 650, alignSelf: 'center' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 48, borderRadius: 9, paddingVertical: 8 },
  selectedTab: { backgroundColor: color.raised },
  tabLabel: { textAlign: 'center', color: color.secondary, fontSize: 14, fontWeight: '600' },
  selectedLabel: { color: color.accent },
});
