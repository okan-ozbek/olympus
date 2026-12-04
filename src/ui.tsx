import type { PropsWithChildren, ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { TextStyle } from 'react-native';

export const color = {
  background: '#121211', panel: '#1D1D1A', raised: '#282723', border: '#3B3830',
  text: '#F6F2E8', secondary: '#BEB8AA', accent: '#F7C675', onAccent: '#231807',
  positive: '#BAE2A3', negative: '#FFAC96',
};

export function Page({ children }: PropsWithChildren) {
  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.page}>
      {children}
    </ScrollView>
  );
}

export function Copy({ children, tone = 'secondary', style }: PropsWithChildren<{
  tone?: 'secondary' | 'text' | 'accent' | 'positive' | 'negative';
  style?: TextStyle;
}>) {
  return <Text style={[styles.copy, { color: color[tone] }, style]}>{children}</Text>;
}

export function Title({ children, small }: PropsWithChildren<{ small?: boolean }>) {
  return <Text accessibilityRole="header" style={small ? styles.sectionTitle : styles.title}>{children}</Text>;
}

export function Card({ children }: PropsWithChildren) {
  return <View style={styles.card}>{children}</View>;
}

export function Button({ label, press, disabled, kind = 'primary' }: {
  label: string;
  press: () => void;
  disabled?: boolean;
  kind?: 'primary' | 'quiet' | 'danger';
}) {
  return (
    <Pressable
      accessibilityRole="button" accessibilityState={{ disabled: Boolean(disabled) }}
      disabled={disabled} onPress={press}
      style={({ pressed }) => [styles.button, kind === 'primary' && styles.buttonPrimary, (pressed || disabled) && styles.dim]}
    >
      <Text style={[styles.buttonLabel, kind === 'primary' && styles.onAccent, kind === 'danger' && styles.danger]}>{label}</Text>
    </Pressable>
  );
}

export type Dialog = {
  title: string;
  message: string;
  actions: { label: string; press: () => void; danger?: boolean }[];
  cancel?: string;
};

export function ActionDialog({ dialog, close }: { dialog: Dialog; close: () => void }) {
  return (
    <Modal transparent animationType="fade" onRequestClose={close}>
      <View style={styles.dialogBackdrop}>
        <View accessibilityViewIsModal style={styles.dialog}>
          <Card>
            <Title small>{dialog.title}</Title>
            <Copy>{dialog.message}</Copy>
            {dialog.actions.map(({ label, press, danger }) => (
              <Button key={label} label={label} kind={danger ? 'danger' : 'primary'} press={() => {
                close();
                press();
              }} />
            ))}
            <Button label={dialog.cancel ?? 'Cancel'} kind="quiet" press={close} />
          </Card>
        </View>
      </View>
    </Modal>
  );
}

export function InteractiveCard({ children, press, label, disabled, featured }: {
  children: ReactNode;
  press: () => void;
  label: string;
  disabled?: boolean;
  featured?: boolean;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: Boolean(disabled) }}
      onPress={press} disabled={disabled}
      style={({ pressed }) => [styles.card, featured && styles.featured, (pressed || disabled) && styles.dim]}>
      {children}
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: 650, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, gap: 16 },
  title: { color: color.text, fontSize: 36, fontWeight: '800', letterSpacing: -1.3 },
  sectionTitle: { color: color.text, fontSize: 20, lineHeight: 26, fontWeight: '700' },
  copy: { fontSize: 15, lineHeight: 22 },
  card: { padding: 16, gap: 9, backgroundColor: color.panel, borderRadius: 16, borderWidth: 1, borderColor: color.border },
  featured: { backgroundColor: '#292217', borderColor: '#886334' },
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  spread: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  stack: { gap: 12 },
  button: { minHeight: 46, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, backgroundColor: color.raised },
  buttonPrimary: { backgroundColor: color.accent },
  buttonLabel: { color: color.text, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  onAccent: { color: color.onAccent },
  danger: { color: color.negative },
  dim: { opacity: 0.6 },
  input: { color: color.text, backgroundColor: color.background, borderWidth: 1, borderColor: color.border, borderRadius: 9, paddingHorizontal: 12, paddingVertical: 10, minHeight: 48, fontSize: 17 },
  dialogBackdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 22, backgroundColor: '#0009' },
  dialog: { width: '100%', maxWidth: 420 },
});

export function displayDate(localDate: string): string {
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${localDate}T00:00:00Z`));
}
