import type { BibleBundle, Testament, VerseHit } from './types';

export function normalizeText(s: string): string {
  return s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export interface SearchIndex {
  /** Texto normalizado com espaço nas pontas, na ordem canônica. */
  texts: string[];
  /** [bookId, chapter, verse] paralelo a `texts`. */
  refs: Int32Array;
  testaments: Uint8Array;
  original: string[];
}

export function createSearchIndex(bundle: BibleBundle): SearchIndex {
  const texts: string[] = [];
  const original: string[] = [];
  const refs: number[] = [];
  const testaments: number[] = [];
  for (const book of [...bundle.books].sort((a, b) => a.id - b.id)) {
    book.chapters.forEach((verses, c) =>
      verses.forEach((text, v) => {
        texts.push(` ${normalizeText(text)} `);
        original.push(text);
        refs.push(book.id, c + 1, v + 1);
        testaments.push(book.testament);
      }),
    );
  }
  return { texts, original, refs: Int32Array.from(refs), testaments: Uint8Array.from(testaments) };
}

export function search(
  idx: SearchIndex,
  query: string,
  opts: { testament?: Testament; bookId?: number; limit?: number } = {},
): { hits: VerseHit[]; total: number } {
  const q = normalizeText(query);
  if (q.length < 2) return { hits: [], total: 0 };
  const limit = opts.limit ?? 500;
  const hits: VerseHit[] = [];
  let total = 0;
  for (let i = 0; i < idx.texts.length; i++) {
    if (opts.testament && idx.testaments[i] !== opts.testament) continue;
    const bookId = idx.refs[i * 3];
    if (opts.bookId && bookId !== opts.bookId) continue;
    if (!idx.texts[i].includes(q)) continue;
    total++;
    if (hits.length < limit) {
      hits.push({ bookId, chapter: idx.refs[i * 3 + 1], verse: idx.refs[i * 3 + 2], text: idx.original[i] });
    }
  }
  return { hits, total };
}
