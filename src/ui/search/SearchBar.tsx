import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { parseReference } from '../../bible/reference';
import { SearchIcon } from '../Icons';

export function SearchBar({ initial = '' }: { initial?: string }) {
  const [query, setQuery] = useState(initial);
  const navigate = useNavigate();

  function submit(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const ref = parseReference(q);
    if (ref) navigate(`/biblia/${ref.bookId}/${ref.chapter}${ref.verseStart ? `?v=${ref.verseStart}` : ''}`);
    else navigate(`/busca?q=${encodeURIComponent(q)}`);
  }

  return (
    <form className="search-bar" role="search" onSubmit={submit}>
      <SearchIcon />
      <input
        type="search"
        aria-label="Buscar palavra ou referência"
        placeholder="Buscar palavra ou referência (ex.: Jo 3.16)"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
    </form>
  );
}
