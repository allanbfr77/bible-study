import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { formatReference } from '../../bible/reference';
import { useBible } from '../BibleContext';
import { setLastPosition } from '../lastPosition';
import { chapterPath, nextChapter, parseChapterParams, previousChapter } from '../../bible/navigation';
import { ReadingSettings } from '../ReadingSettings';
import { recordVisit } from '../../data/history';
import { clearHighlight, setHighlight, toggleFavorite, useChapterMarks } from '../../data/marks';
import { useChapterNotes } from '../../data/notes';
import { setChapterRead, useIsChapterRead } from '../../data/reading';
import { NoteEditor, type NoteTarget } from './NoteEditor';
import { SelectionBar } from './SelectionBar';
import { SidePanel } from './SidePanel';

const EMPTY_SET: ReadonlySet<number> = new Set();
import { BRACKET_NOTE, BRACKET_NOTE_ID, VerseText } from './VerseText';

export function ChapterView() {
  const { bundle } = useBible();
  const params = useParams();
  const [search] = useSearchParams();
  const [panelOpen, setPanelOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pos = parseChapterParams(params.bookId, params.chapter);
  const verses = pos ? bundle.books.find((b) => b.id === pos.bookId)?.chapters[pos.chapter - 1] : undefined;
  const highlighted = Number(search.get('v')) || null;
  const chapterKey = pos ? `${pos.bookId}.${pos.chapter}` : '';
  // A seleção pertence a um capítulo: ao trocar de capítulo ela deixa de valer automaticamente.
  const [selection, setSelection] = useState<{ key: string; verses: Set<number> }>({ key: '', verses: new Set() });
  const selected = selection.key === chapterKey ? selection.verses : EMPTY_SET;
  const marks = useChapterMarks(pos?.bookId ?? 0, pos?.chapter ?? 0);

  const clearSelection = () => setSelection({ key: '', verses: new Set() });
  const toggleVerse = (n: number) =>
    setSelection((s) => {
      const verses = new Set(s.key === chapterKey ? s.verses : []);
      if (verses.has(n)) verses.delete(n);
      else verses.add(n);
      return { key: chapterKey, verses };
    });
  const selectedKeys = () => [...selected].sort((a, b) => a - b).map((verse) => ({ bookId: pos!.bookId, chapter: pos!.chapter, verse }));
  const act = (fn: () => Promise<void>) => {
    clearSelection();
    void fn();
  };
  const notes = useChapterNotes(pos?.bookId ?? 0, pos?.chapter ?? 0);
  const isRead = useIsChapterRead(pos?.bookId ?? 0, pos?.chapter ?? 0);
  const [noteTarget, setNoteTarget] = useState<NoteTarget | null>(null);
  const openNote = (range: { verseStart: number; verseEnd: number }) => {
    clearSelection();
    if (pos) setNoteTarget({ bookId: pos.bookId, chapter: pos.chapter, ...range });
  };
  const versesWithNotes = new Set<number>();
  for (const n of notes) for (let v = n.verseStart; v <= n.verseEnd; v++) versesWithNotes.add(v);

  useEffect(() => {
    if (selected.size === 0) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && clearSelection();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selected.size]);

  useEffect(() => {
    if (!pos || !verses) return;
    setLastPosition(pos);
    void recordVisit(pos.bookId, pos.chapter);
    const target = highlighted ? document.getElementById(`v${highlighted}`) : null;
    if (target) target.scrollIntoView?.({ block: 'center' });
    else scrollRef.current?.scrollTo?.({ top: 0 });
  }, [pos?.bookId, pos?.chapter, highlighted]);

  if (!pos || !verses) {
    return (
      <main className="reader not-found">
        <h1>Capítulo não encontrado</h1>
        <Link className="btn" to="/biblia">
          Ver os livros da Bíblia
        </Link>
      </main>
    );
  }

  const prev = previousChapter(pos);
  const next = nextChapter(pos);
  const hasBrackets = verses.some((t) => t.includes('['));

  return (
    <div className="reader-layout">
      <main className="reader" ref={scrollRef}>
        <div className="reader-head">
          <h1>{formatReference(pos)}</h1>
          <div className="reader-actions">
            <button
              type="button"
              className="btn"
              aria-label="Ajustes de leitura"
              aria-expanded={settingsOpen}
              onClick={() => setSettingsOpen((v) => !v)}
            >
              Aa
            </button>
            <button type="button" className="btn only-mobile" onClick={() => setPanelOpen(true)}>
              Contexto
            </button>
          </div>
        </div>
        {settingsOpen && <ReadingSettings className="reader-settings" label="Ajustes de leitura" />}
        <p className="translation">Almeida Revista e Atualizada</p>
        <div className="verses">
          {verses.map((text, i) => {
            const n = i + 1;
            const isSelected = selected.has(n);
            const color = marks.highlights.get(n);
            return (
              <p
                key={i}
                id={`v${n}`}
                data-testid={`verse-${n}`}
                className={highlighted === n ? 'verse highlight' : 'verse'}
                data-highlight={color}
                role="button"
                tabIndex={0}
                aria-pressed={isSelected}
                onClick={() => toggleVerse(n)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    toggleVerse(n);
                  }
                }}
              >
                <sup className="vn">{n}</sup>
                {versesWithNotes.has(n) && (
                  <span className="verse-icon" role="img" aria-label="Tem anotação">
                    ✎
                  </span>
                )}
                {marks.favorites.has(n) && (
                  <span className="verse-icon" role="img" aria-label="Favorito">
                    ★
                  </span>
                )}
                <VerseText text={text} />
              </p>
            );
          })}
        </div>
        {hasBrackets && (
          <p id={BRACKET_NOTE_ID} className="bracket-footnote">
            {BRACKET_NOTE}
          </p>
        )}
        <div className="read-toggle">
          <button
            type="button"
            className={isRead ? 'btn read-done' : 'btn primary'}
            aria-pressed={isRead}
            onClick={() => void setChapterRead(pos.bookId, pos.chapter, !isRead)}
          >
            {isRead ? 'Lido ✓' : 'Marcar como lido'}
          </button>
        </div>
        <nav className="chapter-nav" aria-label="Capítulos">
          {prev ? (
            <Link className="btn" to={chapterPath(prev)}>
              ‹ Capítulo anterior <span className="sr-detail">({formatReference(prev)})</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link className="btn" to={chapterPath(next)}>
              Próximo capítulo <span className="sr-detail">({formatReference(next)})</span> ›
            </Link>
          )}
        </nav>
        {selected.size > 0 && (
          <SelectionBar
            count={selected.size}
            onColor={(c) => act(() => setHighlight(selectedKeys(), c))}
            onClearColor={() => act(() => clearHighlight(selectedKeys()))}
            onFavorite={() => act(() => toggleFavorite(selectedKeys()))}
            onAddNote={() => openNote({ verseStart: Math.min(...selected), verseEnd: Math.max(...selected) })}
            onCancel={clearSelection}
          />
        )}
      </main>
      <SidePanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        chapter={pos.chapter}
        notes={notes}
        marks={marks}
        onEditNote={(note) => setNoteTarget({ ...note, note })}
      />
      {noteTarget && <NoteEditor target={noteTarget} onClose={() => setNoteTarget(null)} />}
    </div>
  );
}
