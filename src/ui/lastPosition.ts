import { readJSON, writeJSON } from './storage';

export interface Position {
  bookId: number;
  chapter: number;
}

const KEY = 'reader:last';
/** 2 Reis 1: onde a leitura do usuário parou. */
export const DEFAULT_POSITION: Position = { bookId: 12, chapter: 1 };

export const getLastPosition = (): Position => readJSON<Position>(KEY, DEFAULT_POSITION);
export const setLastPosition = (p: Position): void => writeJSON(KEY, p);
