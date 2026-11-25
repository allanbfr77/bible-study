// Somente Node: lê um banco SQLite de Bíblia (somente leitura) e valida o pacote gerado.
import { DatabaseSync } from 'node:sqlite';
import { BOOKS } from './books';
import type { BibleBundle, BookData, Testament } from './types';

export const EXPECTED_VERSES = 31104;

export function extractBundle(dbPath: string): BibleBundle {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  try {
    const meta = db.prepare("SELECT value FROM metadata WHERE key = 'copyright'").get() as { value: string } | undefined;
    const books = db
      .prepare('SELECT id, name, testament_reference_id AS testament FROM book ORDER BY id')
      .all() as { id: number; name: string; testament: number }[];
    const verses = db
      .prepare(
        'SELECT book_id AS b, CAST(chapter AS INTEGER) AS c, CAST(verse AS INTEGER) AS v, text AS t FROM verse ORDER BY book_id, c, v',
      )
      .all() as { b: number; c: number; v: number; t: string | null }[];

    const byId = new Map<number, BookData>(
      books.map((b) => [b.id, { id: b.id, name: b.name, testament: b.testament as Testament, chapters: [] }]),
    );
    for (const { b, c, v, t } of verses) {
      const book = byId.get(b);
      if (!book) throw new Error(`versículo de livro inexistente: ${b} ${c}:${v}`);
      const chapter = (book.chapters[c - 1] ??= []);
      if (chapter[v - 1] !== undefined) throw new Error(`versículo duplicado: ${b} ${c}:${v}`);
      chapter[v - 1] = t ?? '';
    }
    return { translation: 'ARA', copyright: meta?.value ?? '', books: [...byId.values()] };
  } finally {
    db.close();
  }
}

export function validateBundle(bundle: BibleBundle): string[] {
  const problems: string[] = [];
  if (bundle.books.length !== BOOKS.length) {
    problems.push(`esperados ${BOOKS.length} livros, encontrados ${bundle.books.length}`);
  }
  let total = 0;
  for (const book of bundle.books) {
    const meta = BOOKS[book.id - 1];
    if (meta && book.chapters.length !== meta.chapterCount) {
      problems.push(`capítulos de ${meta.name}: esperados ${meta.chapterCount}, encontrados ${book.chapters.length}`);
    }
    for (let c = 0; c < book.chapters.length; c++) {
      const chapter = book.chapters[c];
      if (!chapter) {
        problems.push(`capítulo ausente: ${book.id} ${c + 1}`);
        continue;
      }
      for (let v = 0; v < chapter.length; v++) {
        const text = chapter[v];
        if (text === undefined || text === null) problems.push(`versículo ausente: ${book.id} ${c + 1}:${v + 1}`);
        else {
          total++;
          if (!text.trim()) problems.push(`versículo vazio: ${book.id} ${c + 1}:${v + 1}`);
        }
      }
    }
  }
  if (total !== EXPECTED_VERSES) problems.push(`total de versículos: esperados ${EXPECTED_VERSES}, encontrados ${total}`);
  return problems;
}
