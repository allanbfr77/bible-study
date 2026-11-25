export type Testament = 1 | 2;

export interface BookData {
  id: number;
  name: string;
  testament: Testament;
  /** chapters[c-1][v-1] = texto do versículo */
  chapters: string[][];
}

export interface BibleBundle {
  translation: 'ARA';
  copyright: string;
  books: BookData[];
}

export interface Reference {
  bookId: number;
  chapter: number;
  verseStart?: number;
  verseEnd?: number;
  chapterEnd?: number;
}

export interface VerseHit {
  bookId: number;
  chapter: number;
  verse: number;
  text: string;
}
