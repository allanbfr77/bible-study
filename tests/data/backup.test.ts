import 'fake-indexeddb/auto';
import { backupFileName, exportData, importData, InvalidBackupError } from '../../src/data/backup';
import { db, resetUserData } from '../../src/data/db';
import { setHighlight, toggleFavorite } from '../../src/data/marks';
import { saveNote } from '../../src/data/notes';
import { setChapterRead } from '../../src/data/reading';

beforeEach(() => resetUserData());

async function seed() {
  await setHighlight([{ bookId: 12, chapter: 5, verse: 1 }], 'verde');
  await toggleFavorite([{ bookId: 43, chapter: 3, verse: 16 }]);
  await saveNote({ bookId: 12, chapter: 5, verseStart: 4, verseEnd: 7, text: 'Nota inventada' });
  await setChapterRead(12, 5, true);
  await setChapterRead(12, 4, true);
  await setChapterRead(12, 4, false); // excluído também vai no backup
}

const snapshot = async () => ({
  highlights: await db.highlights.toArray(),
  favorites: await db.favorites.toArray(),
  notes: await db.notes.toArray(),
  readChapters: await db.readChapters.toArray(),
});

describe('backup', () => {
  it('round-trips everything, including soft-deleted records', async () => {
    await seed();
    const before = await snapshot();
    const file = await exportData();
    expect(file.app).toBe('formacao-biblica');
    expect(file.version).toBe(1);
    expect(file.readChapters.some((r) => r.deleted === 1)).toBe(true);
    await resetUserData();
    const result = await importData(JSON.stringify(file));
    expect(result).toEqual({ added: 5, updated: 0, unchanged: 0 });
    expect(await snapshot()).toEqual(before);
  });

  it('merges by last write wins, in both directions', async () => {
    await seed();
    const file = await exportData();
    const newer = { ...file.notes[0], text: 'Versão mais nova', updatedAt: file.notes[0].updatedAt + 1000 };
    const older = { ...file.highlights[0], color: 'rosa' as const, updatedAt: file.highlights[0].updatedAt - 1000 };
    const result = await importData(JSON.stringify({ ...file, notes: [newer], highlights: [older] }));
    expect((await db.notes.get(newer.id))?.text).toBe('Versão mais nova');
    expect((await db.highlights.get(older.id))?.color).toBe('verde');
    expect(result).toEqual({ added: 0, updated: 1, unchanged: 4 });
  });

  it.each([
    ['broken JSON', '{quebrado'],
    ['another app', JSON.stringify({ app: 'outro', version: 1 })],
    ['unknown version', JSON.stringify({ app: 'formacao-biblica', version: 2 })],
    [
      'note without text',
      JSON.stringify({
        app: 'formacao-biblica',
        version: 1,
        exportedAt: '2026-11-25T00:00:00Z',
        highlights: [],
        favorites: [],
        readChapters: [],
        notes: [{ id: 'x', bookId: 1, chapter: 1, verseStart: 1, verseEnd: 1, createdAt: 1, updatedAt: 1, deleted: 0 }],
      }),
    ],
  ])('rejects %s without changing anything', async (_label, json) => {
    await seed();
    const before = await snapshot();
    await expect(importData(json)).rejects.toBeInstanceOf(InvalidBackupError);
    expect(await snapshot()).toEqual(before);
  });

  it('names the file by date', () => {
    expect(backupFileName(new Date(2026, 10, 25))).toBe('formacao-biblica-2026-11-25.json');
  });
});
