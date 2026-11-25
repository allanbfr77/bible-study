import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatReference } from '../bible/reference';
import { useRecentVisits } from '../data/history';
import { continuePosition, progressLabel, useReadingStats, useReadSet } from '../data/reading';
import { getLastPosition } from './lastPosition';
import { START_CHOSEN_KEY, StartPointCard } from './progress/StartPointCard';
import { readJSON } from './storage';

export function Home() {
  const readSet = useReadSet();
  const stats = useReadingStats();
  const recent = useRecentVisits(5);
  const [startChosen, setStartChosen] = useState(() => readJSON<boolean>(START_CHOSEN_KEY, false));
  const target = continuePosition(getLastPosition(), (p) => !!readSet?.has(`${p.bookId}.${p.chapter}`));
  const showStart = !startChosen && stats !== undefined && stats.read === 0;

  return (
    <main className="home">
      <h1>Bem-vindo de volta</h1>
      {showStart && <StartPointCard onDone={() => setStartChosen(true)} />}
      <Link className="continue-card" to={`/biblia/${target.bookId}/${target.chapter}`}>
        <span className="eyebrow">Continuar leitura</span>
        <span className="continue-ref">{formatReference(target)}</span>
      </Link>
      {stats && (
        <p className="progress-summary">
          <Link to="/progresso">Progresso: {progressLabel(stats.read)}</Link>
        </p>
      )}
      {recent.length > 0 && (
        <section className="recent">
          <h2>Abertos recentemente</h2>
          <ul aria-label="Abertos recentemente">
            {recent.map((r) => (
              <li key={r.id}>
                <Link to={`/biblia/${r.bookId}/${r.chapter}`}>{formatReference(r)}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
