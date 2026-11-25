import { useLiveQuery } from 'dexie-react-hooks';
import { db, stamp } from './db';
import type { HistoryEntry } from './types';

const MAX_ENTRIES = 30;

export async function recordVisit(bookId: number, chapter: number): Promise<void> {
  await db.transaction('rw', db.history, async () => {
    await db.history.put({ id: `${bookId}.${chapter}`, bookId, chapter, visitedAt: stamp() });
    const count = await db.history.count();
    if (count > MAX_ENTRIES) {
      const oldest = await db.history.orderBy('visitedAt').limit(count - MAX_ENTRIES).primaryKeys();
      await db.history.bulkDelete(oldest);
    }
  });
}

export async function recentVisits(limit: number): Promise<HistoryEntry[]> {
  return db.history.orderBy('visitedAt').reverse().limit(limit).toArray();
}

export function useRecentVisits(limit: number): HistoryEntry[] {
  return useLiveQuery(() => recentVisits(limit), [limit]) ?? [];
}
