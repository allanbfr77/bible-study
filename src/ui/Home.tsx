import { Link } from 'react-router-dom';
import { formatReference } from '../bible/reference';
import { getLastPosition } from './lastPosition';

export function Home() {
  const last = getLastPosition();
  return (
    <main className="home">
      <h1>Bem-vindo de volta</h1>
      <Link className="continue-card" to={`/biblia/${last.bookId}/${last.chapter}`}>
        <span className="eyebrow">Continuar leitura</span>
        <span className="continue-ref">{formatReference(last)}</span>
      </Link>
    </main>
  );
}
