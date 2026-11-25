import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BOOKS } from '../../bible/books';
import { markBookRead, progressLabel, useReadChaptersOf, useReadingStats } from '../../data/reading';

export function ProgressPage() {
  const stats = useReadingStats();
  const [openBook, setOpenBook] = useState<number | null>(null);
  const readInOpen = useReadChaptersOf(openBook);

  return (
    <main className="progress-page">
      <h1>Sua leitura da Bíblia</h1>
      {stats && (
        <>
          <p className="progress-summary">{progressLabel(stats.read)}</p>
          <div className="progress-bar" aria-hidden="true">
            <span style={{ width: `${(stats.read / stats.total) * 100}%` }} />
          </div>
        </>
      )}
      {([1, 2] as const).map((t) => (
        <section key={t}>
          <h2>{t === 1 ? 'Antigo Testamento' : 'Novo Testamento'}</h2>
          <div className="book-grid">
            {BOOKS.filter((b) => b.testament === t).map((b) => {
              const read = stats?.byBook.get(b.id) ?? 0;
              const isOpen = openBook === b.id;
              return (
                <div key={b.id} className="book-item">
                  <button
                    type="button"
                    className={`book-btn${isOpen ? ' open' : ''}${read === b.chapterCount ? ' complete' : ''}`}
                    aria-expanded={isOpen}
                    onClick={() => setOpenBook(isOpen ? null : b.id)}
                  >
                    <span>{b.name}</span> <span className="book-count">{read}/{b.chapterCount}</span>
                  </button>
                  {isOpen && (
                    <>
                      <ul className="chapter-grid" aria-label={`Capítulos de ${b.name}`}>
                        {Array.from({ length: b.chapterCount }, (_, i) => (
                          <li key={i}>
                            <Link
                              to={`/biblia/${b.id}/${i + 1}`}
                              aria-label={`${b.name} ${i + 1}`}
                              data-read={readInOpen.has(i + 1)}
                            >
                              {i + 1}
                            </Link>
                          </li>
                        ))}
                      </ul>
                      <button type="button" className="btn" onClick={() => void markBookRead(b.id)}>
                        Marcar livro inteiro como lido
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </main>
  );
}
