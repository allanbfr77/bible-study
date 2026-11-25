import { useLiveQuery } from 'dexie-react-hooks';
import { BOOKS } from '../bible/books';
import { nextChapter } from '../bible/navigation';
import type { Position } from '../ui/lastPosition';
import { db, stamp } from './db';
import type { ReadChapter } from './types';

export const TOTAL_CHAPTERS = 1189;
const readId = (bookId: number, chapter: number) => `read:${bookId}.${chapter}`;

export async function setChapterRead(bookId: number, chapter: number, read: boolean): Promise<void> {
  const id = readId(bookId, chapter);
  const existing = await db.readChapters.get(id);
  const deleted = (read ? 0 : 1) as 0 | 1;
  if (existing?.deleted === deleted || (!existing && !read)) return;
  await db.readChapters.put({ id, bookId, chapter, updatedAt: stamp(), deleted });
}

/** Marca como lidos todos os capítulos anteriores a `pos` (ordem canônica). Devolve quantos. */
export async function markAllBefore(pos: Position): Promise<number> {
  const updatedAt = stamp();
  const records: ReadChapter[] = [];
  for (const b of BOOKS) {
    for (let c = 1; c <= b.chapterCount; c++) {
      if (b.id > pos.bookId || (b.id === pos.bookId && c >= pos.chapter)) break;
      records.push({ id: readId(b.id, c), bookId: b.id, chapter: c, updatedAt, deleted: 0 });
    }
    if (b.id >= pos.bookId) break;
  }
  await db.readChapters.bulkPut(records);
  return records.length;
}

export interface ReadingStats {
  read: number;
  total: typeof TOTAL_CHAPTERS;
  byBook: Map<number, number>;
}

export async function readingStats(): Promise<ReadingStats> {
  const byBook = new Map<number, number>();
  let read = 0;
  for (const r of await db.readChapters.toArray()) {
    if (r.deleted) continue;
    read++;
    byBook.set(r.bookId, (byBook.get(r.bookId) ?? 0) + 1);
  }
  return { read, total: TOTAL_CHAPTERS, byBook };
}

export async function readChaptersOf(bookId: number): Promise<Set<number>> {
  const rows = await db.readChapters.where('bookId').equals(bookId).toArray();
  return new Set(rows.filter((r) => !r.deleted).map((r) => r.chapter));
}

/** Onde continuar: o último capítulo aberto, ou — se ele já foi lido — o próximo ainda não lido. */
export function continuePosition(last: Position, isRead: (p: Position) => boolean): Position {
  if (!isRead(last)) return last;
  let p: Position | null = nextChapter(last);
  while (p && isRead(p)) p = nextChapter(p);
  return p ?? last;
}

export async function readSet(): Promise<Set<string>> {
  const rows = await db.readChapters.toArray();
  return new Set(rows.filter((r) => !r.deleted).map((r) => `${r.bookId}.${r.chapter}`));
}

export function useReadSet(): Set<string> | undefined {
  return useLiveQuery(readSet);
}

export function useReadingStats(): ReadingStats | undefined {
  return useLiveQuery(readingStats);
}

export function useIsChapterRead(bookId: number, chapter: number): boolean {
  return (
    useLiveQuery(async () => {
      const r = await db.readChapters.get(readId(bookId, chapter));
      return !!r && !r.deleted;
    }, [bookId, chapter]) ?? false
  );
}

export function useReadChaptersOf(bookId: number | null): Set<number> {
  return useLiveQuery(async () => (bookId ? readChaptersOf(bookId) : new Set<number>()), [bookId]) ?? new Set();
}

export async function markBookRead(bookId: number): Promise<void> {
  const book = BOOKS[bookId - 1];
  if (!book) return;
  const updatedAt = stamp();
  await db.readChapters.bulkPut(
    Array.from({ length: book.chapterCount }, (_, i) => ({
      id: readId(bookId, i + 1),
      bookId,
      chapter: i + 1,
      updatedAt,
      deleted: 0 as const,
    })),
  );
}

/** "313 de 1.189 capítulos (26%)" — porcentagem arredondada para baixo. */
export function progressLabel(read: number): string {
  const pct = Math.floor((read / TOTAL_CHAPTERS) * 100);
  return `${read.toLocaleString('pt-BR')} de ${TOTAL_CHAPTERS.toLocaleString('pt-BR')} capítulos (${pct}%)`;
}
