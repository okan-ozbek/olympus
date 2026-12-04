import { createDemoLedger } from './catalog';
import type { Ledger } from './workouts';

let ledger: Ledger | undefined;

export async function readLedger(): Promise<Ledger> {
  return ledger ??= createDemoLedger();
}

export async function saveLedger(next: Ledger): Promise<void> {
  ledger = next;
}
