import { BOOKS, getBook } from '../../bible/books';
import type { Position } from '../lastPosition';

export function parseChapterParams(bookParam?: string, chapterParam?: string): Position | null {
  if (!bookParam || !chapterParam || !/^\d+$/.test(bookParam) || !/^\d+$/.test(chapterParam)) return null;
  const book = getBook(Number(bookParam));
  const chapter = Number(chapterParam);
  if (!book || chapter < 1 || chapter > book.chapterCount) return null;
  return { bookId: book.id, chapter };
}

export function previousChapter({ bookId, chapter }: Position): Position | null {
  if (chapter > 1) return { bookId, chapter: chapter - 1 };
  const prev = getBook(bookId - 1);
  return prev ? { bookId: prev.id, chapter: prev.chapterCount } : null;
}

export function nextChapter({ bookId, chapter }: Position): Position | null {
  if (chapter < getBook(bookId)!.chapterCount) return { bookId, chapter: chapter + 1 };
  return bookId < BOOKS.length ? { bookId: bookId + 1, chapter: 1 } : null;
}

export const chapterPath = (p: Position) => `/biblia/${p.bookId}/${p.chapter}`;
