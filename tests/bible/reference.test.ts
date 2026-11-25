import { formatReference, parseReference } from '../../src/bible/reference';

describe('parseReference', () => {
  it.each([
    ['Jo 3.16', { bookId: 43, chapter: 3, verseStart: 16 }],
    ['João 3:16', { bookId: 43, chapter: 3, verseStart: 16 }],
    ['joao 3:16', { bookId: 43, chapter: 3, verseStart: 16 }],
    ['jo3.16', { bookId: 43, chapter: 3, verseStart: 16 }],
    ['Jó 1', { bookId: 18, chapter: 1 }],
    ['jó 1', { bookId: 18, chapter: 1 }],
    ['Jo 1', { bookId: 43, chapter: 1 }],
    ['jo 1', { bookId: 43, chapter: 1 }],
    ['1Co 13', { bookId: 46, chapter: 13 }],
    ['1 co 13', { bookId: 46, chapter: 13 }],
    ['1 Coríntios 13.4-7', { bookId: 46, chapter: 13, verseStart: 4, verseEnd: 7 }],
    ['Gn 1–3', { bookId: 1, chapter: 1, chapterEnd: 3 }],
    ['Rm 8:28-30', { bookId: 45, chapter: 8, verseStart: 28, verseEnd: 30 }],
    ['Ez 1', { bookId: 26, chapter: 1 }],
    ['Ed 1', { bookId: 15, chapter: 1 }],
    ['Fp 4', { bookId: 50, chapter: 4 }],
    ['Fm 1', { bookId: 57, chapter: 1 }],
    ['Jn 1', { bookId: 32, chapter: 1 }],
    ['Jl 1', { bookId: 29, chapter: 1 }],
    ['1 João 4.8', { bookId: 62, chapter: 4, verseStart: 8 }],
    ['Êx 20', { bookId: 2, chapter: 20 }],
    ['exodo 20', { bookId: 2, chapter: 20 }],
    ['2 Reis 5', { bookId: 12, chapter: 5 }],
    ['Atos 2', { bookId: 44, chapter: 2 }],
    ['Cânticos 1', { bookId: 22, chapter: 1 }],
    ['  sl   23  ', { bookId: 19, chapter: 23 }],
  ])('%s', (input, expected) => {
    expect(parseReference(input)).toEqual(expected);
  });

  it.each(['Sl 151', 'Xyz 1', '', 'amor', 'Jo', 'Gn 0', 'Rm 8:30-28', 'Gn 3–1'])('rejects %j', (input) => {
    expect(parseReference(input)).toBeNull();
  });
});

describe('formatReference', () => {
  it('formats a single verse', () => {
    expect(formatReference({ bookId: 43, chapter: 3, verseStart: 16 })).toBe('João 3:16');
  });
  it('formats a verse range', () => {
    expect(formatReference({ bookId: 45, chapter: 8, verseStart: 28, verseEnd: 30 })).toBe('Romanos 8:28-30');
  });
  it('formats a chapter', () => {
    expect(formatReference({ bookId: 12, chapter: 5 })).toBe('2 Reis 5');
  });
  it('formats a chapter range', () => {
    expect(formatReference({ bookId: 1, chapter: 1, chapterEnd: 3 })).toBe('Gênesis 1–3');
  });
});
