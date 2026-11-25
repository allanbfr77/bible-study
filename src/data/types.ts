export type HighlightColor = 'amarelo' | 'verde' | 'azul' | 'rosa' | 'roxo';
export const HIGHLIGHT_COLORS: readonly HighlightColor[] = ['amarelo', 'verde', 'azul', 'rosa', 'roxo'];

export interface VerseKey {
  bookId: number;
  chapter: number;
  verse: number;
}

/** Base de todo registro sincronizável (Plano 3): exclusão por marcação, nunca física. */
export interface SyncRecord {
  id: string;
  updatedAt: number;
  deleted: 0 | 1;
}

export interface Highlight extends SyncRecord, VerseKey {
  color: HighlightColor;
}

export interface Favorite extends SyncRecord, VerseKey {}

export interface Note extends SyncRecord {
  bookId: number;
  chapter: number;
  verseStart: number;
  verseEnd: number;
  text: string;
  createdAt: number;
}

export interface ReadChapter extends SyncRecord {
  bookId: number;
  chapter: number;
}

/** Só local (não sincroniza). id = `${bookId}.${chapter}` */
export interface HistoryEntry {
  id: string;
  bookId: number;
  chapter: number;
  visitedAt: number;
}
