import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { BOOKS, getBook } from '../../src/bible/books';

describe('BOOKS', () => {
  it('has 66 books with ids 1..66', () => {
    expect(BOOKS.length).toBe(66);
    expect(BOOKS.map((b) => b.id)).toEqual(Array.from({ length: 66 }, (_, i) => i + 1));
  });

  it('sums to 1189 chapters', () => {
    expect(BOOKS.reduce((s, b) => s + b.chapterCount, 0)).toBe(1189);
  });

  it('has unique abbreviations', () => {
    expect(new Set(BOOKS.map((b) => b.abbrev)).size).toBe(66);
  });

  it('splits testaments at Mateus', () => {
    expect(getBook(39)?.testament).toBe(1);
    expect(getBook(40)?.testament).toBe(2);
    expect(getBook(40)?.abbrev).toBe('Mt');
    expect(getBook(67)).toBeUndefined();
  });
});

describe.skipIf(!existsSync('ARA.sqlite'))('BOOKS vs ARA.sqlite', () => {
  it('matches names and chapter counts of the database', () => {
    const db = new DatabaseSync('ARA.sqlite', { readOnly: true });
    const rows = db
      .prepare(
        'SELECT b.id AS id, b.name AS name, COUNT(DISTINCT CAST(v.chapter AS INTEGER)) AS chapters FROM book b JOIN verse v ON v.book_id = b.id GROUP BY b.id ORDER BY b.id',
      )
      .all() as { id: number; name: string; chapters: number }[];
    db.close();
    expect(rows.map((r) => [r.id, r.name, r.chapters])).toEqual(BOOKS.map((b) => [b.id, b.name, b.chapterCount]));
  });
});
