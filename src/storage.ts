import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { openDatabaseAsync } from 'expo-sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';
import { createDemoLedger } from './catalog';
import type { Ledger } from './workouts';

const keyName = 'olympus-workout-database-key-v1';
let opening: Promise<SQLiteDatabase> | undefined;

async function openEncryptedDatabase(): Promise<SQLiteDatabase> {
  const database = await openDatabaseAsync('olympus-local.db');
  try {
    const cipher = await database.getFirstAsync<{ cipher_version: string }>('PRAGMA cipher_version');
    if (!cipher?.cipher_version) {
      throw new Error('This prototype requires an Olympus development build with SQLCipher.');
    }

    let key = await SecureStore.getItemAsync(keyName);
    if (!key) {
      const bytes = await Crypto.getRandomBytesAsync(32);
      key = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
      await SecureStore.setItemAsync(keyName, key, {
        keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
      });
    }
    if (!/^[\da-f]{64}$/.test(key)) throw new Error('The saved database key is invalid.');

    await database.execAsync(`PRAGMA key = "x'${key}'";`);
    await database.execAsync(`
      CREATE TABLE IF NOT EXISTS ledger (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        data TEXT NOT NULL
      );
    `);
    return database;
  } catch (error) {
    await database.closeAsync();
    throw error;
  }
}

function connection(): Promise<SQLiteDatabase> {
  opening ??= openEncryptedDatabase().catch((error: unknown) => {
    opening = undefined;
    throw error;
  });
  return opening;
}

export async function readLedger(): Promise<Ledger> {
  const database = await connection();
  let row = await database.getFirstAsync<{ data: string }>('SELECT data FROM ledger WHERE id = 1');
  if (!row) {
    await database.runAsync('INSERT OR IGNORE INTO ledger (id, data) VALUES (1, ?)', JSON.stringify(createDemoLedger()));
    row = await database.getFirstAsync<{ data: string }>('SELECT data FROM ledger WHERE id = 1');
  }
  if (!row) throw new Error('Olympus could not initialize workout storage.');
  const ledger = JSON.parse(row.data) as Ledger;
  if (ledger.version !== 1 || !Array.isArray(ledger.history) || !ledger.notes) {
    throw new Error('This version of Olympus cannot read the saved workout data.');
  }
  return ledger;
}

export async function saveLedger(ledger: Ledger): Promise<void> {
  const database = await connection();
  await database.runAsync('UPDATE ledger SET data = ? WHERE id = 1', JSON.stringify(ledger));
}
