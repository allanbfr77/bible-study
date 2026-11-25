import { createSearchIndex, normalizeText, search } from '../../src/bible/search';
import { syntheticBundle, tinyBundle } from '../helpers/bundles';

describe('normalizeText', () => {
  it('strips accents, case and punctuation', () => {
    expect(normalizeText('  Falou o mestre: Venha LUZ; e veio!  ')).toBe('falou o mestre venha luz e veio');
    expect(normalizeText('Espírito, céus')).toBe('espirito ceus');
  });
});

describe('search', () => {
  const idx = createSearchIndex(tinyBundle);

  it('is accent-insensitive', () => {
    expect(search(idx, 'ceus').hits.map((h) => [h.bookId, h.chapter, h.verse])).toEqual([[1, 1, 1]]);
    expect(search(idx, 'ESPÍRITO').hits[0].text).toContain('Espírito');
  });

  it('matches a phrase across punctuation', () => {
    expect(search(idx, 'venha luz e veio').hits.map((h) => h.verse)).toEqual([3]);
  });

  it('counts verses, and matches partial words', () => {
    expect(search(idx, 'luz').total).toBe(1);
    expect(search(idx, 'terr').total).toBe(2); // prefixo/trecho é permitido
  });

  it('returns hits in canonical order', () => {
    expect(search(idx, 'no comeco').hits.map((h) => h.bookId)).toEqual([1, 43]);
  });

  it('filters by testament and book', () => {
    expect(search(idx, 'comeco', { testament: 2 }).hits.map((h) => h.bookId)).toEqual([43]);
    expect(search(idx, 'deus', { bookId: 43 }).hits.map((h) => h.chapter)).toEqual([3]);
  });

  it('ignores queries shorter than 2 characters', () => {
    expect(search(idx, '')).toEqual({ hits: [], total: 0 });
    expect(search(idx, ' e ')).toEqual({ hits: [], total: 0 });
    expect(search(idx, '!!')).toEqual({ hits: [], total: 0 });
  });

  it('caps hits at the limit but reports the total', () => {
    const big = createSearchIndex(syntheticBundle(2, (b, c, v) => (v === 1 && c <= 15 ? 'amor de Deus' : 'texto')));
    const r = search(big, 'amor');
    expect(r.total).toBeGreaterThan(500);
    expect(r.hits.length).toBe(500);
    expect(search(big, 'amor', { limit: 10 }).hits.length).toBe(10);
  });

  it('answers in under 300 ms on 31k verses', () => {
    const big = createSearchIndex(syntheticBundle(27, (b, c, v) => `Disse o SENHOR a Moisés no capítulo ${c} versículo ${v} do livro ${b}.`));
    const t0 = performance.now();
    const r = search(big, 'senhor');
    expect(performance.now() - t0).toBeLessThan(300);
    expect(r.total).toBeGreaterThan(31000);
  });
});
