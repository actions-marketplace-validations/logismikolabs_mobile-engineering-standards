// SQLite example: one open path, numbered migrations, indexed queries.
// Grow from here; keep every schema change as a new migration step.
import * as SQLite from 'expo-sqlite';

export interface Note {
  id: number;
  title: string;
  created_at: string;
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  const version = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = version?.user_version ?? 0;
  if (current < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      CREATE INDEX IF NOT EXISTS idx_notes_created ON notes(created_at DESC);
    `);
    await db.execAsync('PRAGMA user_version = 1');
  }
}

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync('app.db').then(async (db) => {
      await migrate(db);
      return db;
    });
  }
  return dbPromise;
}

export async function listNotes(limit = 50): Promise<Note[]> {
  const db = await getDb();
  return db.getAllAsync<Note>('SELECT id, title, created_at FROM notes ORDER BY created_at DESC LIMIT ?', limit);
}

export async function addNote(title: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('INSERT INTO notes (title) VALUES (?)', title.trim());
}
