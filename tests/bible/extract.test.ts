import { existsSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { extractBundle, validateBundle } from '../../src/bible/extract';

type Row = [number, number, number, string];

function makeDb(rows: Row[], dir: string): string {
  const path = join(dir, 'fixture.sqlite');
  const db = new DatabaseSync(path);
  db.exec(`CREATE TABLE book (id INTEGER, book_reference_id INTEGER, testament_reference_id INTEGER, name TEXT);
           CREATE TABLE verse (id INTEGER, book_id INTEGER, chapter INTEGER, verse INTEGER, text TEXT);
           CREATE TABLE metadata (key TEXT, value TEXT);
           INSERT INTO book VALUES (1,1,1,'Gênesis'),(2,2,1,'Êxodo');
           INSERT INTO metadata VALUES ('copyright','Teste 1993');`);
  const ins = db.prepare('INSERT INTO verse VALUES (?,?,?,?,?)');
  rows.forEach(([b, c, v, t], i) => ins.run(i + 1, b, c, v, t));
  db.close();
  return path;
}

let dir: string;
beforeEach(() => (dir = mkdtempSync(join(tmpdir(), 'bible-'))));
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe('extractBundle', () => {
  it('groups verses by chapter in order and reads copyright', () => {
    const path = makeDb([[1, 1, 2, 'b'], [1, 1, 1, 'a'], [1, 2, 1, 'c'], [2, 1, 1, 'd']], dir);
    const b = extractBundle(path);
    expect(b.translation).toBe('ARA');
    expect(b.copyright).toBe('Teste 1993');
    expect(b.books).toEqual([
      { id: 1, name: 'Gênesis', testament: 1, chapters: [['a', 'b'], ['c']] },
      { id: 2, name: 'Êxodo', testament: 1, chapters: [['d']] },
    ]);
  });

  it('accepts chapter numbers stored as REAL', () => {
    const path = join(dir, 'real.sqlite');
    const db = new DatabaseSync(path);
    db.exec(`CREATE TABLE book (id INTEGER, book_reference_id INTEGER, testament_reference_id INTEGER, name TEXT);
             CREATE TABLE verse (id INTEGER, book_id INTEGER, chapter REAL, verse INTEGER, text TEXT);
             CREATE TABLE metadata (key TEXT, value TEXT);
             INSERT INTO book VALUES (1,1,1,'Gênesis');
             INSERT INTO verse VALUES (1,1,1.0,1,'a'),(2,1,2.0,1,'b');`);
    db.close();
    expect(extractBundle(path).books[0].chapters).toEqual([['a'], ['b']]);
  });

  it('throws on duplicated verse', () => {
    const path = makeDb([[1, 1, 1, 'a'], [1, 1, 1, 'x']], dir);
    expect(() => extractBundle(path)).toThrow('versículo duplicado: 1 1:1');
  });
});

describe('validateBundle', () => {
  it('reports missing books, empty verses, gaps, chapter counts and total', () => {
    const path = makeDb([[1, 1, 1, 'a'], [1, 1, 2, '  '], [1, 1, 4, 'd'], [2, 1, 1, 'e']], dir);
    const problems = validateBundle(extractBundle(path));
    expect(problems).toContain('esperados 66 livros, encontrados 2');
    expect(problems).toContain('versículo vazio: 1 1:2');
    expect(problems).toContain('versículo ausente: 1 1:3');
    expect(problems).toContain('capítulos de Gênesis: esperados 50, encontrados 1');
    expect(problems).toContain('total de versículos: esperados 31104, encontrados 4');
  });
});

describe.skipIf(!existsSync('ARA.sqlite'))('real ARA.sqlite', () => {
  it('is valid and left untouched', () => {
    const before = statSync('ARA.sqlite');
    expect(validateBundle(extractBundle('ARA.sqlite'))).toEqual([]);
    const after = statSync('ARA.sqlite');
    expect([after.size, after.mtimeMs]).toEqual([before.size, before.mtimeMs]);
  });
});
