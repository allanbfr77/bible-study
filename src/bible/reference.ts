import { BOOKS, getBook } from './books';
import type { Reference } from './types';

const stripMarks = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '');
const accentedKey = (s: string) => s.toLowerCase().replace(/\s+/g, '');
const plainKey = (s: string) => stripMarks(accentedKey(s));

const accentedIndex = new Map<string, number>();
const plainIndex = new Map<string, number>();
for (const b of BOOKS) {
  for (const label of [b.abbrev, b.name, ...b.aliases]) {
    accentedIndex.set(accentedKey(label), b.id);
    if (!plainIndex.has(plainKey(label))) plainIndex.set(plainKey(label), b.id);
  }
}
// "jo" sem acento é João; Jó só é reconhecido com acento (ou por "jo" acentuado acima).
plainIndex.set('jo', 43);

function findBook(label: string): number | undefined {
  return accentedIndex.get(accentedKey(label)) ?? plainIndex.get(plainKey(label));
}

export function parseReference(input: string): Reference | null {
  const text = input.trim().replace(/[–—]/g, '-');
  const m = /^((?:[1-3]\s*)?[^\d]+?)\s*(\d+)\s*(.*)$/u.exec(text);
  if (!m) return null;
  const bookId = findBook(m[1]);
  if (!bookId) return null;
  const book = getBook(bookId)!;
  const chapter = Number(m[2]);
  const rest = m[3].replace(/\s+/g, '');
  const r = /^(?:[.:](\d+)(?:-(\d+))?|-(\d+))?$/.exec(rest);
  if (!r || chapter < 1 || chapter > book.chapterCount) return null;

  const ref: Reference = { bookId, chapter };
  if (r[1]) {
    ref.verseStart = Number(r[1]);
    if (ref.verseStart < 1) return null;
    if (r[2]) {
      ref.verseEnd = Number(r[2]);
      if (ref.verseEnd <= ref.verseStart) return null;
    }
  } else if (r[3]) {
    ref.chapterEnd = Number(r[3]);
    if (ref.chapterEnd <= chapter || ref.chapterEnd > book.chapterCount) return null;
  }
  return ref;
}

export function formatReference(ref: Reference): string {
  const name = getBook(ref.bookId)?.name ?? `Livro ${ref.bookId}`;
  let out = `${name} ${ref.chapter}`;
  if (ref.verseStart) out += `:${ref.verseStart}${ref.verseEnd ? `-${ref.verseEnd}` : ''}`;
  if (ref.chapterEnd) out += `–${ref.chapterEnd}`;
  return out;
}
