import { useLiveQuery } from 'dexie-react-hooks';
import { byCanon, db, stamp } from './db';
import type { Favorite, Highlight, HighlightColor, VerseKey } from './types';

const hlId = (v: VerseKey) => `hl:${v.bookId}.${v.chapter}.${v.verse}`;
const favId = (v: VerseKey) => `fav:${v.bookId}.${v.chapter}.${v.verse}`;
const key = (v: VerseKey) => ({ bookId: v.bookId, chapter: v.chapter, verse: v.verse });

export async function setHighlight(verses: VerseKey[], color: HighlightColor): Promise<void> {
  const updatedAt = stamp();
  await db.highlights.bulkPut(verses.map((v) => ({ id: hlId(v), ...key(v), color, updatedAt, deleted: 0 as const })));
}

export async function clearHighlight(verses: VerseKey[]): Promise<void> {
  const updatedAt = stamp();
  await db.transaction('rw', db.highlights, async () => {
    for (const v of verses) {
      const existing = await db.highlights.get(hlId(v));
      if (existing && !existing.deleted) await db.highlights.put({ ...existing, deleted: 1, updatedAt });
    }
  });
}

export async function toggleFavorite(verses: VerseKey[]): Promise<void> {
  const updatedAt = stamp();
  await db.transaction('rw', db.favorites, async () => {
    const current = await db.favorites.bulkGet(verses.map(favId));
    const allFav = current.every((f) => f && !f.deleted);
    const deleted = (allFav ? 1 : 0) as 0 | 1;
    await db.favorites.bulkPut(verses.map((v) => ({ id: favId(v), ...key(v), updatedAt, deleted })));
  });
}

export interface ChapterMarks {
  highlights: Map<number, HighlightColor>;
  favorites: Set<number>;
}

export async function getChapterMarks(bookId: number, chapter: number): Promise<ChapterMarks> {
  const [hl, fav] = await Promise.all([
    db.highlights.where('[bookId+chapter]').equals([bookId, chapter]).toArray(),
    db.favorites.where('[bookId+chapter]').equals([bookId, chapter]).toArray(),
  ]);
  return {
    highlights: new Map(
      hl
        .filter((h) => !h.deleted)
        .sort((a, b) => a.verse - b.verse)
        .map((h) => [h.verse, h.color]),
    ),
    favorites: new Set(fav.filter((f) => !f.deleted).map((f) => f.verse)),
  };
}

const EMPTY: ChapterMarks = { highlights: new Map(), favorites: new Set() };

export function useChapterMarks(bookId: number, chapter: number): ChapterMarks {
  return useLiveQuery(() => getChapterMarks(bookId, chapter), [bookId, chapter]) ?? EMPTY;
}

export function useAllHighlights(): Highlight[] {
  return (
    useLiveQuery(async () =>
      (await db.highlights.toArray()).filter((h) => !h.deleted).sort(byCanon<Highlight>((h) => h.verse)),
    ) ?? []
  );
}

export function useAllFavorites(): Favorite[] {
  return (
    useLiveQuery(async () =>
      (await db.favorites.toArray()).filter((f) => !f.deleted).sort(byCanon<Favorite>((f) => f.verse)),
    ) ?? []
  );
}
