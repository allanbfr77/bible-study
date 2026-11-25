// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../../../src/App';
import { resetUserData } from '../../../src/data/db';
import { recentVisits } from '../../../src/data/history';
import { BibleProvider } from '../../../src/ui/BibleContext';
import { syntheticBundle } from '../../helpers/bundles';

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

const bar = () => screen.queryByRole('toolbar', { name: 'Ações dos versículos selecionados' });

describe('verse selection and marks', () => {
  it('selects verses and shows the toolbar with a count', async () => {
    renderAt('/biblia/12/5');
    const v3 = await screen.findByTestId('verse-3');
    await userEvent.click(v3);
    expect(v3).toHaveAttribute('aria-pressed', 'true');
    expect(bar()).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('verse-5'));
    expect(within(bar()!).getByText('2 versículos')).toBeInTheDocument();
  });

  it('highlights the selection and clears it', async () => {
    renderAt('/biblia/12/5');
    await userEvent.click(await screen.findByTestId('verse-3'));
    await userEvent.click(screen.getByTestId('verse-5'));
    await userEvent.click(within(bar()!).getByRole('button', { name: 'Marcar de verde' }));
    await waitFor(() => expect(screen.getByTestId('verse-3')).toHaveAttribute('data-highlight', 'verde'));
    expect(screen.getByTestId('verse-5')).toHaveAttribute('data-highlight', 'verde');
    expect(screen.getByTestId('verse-3')).toHaveAttribute('aria-pressed', 'false');
    expect(bar()).toBeNull();

    await userEvent.click(screen.getByTestId('verse-3'));
    await userEvent.click(within(bar()!).getByRole('button', { name: 'Remover marcação' }));
    await waitFor(() => expect(screen.getByTestId('verse-3')).not.toHaveAttribute('data-highlight'));
  });

  it('favorites a verse', async () => {
    renderAt('/biblia/12/5');
    await userEvent.click(await screen.findByTestId('verse-2'));
    await userEvent.click(within(bar()!).getByRole('button', { name: 'Favoritar' }));
    expect(await within(screen.getByTestId('verse-2')).findByRole('img', { name: 'Favorito' })).toBeInTheDocument();
  });

  it('toggles a verse off and clears with Escape', async () => {
    renderAt('/biblia/12/5');
    const v1 = await screen.findByTestId('verse-1');
    await userEvent.click(v1);
    await userEvent.click(v1);
    expect(v1).toHaveAttribute('aria-pressed', 'false');
    expect(bar()).toBeNull();
    await userEvent.click(v1);
    await userEvent.keyboard('{Escape}');
    expect(bar()).toBeNull();
  });

  it('selects with the keyboard', async () => {
    renderAt('/biblia/12/5');
    const v4 = await screen.findByTestId('verse-4');
    v4.focus();
    await userEvent.keyboard('{Enter}');
    expect(v4).toHaveAttribute('aria-pressed', 'true');
  });

  it('clears the selection when changing chapter', async () => {
    renderAt('/biblia/12/5');
    await userEvent.click(await screen.findByTestId('verse-2'));
    await userEvent.click(screen.getByRole('link', { name: /Próximo capítulo/ }));
    await screen.findByRole('heading', { level: 1, name: '2 Reis 6' });
    expect(screen.getByTestId('verse-2')).toHaveAttribute('aria-pressed', 'false');
    expect(bar()).toBeNull();
  });

  it('records the visit in the history', async () => {
    renderAt('/biblia/19/23');
    await screen.findByRole('heading', { level: 1, name: 'Salmos 23' });
    await waitFor(async () => expect((await recentVisits(1))[0]).toMatchObject({ bookId: 19, chapter: 23 }));
  });
});
