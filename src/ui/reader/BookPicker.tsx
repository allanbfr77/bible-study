import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BOOKS } from '../../bible/books';

export function BookPicker() {
  const [openBook, setOpenBook] = useState<number | null>(null);
  return (
    <main className="book-picker">
      {([1, 2] as const).map((t) => (
        <section key={t}>
          <h2>{t === 1 ? 'Antigo Testamento' : 'Novo Testamento'}</h2>
          <div className="book-grid">
            {BOOKS.filter((b) => b.testament === t).map((b) => (
              <div key={b.id} className="book-item">
                <button
                  type="button"
                  className={openBook === b.id ? 'book-btn open' : 'book-btn'}
                  aria-expanded={openBook === b.id}
                  onClick={() => setOpenBook(openBook === b.id ? null : b.id)}
                >
                  {b.name}
                </button>
                {openBook === b.id && (
                  <div className="chapter-grid">
                    {Array.from({ length: b.chapterCount }, (_, i) => (
                      <Link key={i} to={`/biblia/${b.id}/${i + 1}`} aria-label={`${b.name} ${i + 1}`}>
                        {i + 1}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}
