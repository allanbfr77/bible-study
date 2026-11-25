import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BOOKS } from '../../bible/books';
import { formatReference } from '../../bible/reference';
import { normalizeText, search } from '../../bible/search';
import type { Testament } from '../../bible/types';
import { useBible } from '../BibleContext';
import { SearchBar } from './SearchBar';

const PAGE = 100;

export function SearchResults() {
  const { index } = useBible();
  const [params] = useSearchParams();
  const q = params.get('q') ?? '';
  const [testament, setTestament] = useState<Testament | undefined>();
  const [bookId, setBookId] = useState<number | undefined>();
  const [shown, setShown] = useState(PAGE);

  const result = useMemo(() => search(index, q, { testament, bookId }), [index, q, testament, bookId]);
  const tooShort = normalizeText(q).length < 2;

  return (
    <main className="search-page">
      <div className="search-page-bar">
        <SearchBar key={q} initial={q} />
      </div>
      {q && !tooShort && (
        <div className="filters">
          <label>
            Testamento
            <select
              value={testament ?? ''}
              onChange={(e) => {
                setTestament(e.target.value ? (Number(e.target.value) as Testament) : undefined);
                setShown(PAGE);
              }}
            >
              <option value="">Toda a Bíblia</option>
              <option value="1">Antigo Testamento</option>
              <option value="2">Novo Testamento</option>
            </select>
          </label>
          <label>
            Livro
            <select
              value={bookId ?? ''}
              onChange={(e) => {
                setBookId(e.target.value ? Number(e.target.value) : undefined);
                setShown(PAGE);
              }}
            >
              <option value="">Todos os livros</option>
              {BOOKS.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {!q ? null : tooShort ? (
        <p className="muted">Digite ao menos 2 letras.</p>
      ) : result.total === 0 ? (
        <p className="muted">Nenhum versículo encontrado.</p>
      ) : (
        <>
          <p className="result-count" aria-live="polite">
            {result.total > result.hits.length
              ? `Mostrando ${result.hits.length} de ${result.total} resultados`
              : `${result.total} ${result.total === 1 ? 'resultado' : 'resultados'}`}
          </p>
          <ul className="results" aria-label="Resultados da busca">
            {result.hits.slice(0, shown).map((h) => {
              const ref = { bookId: h.bookId, chapter: h.chapter, verseStart: h.verse };
              return (
                <li key={`${h.bookId}.${h.chapter}.${h.verse}`}>
                  <Link to={`/biblia/${h.bookId}/${h.chapter}?v=${h.verse}`}>{formatReference(ref)}</Link>
                  <p>{h.text}</p>
                </li>
              );
            })}
          </ul>
          {shown < result.hits.length && (
            <button type="button" className="btn" onClick={() => setShown((n) => n + PAGE)}>
              Mostrar mais
            </button>
          )}
        </>
      )}
    </main>
  );
}
