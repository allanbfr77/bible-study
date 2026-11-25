import { useLiveQuery } from 'dexie-react-hooks';
import { normalizeText } from '../bible/search';
import { byCanon, db, stamp } from './db';
import type { Note } from './types';

export interface NoteInput {
  id?: string;
  bookId: number;
  chapter: number;
  verseStart: number;
  verseEnd: number;
  text: string;
}

const order = (a: Note, b: Note) => byCanon<Note>((n) => n.verseStart)(a, b) || a.createdAt - b.createdAt;

/** Salva (cria ou edita). Texto vazio não é salvo; se a anotação já existia, ela é excluída. */
export async function saveNote(input: NoteInput): Promise<Note | null> {
  const text = input.text.trim();
  if (!text) {
    if (input.id) await deleteNote(input.id);
    return null;
  }
  const updatedAt = stamp();
  const existing = input.id ? await db.notes.get(input.id) : undefined;
  const note: Note = {
    id: existing?.id ?? crypto.randomUUID(),
    bookId: input.bookId,
    chapter: input.chapter,
    verseStart: input.verseStart,
    verseEnd: input.verseEnd,
    text,
    createdAt: existing?.createdAt ?? updatedAt,
    updatedAt,
    deleted: 0,
  };
  await db.notes.put(note);
  return note;
}

export async function deleteNote(id: string): Promise<void> {
  const existing = await db.notes.get(id);
  if (existing && !existing.deleted) await db.notes.put({ ...existing, deleted: 1, updatedAt: stamp() });
}

export async function listNotes(): Promise<Note[]> {
  return (await db.notes.toArray()).filter((n) => !n.deleted).sort(order);
}

export async function notesForChapter(bookId: number, chapter: number): Promise<Note[]> {
  const notes = await db.notes.where('[bookId+chapter]').equals([bookId, chapter]).toArray();
  return notes.filter((n) => !n.deleted).sort(order);
}

export async function searchNotes(query: string): Promise<Note[]> {
  const q = normalizeText(query);
  if (q.length < 2) return [];
  return (await listNotes()).filter((n) => normalizeText(n.text).includes(q));
}

export function useNotes(): Note[] {
  return useLiveQuery(listNotes) ?? [];
}

export function useChapterNotes(bookId: number, chapter: number): Note[] {
  return useLiveQuery(() => notesForChapter(bookId, chapter), [bookId, chapter]) ?? [];
}
