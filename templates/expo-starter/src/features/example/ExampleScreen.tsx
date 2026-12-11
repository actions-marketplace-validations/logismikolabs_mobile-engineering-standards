import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { addNote, listNotes, type Note } from '../../core/db';
import { toAppError, type AppError } from '../../core/errors';
import { logger } from '../../core/logger';
import { secure } from '../../core/secure';
import { storage } from '../../core/storage';
import { EmptyState, ErrorState, LoadingState } from '../../ui/StateViews';

// Starter sample screen exercising the core layers: SQLite notes, secure
// storage demo value, plain storage demo value, and the shared UI states.
// Replace with feature screens; keep this pattern (load in effect with
// cancellation flag, explicit states, accessible controls).
export function ExampleScreen() {
  const [notes, setNotes] = useState<Note[] | null>(null);
  const [error, setError] = useState<AppError | null>(null);
  const [channel, setChannel] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const [rows, secureValue, plainValue] = await Promise.all([
        listNotes(),
        secure.get('demo-token'),
        storage.get<string>('demo-channel'),
      ]);
      setNotes(rows);
      setChannel(plainValue ?? secureValue ?? null);
      logger.info('example screen loaded', { count: rows.length });
    } catch (e) {
      setError(toAppError(e));
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const rows = await listNotes();
        if (!cancelled) setNotes(rows);
      } catch (e) {
        if (!cancelled) setError(toAppError(e));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const onAdd = useCallback(async () => {
    try {
      await addNote(`Note ${new Date().toLocaleTimeString()}`);
      await secure.set('demo-token', 'sample-token-value');
      await storage.set('demo-channel', 'production');
      await load();
    } catch (e) {
      setError(toAppError(e));
    }
  }, [load]);

  if (error) return <ErrorState message={error.userMessage} onRetry={load} />;
  if (notes === null) return <LoadingState label="Loading your notes…" />;

  return (
    <ScrollView contentContainerStyle={styles.wrap}>
      <Text style={styles.heading}>Starter screen</Text>
      <Text style={styles.sub}>
        SQLite notes, secure storage, and shared states, wired end to end.
        {channel ? ` Stored channel: ${channel}.` : ''}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add a sample note"
        onPress={onAdd}
        style={styles.button}
      >
        <Text style={styles.buttonText}>Add a sample note</Text>
      </Pressable>
      {notes.length === 0 ? (
        <EmptyState title="No notes yet" body="Add your first sample note to see it stored in SQLite." />
      ) : (
        <View style={styles.list}>
          {notes.map((n) => (
            <Text key={n.id} accessibilityLabel={`Note ${n.title}`} style={styles.note}>
              {n.title}
            </Text>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexGrow: 1, padding: 24, gap: 16 },
  heading: { fontSize: 24, fontWeight: '700' },
  sub: { fontSize: 15 },
  button: {
    alignSelf: 'flex-start',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#0f766e',
  },
  buttonText: { color: '#ffffff', fontSize: 16, fontWeight: '600' },
  list: { gap: 8 },
  note: { fontSize: 16, paddingVertical: 6 },
});
