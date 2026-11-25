// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../../../src/App';
import { BibleProvider } from '../../../src/ui/BibleContext';
import { splitBrackets } from '../../../src/ui/reader/VerseText';
import { syntheticBundle } from '../../helpers/bundles';

const bundle = syntheticBundle(20, (b, c, v) => `Texto inventado ${b}.${c}.${v}.`);
bundle.books[39].chapters[5][12] = 'livra-nos do perigo [pois teu é o reino]!'; // Mateus 6:13 (inventado)

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <BibleProvider getState={async () => ({ status: 'ready', bundle })}>
        <AppRoutes />
      </BibleProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => localStorage.clear());

describe('splitBrackets', () => {
  it('splits bracketed segments', () => {
    expect(splitBrackets('livra-nos do perigo [pois teu é o reino]!')).toEqual([
      { text: 'livra-nos do perigo ', bracketed: false },
      { text: '[pois teu é o reino]', bracketed: true },
      { text: '!', bracketed: false },
    ]);
  });
  it('returns plain text untouched', () => {
    expect(splitBrackets('sem colchetes')).toEqual([{ text: 'sem colchetes', bracketed: false }]);
  });
});

describe('ChapterView', () => {
  it('renders the chapter title and verses', async () => {
    renderAt('/biblia/12/5');
    expect(await screen.findByRole('heading', { level: 1, name: '2 Reis 5' })).toBeInTheDocument();
    const v1 = screen.getByTestId('verse-1');
    expect(v1).toHaveTextContent('1');
    expect(v1).toHaveTextContent('Texto inventado 12.5.1.');
  });

  it('crosses books with next/previous chapter', async () => {
    renderAt('/biblia/12/25');
    await userEvent.click(await screen.findByRole('link', { name: /Próximo capítulo/ }));
    expect(await screen.findByRole('heading', { level: 1, name: '1 Crônicas 1' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: /Capítulo anterior/ }));
    expect(await screen.findByRole('heading', { level: 1, name: '2 Reis 25' })).toBeInTheDocument();
  });

  it('has no previous at Gênesis 1 and no next at Apocalipse 22', async () => {
    const { unmount } = renderAt('/biblia/1/1');
    await screen.findByRole('heading', { level: 1, name: 'Gênesis 1' });
    expect(screen.queryByRole('link', { name: /Capítulo anterior/ })).toBeNull();
    unmount();
    renderAt('/biblia/66/22');
    await screen.findByRole('heading', { level: 1, name: 'Apocalipse 22' });
    expect(screen.queryByRole('link', { name: /Próximo capítulo/ })).toBeNull();
  });

  it.each(['/biblia/12/99', '/biblia/abc/1', '/biblia/0/1', '/biblia/67/1'])('shows not found for %s', async (path) => {
    renderAt(path);
    expect(await screen.findByText('Capítulo não encontrado')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver os livros da Bíblia' })).toHaveAttribute('href', '/biblia');
  });

  it('explains bracketed text', async () => {
    renderAt('/biblia/40/6');
    const mark = await screen.findByText('[pois teu é o reino]');
    const note =
      'Trecho entre colchetes: ausente em alguns dos manuscritos mais antigos do Novo Testamento. A ARA o mantém entre colchetes.';
    expect(mark).toHaveAttribute('title', note);
    const describedBy = mark.getAttribute('aria-describedby')!;
    expect(document.getElementById(describedBy)).toHaveTextContent(note);
  });

  it('highlights the verse given by ?v=', async () => {
    renderAt('/biblia/43/3?v=16');
    expect(await screen.findByTestId('verse-16')).toHaveClass('highlight');
    expect(screen.getByTestId('verse-15')).not.toHaveClass('highlight');
  });

  it('remembers the last chapter opened', async () => {
    renderAt('/biblia/19/23');
    await screen.findByRole('heading', { level: 1, name: 'Salmos 23' });
    expect(JSON.parse(localStorage.getItem('reader:last')!)).toEqual({ bookId: 19, chapter: 23 });
  });

  it('has a side panel with Contexto, Minhas notas and Marcações', async () => {
    renderAt('/biblia/12/5');
    const panel = await screen.findByRole('complementary', { name: 'Painel de estudo' });
    expect(within(panel).getByText('Contexto em preparação.')).toBeInTheDocument();
    await userEvent.click(within(panel).getByRole('tab', { name: 'Minhas notas' }));
    expect(await within(panel).findByText('Nenhuma anotação neste capítulo.')).toBeInTheDocument();
    await userEvent.click(within(panel).getByRole('tab', { name: 'Marcações' }));
    expect(within(panel).getByText('Nenhuma marcação neste capítulo.')).toBeInTheDocument();
  });
});

describe('BookPicker', () => {
  it('lists books by testament and opens a chapter', async () => {
    renderAt('/biblia');
    expect(await screen.findByRole('heading', { name: 'Antigo Testamento' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Novo Testamento' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '2 Reis' }));
    await userEvent.click(screen.getByRole('link', { name: '2 Reis 5' }));
    expect(await screen.findByRole('heading', { level: 1, name: '2 Reis 5' })).toBeInTheDocument();
  });
});

describe('reading settings in the reader (also on phones)', () => {
  it('opens Ajustes de leitura and changes font size and theme', async () => {
    renderAt('/biblia/12/5');
    await userEvent.click(await screen.findByRole('button', { name: 'Ajustes de leitura' }));
    const box = screen.getByRole('group', { name: 'Ajustes de leitura' });
    const before = document.documentElement.style.getPropertyValue('--reading-size');
    await userEvent.click(within(box).getByRole('button', { name: 'Aumentar letra' }));
    expect(document.documentElement.style.getPropertyValue('--reading-size')).not.toBe(before);
    await userEvent.selectOptions(within(box).getByLabelText('Tema'), 'dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
