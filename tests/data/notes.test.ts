import 'fake-indexeddb/auto';
import { db, resetUserData } from '../../src/data/db';
import { deleteNote, listNotes, notesForChapter, saveNote, searchNotes } from '../../src/data/notes';

const base = { bookId: 12, chapter: 5, verseStart: 1, verseEnd: 1 };

beforeEach(() => resetUserData());

describe('notes', () => {
  it('creates a note with uuid, timestamps and deleted=0', async () => {
    const n = (await saveNote({ ...base, text: 'Primeira' }))!;
    expect(n.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(n.createdAt).toBe(n.updatedAt);
    expect(n.deleted).toBe(0);
  });

  it('edits keeping createdAt and bumping updatedAt', async () => {
    const n = (await saveNote({ ...base, text: 'Primeira' }))!;
    const e = (await saveNote({ ...base, id: n.id, text: 'Editada' }))!;
    expect(e.createdAt).toBe(n.createdAt);
    expect(e.updatedAt).toBeGreaterThan(n.updatedAt);
    expect(e.text).toBe('Editada');
    expect(await db.notes.count()).toBe(1);
  });

  it('does not save an empty note', async () => {
    expect(await saveNote({ ...base, text: '   ' })).toBeNull();
    expect(await db.notes.count()).toBe(0);
  });

  it('saving an existing note as empty deletes it', async () => {
    const n = (await saveNote({ ...base, text: 'Algo' }))!;
    expect(await saveNote({ ...base, id: n.id, text: '' })).toBeNull();
    expect((await db.notes.get(n.id))?.deleted).toBe(1);
    expect(await listNotes()).toEqual([]);
  });

  it('trims the text', async () => {
    expect((await saveNote({ ...base, text: '  espaços  ' }))!.text).toBe('espaços');
  });

  it('lists passage notes per chapter and in canonical order', async () => {
    await saveNote({ bookId: 43, chapter: 1, verseStart: 1, verseEnd: 1, text: 'João' });
    await saveNote({ ...base, verseStart: 4, verseEnd: 7, text: 'Trecho' });
    await saveNote({ ...base, verseStart: 2, verseEnd: 2, text: 'Antes' });
    expect((await notesForChapter(12, 5)).map((n) => n.text)).toEqual(['Antes', 'Trecho']);
    expect((await listNotes()).map((n) => n.text)).toEqual(['Antes', 'Trecho', 'João']);
  });

  it('searches without accents and ignores 1-char queries', async () => {
    await saveNote({ ...base, text: 'Graça e paz' });
    await saveNote({ ...base, text: 'Outra coisa' });
    expect((await searchNotes('graca')).map((n) => n.text)).toEqual(['Graça e paz']);
    expect(await searchNotes('x')).toEqual([]);
  });

  it('deletes a note', async () => {
    const n = (await saveNote({ ...base, text: 'Apagar' }))!;
    await deleteNote(n.id);
    expect(await listNotes()).toEqual([]);
  });
});
