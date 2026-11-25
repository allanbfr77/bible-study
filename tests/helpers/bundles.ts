import { BOOKS } from '../../src/bible/books';
import type { BibleBundle } from '../../src/bible/types';

// ATENÇÃO: textos INVENTADOS para teste — nunca usar versículos reais (direitos autorais).

/** Pacote sintético com todos os 66 livros; `fill(bookId, chapter, verse)` gera o texto. */
export function syntheticBundle(versesPerChapter: number, fill: (b: number, c: number, v: number) => string): BibleBundle {
  return {
    translation: 'ARA',
    copyright: 'Sintético',
    books: BOOKS.map((b) => ({
      id: b.id,
      name: b.name,
      testament: b.testament,
      chapters: Array.from({ length: b.chapterCount }, (_, c) =>
        Array.from({ length: versesPerChapter }, (_, v) => fill(b.id, c + 1, v + 1)),
      ),
    })),
  };
}

export const tinyBundle: BibleBundle = {
  translation: 'ARA',
  copyright: 'Teste',
  books: [
    { id: 1, name: 'Gênesis', testament: 1, chapters: [['No começo havia o mar e os céus sobre a terra.', 'A terra era larga; o Espírito soprava como vento sobre as águas.', 'Falou o mestre: Venha luz; e veio luz.']] },
    { id: 43, name: 'João', testament: 2, chapters: [['No começo era a palavra.'], [], ['Porque Deus cuidou do povo com grande carinho.']] },
  ],
};
