import { useState } from 'react';
import { BOOKS } from '../../bible/books';
import { markAllBefore } from '../../data/reading';
import { DEFAULT_POSITION } from '../lastPosition';
import { writeJSON } from '../storage';

export const START_CHOSEN_KEY = 'reading:start-chosen';

/** Primeiro uso: marca como lidos os capítulos anteriores ao ponto onde o usuário parou. */
export function StartPointCard({ onDone }: { onDone(): void }) {
  const [bookId, setBookId] = useState(DEFAULT_POSITION.bookId);
  const [chapter, setChapter] = useState(DEFAULT_POSITION.chapter);
  const book = BOOKS[bookId - 1];

  async function finish(markBefore: boolean) {
    if (markBefore) await markAllBefore({ bookId, chapter });
    writeJSON(START_CHOSEN_KEY, true);
    onDone();
  }

  return (
    <section className="start-card" aria-labelledby="start-title">
      <h2 id="start-title">Onde você parou na leitura?</h2>
      <p className="muted">Os capítulos anteriores serão marcados como lidos. Você pode ajustar depois em Progresso.</p>
      <div className="start-fields">
        <label>
          Livro
          <select
            value={bookId}
            onChange={(e) => {
              setBookId(Number(e.target.value));
              setChapter(1);
            }}
          >
            {BOOKS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Capítulo
          <select value={chapter} onChange={(e) => setChapter(Number(e.target.value))}>
            {Array.from({ length: book.chapterCount }, (_, i) => (
              <option key={i} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="start-actions">
        <button type="button" className="btn primary" onClick={() => finish(true)}>
          Confirmar
        </button>
        <button type="button" className="btn" onClick={() => finish(false)}>
          Começar do início
        </button>
      </div>
    </section>
  );
}
