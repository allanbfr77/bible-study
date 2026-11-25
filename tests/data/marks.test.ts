import 'fake-indexeddb/auto';
import { forgetBible } from '../../src/bible/store';
import { db, resetUserData } from '../../src/data/db';
import { clearHighlight, getChapterMarks, setHighlight, toggleFavorite } from '../../src/data/marks';

const v = (verse: number) => ({ bookId: 12, chapter: 5, verse });

beforeEach(() => resetUserData());

describe('highlights', () => {
  it('stores a color per verse', async () => {
    await setHighlight([v(1), v(2)], 'amarelo');
    const { highlights } = await getChapterMarks(12, 5);
    expect([...highlights]).toEqual([
      [1, 'amarelo'],
      [2, 'amarelo'],
    ]);
  });

  it('replaces the color keeping the deterministic id', async () => {
    await setHighlight([v(1)], 'amarelo');
    await setHighlight([v(1)], 'verde');
    expect(await db.highlights.count()).toBe(1);
    expect((await db.highlights.get('hl:12.5.1'))?.color).toBe('verde');
  });

  it('clears by soft delete with a newer updatedAt', async () => {
    await setHighlight([v(1)], 'azul');
    const before = (await db.highlights.get('hl:12.5.1'))!.updatedAt;
    await new Promise((r) => setTimeout(r, 2));
    await clearHighlight([v(1)]);
    const rec = (await db.highlights.get('hl:12.5.1'))!;
    expect(rec.deleted).toBe(1);
    expect(rec.updatedAt).toBeGreaterThan(before);
    expect((await getChapterMarks(12, 5)).highlights.size).toBe(0);
  });

  it('re-highlighting a cleared verse restores it', async () => {
    await setHighlight([v(1)], 'azul');
    await clearHighlight([v(1)]);
    await setHighlight([v(1)], 'rosa');
    expect((await db.highlights.get('hl:12.5.1'))?.deleted).toBe(0);
    expect((await getChapterMarks(12, 5)).highlights.get(1)).toBe('rosa');
  });
});

describe('favorites', () => {
  it('favorites all when some are not favorite, then unfavorites all', async () => {
    await toggleFavorite([v(1)]);
    await toggleFavorite([v(1), v(2)]);
    expect([...(await getChapterMarks(12, 5)).favorites].sort()).toEqual([1, 2]);
    await toggleFavorite([v(1), v(2)]);
    expect((await getChapterMarks(12, 5)).favorites.size).toBe(0);
  });
});

describe('independence from the Bible cache', () => {
  it('keeps personal data after forgetBible()', async () => {
    await setHighlight([v(3)], 'roxo');
    await forgetBible();
    expect((await getChapterMarks(12, 5)).highlights.get(3)).toBe('roxo');
  });
});
