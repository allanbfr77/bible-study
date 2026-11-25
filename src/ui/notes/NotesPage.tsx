import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import { getBook } from '../../bible/books';
import { formatReference } from '../../bible/reference';
import { normalizeText } from '../../bible/search';
import { backupFileName, exportData, importData, InvalidBackupError } from '../../data/backup';
import { useAllFavorites, useAllHighlights } from '../../data/marks';
import { useNotes } from '../../data/notes';
import type { VerseKey } from '../../data/types';
import { useBible } from '../BibleContext';
import { noteReference } from '../reader/NoteEditor';

type Tab = 'anotacoes' | 'marcacoes' | 'favoritos' | 'dados';
const TABS: { id: Tab; label: string }[] = [
  { id: 'anotacoes', label: 'Anotações' },
  { id: 'marcacoes', label: 'Marcações' },
  { id: 'favoritos', label: 'Favoritos' },
  { id: 'dados', label: 'Meus dados' },
];

export function NotesPage() {
  const [tab, setTab] = useState<Tab>('anotacoes');
  return (
    <main className="notes-page">
      <h1>Minhas notas</h1>
      <div className="tabs page-tabs" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={t.id === tab} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === 'anotacoes' && <NotesTab />}
        {tab === 'marcacoes' && <VerseListTab kind="highlights" />}
        {tab === 'favoritos' && <VerseListTab kind="favorites" />}
        {tab === 'dados' && <DataTab />}
      </div>
    </main>
  );
}

function NotesTab() {
  const notes = useNotes();
  const [query, setQuery] = useState('');
  const q = normalizeText(query);
  const filtered = q.length < 2 ? notes : notes.filter((n) => normalizeText(n.text).includes(q));
  const groups = useMemo(() => {
    const map = new Map<number, typeof filtered>();
    for (const n of filtered) map.set(n.bookId, [...(map.get(n.bookId) ?? []), n]);
    return [...map];
  }, [filtered]);

  return (
    <>
      <label className="field">
        Buscar nas anotações
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} />
      </label>
      {notes.length === 0 && <p className="muted">Você ainda não fez anotações. Toque num versículo e escolha "Anotar".</p>}
      {notes.length > 0 && filtered.length === 0 && <p className="muted">Nenhuma anotação encontrada.</p>}
      {groups.map(([bookId, items]) => (
        <section key={bookId}>
          <h3>{getBook(bookId)?.name}</h3>
          <ul className="panel-list">
            {items.map((n) => (
              <li key={n.id} className="note-card">
                <Link to={`/biblia/${n.bookId}/${n.chapter}?v=${n.verseStart}`}>{noteReference(n)}</Link>
                <p className="note-text">{n.text}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function VerseListTab({ kind }: { kind: 'highlights' | 'favorites' }) {
  const { bundle } = useBible();
  const highlights = useAllHighlights();
  const favorites = useAllFavorites();
  const items: (VerseKey & { color?: string })[] = kind === 'highlights' ? highlights : favorites;
  const textOf = (v: VerseKey) => bundle.books.find((b) => b.id === v.bookId)?.chapters[v.chapter - 1]?.[v.verse - 1] ?? '';

  if (items.length === 0) {
    return <p className="muted">{kind === 'highlights' ? 'Nenhuma marcação ainda.' : 'Nenhum favorito ainda.'}</p>;
  }
  return (
    <ul className="panel-list">
      {items.map((v) => (
        <li key={`${v.bookId}.${v.chapter}.${v.verse}`} className="note-card" data-highlight={v.color}>
          <Link to={`/biblia/${v.bookId}/${v.chapter}?v=${v.verse}`}>
            {formatReference({ bookId: v.bookId, chapter: v.chapter, verseStart: v.verse })}
          </Link>
          {v.color && <span className="color-tag"> — {v.color}</span>}
          <p className="note-text">{textOf(v)}</p>
        </li>
      ))}
    </ul>
  );
}

function DataTab() {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function doExport() {
    const blob = new Blob([JSON.stringify(await exportData(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = backupFileName(new Date());
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function doImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMessage(null);
    setError(null);
    try {
      const r = await importData(await file.text());
      setMessage(`Importação concluída: ${r.added} novos, ${r.updated} atualizados.`);
    } catch (err) {
      setError(err instanceof InvalidBackupError ? err.message : 'Não foi possível importar este arquivo.');
    }
  }

  return (
    <div className="data-tab">
      <p>Seus dados ficam guardados neste aparelho. Exporte uma cópia de vez em quando, até a sincronização entre aparelhos ficar pronta.</p>
      <button type="button" className="btn primary" onClick={() => void doExport()}>
        Exportar meus dados
      </button>
      <label className="field">
        Importar uma cópia
        <input type="file" onChange={(e) => void doImport(e)} />
      </label>
      {message && (
        <p className="success" aria-live="polite">
          {message}
        </p>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** Pede ao navegador para não apagar os dados do app (chamado uma vez ao abrir). */
export function usePersistentStorage(request: () => Promise<boolean>) {
  useEffect(() => {
    void request();
  }, []);
}
