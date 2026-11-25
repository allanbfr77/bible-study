import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { formatReference } from '../../bible/reference';
import { useBible } from '../BibleContext';
import { setLastPosition } from '../lastPosition';
import { chapterPath, nextChapter, parseChapterParams, previousChapter } from './navigation';
import { ReadingSettings } from '../ReadingSettings';
import { SidePanel } from './SidePanel';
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

  useEffect(() => {
    if (!pos || !verses) return;
    setLastPosition(pos);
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
          {verses.map((text, i) => (
            <p
              key={i}
              id={`v${i + 1}`}
              data-testid={`verse-${i + 1}`}
              className={highlighted === i + 1 ? 'verse highlight' : 'verse'}
            >
              <sup className="vn">{i + 1}</sup>
              <VerseText text={text} />
            </p>
          ))}
        </div>
        {hasBrackets && (
          <p id={BRACKET_NOTE_ID} className="bracket-footnote">
            {BRACKET_NOTE}
          </p>
        )}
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
      </main>
      <SidePanel open={panelOpen} onClose={() => setPanelOpen(false)} />
    </div>
  );
}
