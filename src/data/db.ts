import Dexie, { type EntityTable } from 'dexie';
import type { Favorite, Highlight, HistoryEntry, Note, ReadChapter } from './types';

export class UserDB extends Dexie {
  highlights!: EntityTable<Highlight, 'id'>;
  favorites!: EntityTable<Favorite, 'id'>;
  notes!: EntityTable<Note, 'id'>;
  readChapters!: EntityTable<ReadChapter, 'id'>;
  history!: EntityTable<HistoryEntry, 'id'>;

  constructor() {
    // Banco separado da Bíblia: "esquecer a Bíblia" nunca apaga os dados do usuário.
    super('formacao-dados');
    this.version(1).stores({
      highlights: 'id, [bookId+chapter], updatedAt, deleted',
      favorites: 'id, [bookId+chapter], updatedAt, deleted',
      notes: 'id, [bookId+chapter], updatedAt, deleted',
      readChapters: 'id, [bookId+chapter], bookId, updatedAt, deleted',
      history: 'id, visitedAt',
    });
  }
}

export const db = new UserDB();

let lastStamp = 0;
/** Carimbo de tempo estritamente crescente (ms), para "vence o mais recente" funcionar. */
export function stamp(): number {
  lastStamp = Math.max(Date.now(), lastStamp + 1);
  return lastStamp;
}

/** Ordem canônica: livro, capítulo, versículo. */
export function byCanon<T extends { bookId: number; chapter: number }>(key: (t: T) => number = () => 0) {
  return (a: T, b: T) => a.bookId - b.bookId || a.chapter - b.chapter || key(a) - key(b);
}

/** Só para testes. */
export async function resetUserData(): Promise<void> {
  await Promise.all(db.tables.map((t) => t.clear()));
}
