// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../../src/App';
import { exportData } from '../../src/data/backup';
import { resetUserData } from '../../src/data/db';
import { setHighlight, toggleFavorite } from '../../src/data/marks';
import { saveNote } from '../../src/data/notes';
import { BibleProvider } from '../../src/ui/BibleContext';
import { syntheticBundle } from '../helpers/bundles';

const bundle = syntheticBundle(8, (b, c, v) => `Texto inventado ${b}.${c}.${v}.`);

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <BibleProvider getState={async () => ({ status: 'ready', bundle })}>
        <AppRoutes />
      </BibleProvider>
    </MemoryRouter>,
  );
}

beforeEach(async () => {
  localStorage.clear();
  await resetUserData();
});

describe('notes page', () => {
  it('has the four tabs', async () => {
    renderAt('/notas');
    for (const name of ['Anotações', 'Marcações', 'Favoritos', 'Meus dados']) {
      expect(await screen.findByRole('tab', { name })).toBeInTheDocument();
    }
  });

  it('groups notes by book, searches without accents and links to the verse', async () => {
    await saveNote({ bookId: 43, chapter: 3, verseStart: 16, verseEnd: 16, text: 'Graça abundante' });
    await saveNote({ bookId: 1, chapter: 1, verseStart: 2, verseEnd: 4, text: 'Começo de tudo' });
    renderAt('/notas');
    const headings = await screen.findAllByRole('heading', { level: 3 });
    expect(headings.map((h) => h.textContent)).toEqual(['Gênesis', 'João']);
    expect(screen.getByRole('link', { name: /Gênesis 1:2-4/ })).toHaveAttribute('href', '/biblia/1/1?v=2');
    await userEvent.type(screen.getByLabelText('Buscar nas anotações'), 'graca');
    await waitFor(() => expect(screen.queryByText('Começo de tudo')).toBeNull());
    expect(screen.getByText('Graça abundante')).toBeInTheDocument();
  });

  it('lists highlights and favorites with the verse text', async () => {
    await setHighlight([{ bookId: 12, chapter: 5, verse: 3 }], 'azul');
    await toggleFavorite([{ bookId: 19, chapter: 23, verse: 1 }]);
    renderAt('/notas');
    await userEvent.click(await screen.findByRole('tab', { name: 'Marcações' }));
    const hl = await screen.findByRole('link', { name: /2 Reis 5:3/ });
    expect(hl.closest('li')).toHaveTextContent('azul');
    expect(hl.closest('li')).toHaveTextContent('Texto inventado 12.5.3.');
    await userEvent.click(screen.getByRole('tab', { name: 'Favoritos' }));
    const fav = await screen.findByRole('link', { name: /Salmos 23:1/ });
    expect(fav.closest('li')).toHaveTextContent('Texto inventado 19.23.1.');
  });
});

describe('Meus dados', () => {
  it('exports a dated JSON file', async () => {
    const created: Blob[] = [];
    URL.createObjectURL = vi.fn((b: Blob) => {
      created.push(b);
      return 'blob:teste';
    });
    URL.revokeObjectURL = vi.fn();
    const clicks: HTMLAnchorElement[] = [];
    const spy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicks.push(this);
    });
    await saveNote({ bookId: 1, chapter: 1, verseStart: 1, verseEnd: 1, text: 'x1' });
    renderAt('/notas');
    await userEvent.click(await screen.findByRole('tab', { name: 'Meus dados' }));
    await userEvent.click(screen.getByRole('button', { name: 'Exportar meus dados' }));
    await waitFor(() => expect(clicks).toHaveLength(1));
    expect(clicks[0].href).toBe('blob:teste');
    expect(clicks[0].download).toMatch(/^formacao-biblica-\d{4}-\d{2}-\d{2}\.json$/);
    expect(JSON.parse(await created[0].text()).app).toBe('formacao-biblica');
    spy.mockRestore();
  });

  it('imports a valid file and reports counts', async () => {
    await saveNote({ bookId: 1, chapter: 1, verseStart: 1, verseEnd: 1, text: 'Nota' });
    const file = JSON.stringify(await exportData());
    await resetUserData();
    renderAt('/notas');
    await userEvent.click(await screen.findByRole('tab', { name: 'Meus dados' }));
    await userEvent.upload(screen.getByLabelText('Importar uma cópia'), new File([file], 'copia.json', { type: 'application/json' }));
    expect(await screen.findByText('Importação concluída: 1 novos, 0 atualizados.')).toBeInTheDocument();
  });

  it('shows an error for an invalid file', async () => {
    renderAt('/notas');
    await userEvent.click(await screen.findByRole('tab', { name: 'Meus dados' }));
    await userEvent.upload(screen.getByLabelText('Importar uma cópia'), new File(['{quebrado'], 'x.json', { type: 'application/json' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Arquivo de cópia inválido');
  });
});

describe('persistent storage', () => {
  it('asks the browser to keep the data once', async () => {
    const persist = vi.fn().mockResolvedValue(true);
    Object.defineProperty(navigator, 'storage', { value: { persist }, configurable: true });
    renderAt('/');
    await screen.findByRole('link', { name: /Continuar leitura/ });
    await waitFor(() => expect(persist).toHaveBeenCalledTimes(1));
  });
});

describe('navigation', () => {
  it('has Notas in the menu', async () => {
    renderAt('/');
    const nav = await screen.findByRole('navigation', { name: 'Principal' });
    expect(within(nav).getByRole('link', { name: 'Notas' })).toHaveAttribute('href', '/notas');
  });
});

describe('import picker on Android', () => {
  it('does not restrict the file type (some Android pickers grey out .json)', async () => {
    renderAt('/notas');
    await userEvent.click(await screen.findByRole('tab', { name: 'Meus dados' }));
    expect(screen.getByLabelText('Importar uma cópia')).not.toHaveAttribute('accept');
  });
});
