// @vitest-environment jsdom
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../../src/App';
import { resetUserData } from '../../src/data/db';
import { recordVisit } from '../../src/data/history';
import { readingStats, setChapterRead } from '../../src/data/reading';
import { BibleProvider } from '../../src/ui/BibleContext';
import { syntheticBundle } from '../helpers/bundles';

const bundle = syntheticBundle(4, (b, c, v) => `Texto inventado ${b}.${c}.${v}.`);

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

describe('mark as read', () => {
  it('toggles the chapter read state', async () => {
    renderAt('/biblia/12/5');
    const btn = await screen.findByRole('button', { name: 'Marcar como lido' });
    await userEvent.click(btn);
    const done = await screen.findByRole('button', { name: 'Lido ✓' });
    expect(done).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(done);
    expect(await screen.findByRole('button', { name: 'Marcar como lido' })).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('start point card', () => {
  it('confirms 2 Reis 1 and marks the 313 previous chapters', async () => {
    renderAt('/');
    const card = await screen.findByRole('region', { name: 'Onde você parou na leitura?' });
    expect(within(card).getByLabelText('Livro')).toHaveValue('12');
    expect(within(card).getByLabelText('Capítulo')).toHaveValue('1');
    await userEvent.click(within(card).getByRole('button', { name: 'Confirmar' }));
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Onde você parou na leitura?' })).toBeNull());
    expect((await readingStats()).read).toBe(313);
    expect(await screen.findByText('Progresso: 313 de 1.189 capítulos (26%)')).toBeInTheDocument();
  });

  it('can start from the beginning and never shows again', async () => {
    const { unmount } = renderAt('/');
    const card = await screen.findByRole('region', { name: 'Onde você parou na leitura?' });
    await userEvent.click(within(card).getByRole('button', { name: 'Começar do início' }));
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Onde você parou na leitura?' })).toBeNull());
    expect((await readingStats()).read).toBe(0);
    unmount();
    renderAt('/');
    await screen.findByRole('link', { name: /Continuar leitura/ });
    expect(screen.queryByRole('region', { name: 'Onde você parou na leitura?' })).toBeNull();
  });
});

describe('home', () => {
  it('continues at the next unread chapter', async () => {
    localStorage.setItem('reader:last', JSON.stringify({ bookId: 12, chapter: 5 }));
    await setChapterRead(12, 5, true);
    renderAt('/');
    await waitFor(() => expect(screen.getByRole('link', { name: /Continuar leitura/ })).toHaveAttribute('href', '/biblia/12/6'));
  });

  it('lists recently opened chapters', async () => {
    await recordVisit(19, 23);
    await recordVisit(43, 3);
    renderAt('/');
    const list = await screen.findByRole('list', { name: 'Abertos recentemente' });
    await waitFor(() => expect(within(list).getAllByRole('link').map((a) => a.textContent)).toEqual(['João 3', 'Salmos 23']));
  });
});

describe('progress page', () => {
  it('shows totals per book and the chapter grid', async () => {
    await setChapterRead(12, 1, true);
    await setChapterRead(12, 2, true);
    renderAt('/progresso');
    expect(await screen.findByRole('heading', { name: 'Sua leitura da Bíblia' })).toBeInTheDocument();
    const book = await screen.findByRole('button', { name: /2 Reis.*2\/25/ });
    await userEvent.click(book);
    const grid = screen.getByRole('list', { name: 'Capítulos de 2 Reis' });
    expect(within(grid).getByRole('link', { name: '2 Reis 1' })).toHaveAttribute('data-read', 'true');
    expect(within(grid).getByRole('link', { name: '2 Reis 3' })).toHaveAttribute('data-read', 'false');
    await userEvent.click(screen.getByRole('button', { name: 'Marcar livro inteiro como lido' }));
    await waitFor(async () => expect((await readingStats()).byBook.get(12)).toBe(25));
  });

  it('floors the percentage (1188 of 1189 is 99%)', async () => {
    const { markAllBefore } = await import('../../src/data/reading');
    await markAllBefore({ bookId: 66, chapter: 22 });
    renderAt('/progresso');
    expect(await screen.findByText(/1\.188 de 1\.189 capítulos \(99%\)/)).toBeInTheDocument();
  });
});
