import 'fake-indexeddb/auto';
import { db, resetUserData } from '../../src/data/db';
import { recentVisits, recordVisit } from '../../src/data/history';
import {
  continuePosition,
  markAllBefore,
  readChaptersOf,
  readingStats,
  setChapterRead,
} from '../../src/data/reading';

beforeEach(() => resetUserData());

describe('chapter read state', () => {
  it('marks and unmarks with soft delete', async () => {
    await setChapterRead(12, 5, true);
    expect([...(await readChaptersOf(12))]).toEqual([5]);
    await setChapterRead(12, 5, false);
    expect((await db.readChapters.get('read:12.5'))?.deleted).toBe(1);
    expect((await readChaptersOf(12)).size).toBe(0);
  });

  it('does not duplicate when marked twice', async () => {
    await setChapterRead(12, 5, true);
    await setChapterRead(12, 5, true);
    expect((await readingStats()).read).toBe(1);
  });

  it('marks every chapter before 2 Reis 1 (313)', async () => {
    expect(await markAllBefore({ bookId: 12, chapter: 1 })).toBe(313);
    const stats = await readingStats();
    expect(stats.read).toBe(313);
    expect(stats.total).toBe(1189);
    expect(stats.byBook.get(11)).toBe(22);
    expect(stats.byBook.get(12) ?? 0).toBe(0);
  });
});

describe('continuePosition', () => {
  const readSet = (...ps: [number, number][]) => {
    const s = new Set(ps.map(([b, c]) => `${b}.${c}`));
    return (p: { bookId: number; chapter: number }) => s.has(`${p.bookId}.${p.chapter}`);
  };

  it('returns last when it is not read', () => {
    expect(continuePosition({ bookId: 12, chapter: 5 }, readSet())).toEqual({ bookId: 12, chapter: 5 });
  });
  it('goes to the next book after the last chapter', () => {
    expect(continuePosition({ bookId: 12, chapter: 25 }, readSet([12, 25]))).toEqual({ bookId: 13, chapter: 1 });
  });
  it('skips chapters already read', () => {
    expect(continuePosition({ bookId: 12, chapter: 1 }, readSet([12, 1], [12, 2]))).toEqual({ bookId: 12, chapter: 3 });
  });
  it('stays at Apocalipse 22 when it is read', () => {
    expect(continuePosition({ bookId: 66, chapter: 22 }, readSet([66, 22]))).toEqual({ bookId: 66, chapter: 22 });
  });
});

describe('history', () => {
  it('keeps the 30 most recent visits, newest first', async () => {
    for (let i = 1; i <= 35; i++) await recordVisit(19, i);
    const visits = await recentVisits(50);
    expect(visits).toHaveLength(30);
    expect(visits[0].chapter).toBe(35);
    expect(visits[29].chapter).toBe(6);
  });

  it('moves a revisited chapter to the top without duplicating', async () => {
    await recordVisit(1, 1);
    await recordVisit(1, 2);
    await recordVisit(1, 1);
    const visits = await recentVisits(10);
    expect(visits.map((v) => v.chapter)).toEqual([1, 2]);
  });
});
