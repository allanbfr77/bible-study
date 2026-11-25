// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../../../src/App';
import { resetUserData } from '../../../src/data/db';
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

const panel = () => screen.getByRole('complementary', { name: 'Painel de estudo' });
const bar = () => screen.getByRole('toolbar', { name: 'Ações dos versículos selecionados' });

async function writeNote(text: string) {
  await userEvent.click(await screen.findByTestId('verse-4'));
  await userEvent.click(screen.getByTestId('verse-7'));
  await userEvent.click(within(bar()).getByRole('button', { name: 'Anotar' }));
  const dialog = screen.getByRole('dialog', { name: 'Anotação — 2 Reis 5:4-7' });
  await userEvent.type(within(dialog).getByLabelText('Texto da anotação'), text);
  return dialog;
}

describe('notes in the reader', () => {
  it('saves a passage note, marks verses and lists it in the panel', async () => {
    renderAt('/biblia/12/5');
    const dialog = await writeNote('Minha reflexão');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await waitFor(() => expect(within(screen.getByTestId('verse-4')).getByRole('img', { name: 'Tem anotação' })).toBeInTheDocument());
    expect(within(screen.getByTestId('verse-7')).getByRole('img', { name: 'Tem anotação' })).toBeInTheDocument();
    expect(within(screen.getByTestId('verse-3')).queryByRole('img', { name: 'Tem anotação' })).toBeNull();
    await userEvent.click(within(panel()).getByRole('tab', { name: 'Minhas notas' }));
    const item = await within(panel()).findByRole('button', { name: /5:4-7/ });
    expect(item).toHaveTextContent('Minha reflexão');
  });

  it('edits and deletes a note after confirmation', async () => {
    renderAt('/biblia/12/5');
    await userEvent.click(within(await writeNote('Antes')).getByRole('button', { name: 'Salvar' }));
    await userEvent.click(within(panel()).getByRole('tab', { name: 'Minhas notas' }));
    await userEvent.click(await within(panel()).findByRole('button', { name: /5:4-7/ }));
    let dialog = screen.getByRole('dialog');
    const field = within(dialog).getByLabelText('Texto da anotação');
    expect(field).toHaveValue('Antes');
    await userEvent.clear(field);
    await userEvent.type(field, 'Depois');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    expect(await within(panel()).findByText('Depois')).toBeInTheDocument();

    await userEvent.click(within(panel()).getByRole('button', { name: /5:4-7/ }));
    dialog = screen.getByRole('dialog');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }));
    expect(within(dialog).getByText('Excluir esta anotação?')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Excluir' }));
    expect(await within(panel()).findByText('Nenhuma anotação neste capítulo.')).toBeInTheDocument();
  });

  it('shows note text literally, never as HTML', async () => {
    renderAt('/biblia/12/5');
    const dialog = await writeNote('<script>alert(1)</script><b>x</b>');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Salvar' }));
    await userEvent.click(within(panel()).getByRole('tab', { name: 'Minhas notas' }));
    const item = await within(panel()).findByRole('button', { name: /5:4-7/ });
    expect(item).toHaveTextContent('<script>alert(1)</script><b>x</b>');
    expect(item.querySelector('b, script')).toBeNull();
  });

  it('disables Salvar for empty text and closes with Escape', async () => {
    renderAt('/biblia/12/5');
    const dialog = await writeNote('   ');
    expect(within(dialog).getByRole('button', { name: 'Salvar' })).toBeDisabled();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('lists highlights and favorites in the Marcações tab', async () => {
    renderAt('/biblia/12/5');
    await screen.findByTestId('verse-1');
    await userEvent.click(within(panel()).getByRole('tab', { name: 'Marcações' }));
    expect(within(panel()).getByText('Nenhuma marcação neste capítulo.')).toBeInTheDocument();
    await userEvent.click(screen.getByTestId('verse-3'));
    await userEvent.click(within(bar()).getByRole('button', { name: 'Marcar de verde' }));
    await userEvent.click(screen.getByTestId('verse-2'));
    await userEvent.click(within(bar()).getByRole('button', { name: 'Favoritar' }));
    expect(await within(panel()).findByText('5:3 — verde')).toBeInTheDocument();
    expect(await within(panel()).findByText('5:2 — favorito')).toBeInTheDocument();
  });

  it('shows the empty notes message', async () => {
    renderAt('/biblia/12/5');
    await screen.findByTestId('verse-1');
    await userEvent.click(within(panel()).getByRole('tab', { name: 'Minhas notas' }));
    expect(await within(panel()).findByText('Nenhuma anotação neste capítulo.')).toBeInTheDocument();
  });
});

describe('note editor safety (review fixes)', () => {
  it('asks before discarding unsaved text on Escape, Cancelar or backdrop', async () => {
    renderAt('/biblia/12/5');
    const dialog = await writeNote('Texto importante');
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(within(dialog).getByText('Descartar o texto não salvo?')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Continuar editando' }));
    expect(within(dialog).getByLabelText('Texto da anotação')).toHaveValue('Texto importante');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'Descartar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes without asking when nothing changed', async () => {
    renderAt('/biblia/12/5');
    await userEvent.click(await screen.findByTestId('verse-1'));
    await userEvent.click(within(bar()).getByRole('button', { name: 'Anotar' }));
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('keeps a draft when the reader is left and restores it', async () => {
    const first = renderAt('/biblia/12/5');
    await writeNote('Rascunho em andamento');
    first.unmount();
    renderAt('/biblia/12/5');
    await userEvent.click(await screen.findByTestId('verse-4'));
    await userEvent.click(screen.getByTestId('verse-7'));
    await userEvent.click(within(bar()).getByRole('button', { name: 'Anotar' }));
    expect(within(screen.getByRole('dialog')).getByLabelText('Texto da anotação')).toHaveValue('Rascunho em andamento');
  });

  it('saves only once on a double tap', async () => {
    renderAt('/biblia/12/5');
    const dialog = await writeNote('Uma vez só');
    const save = within(dialog).getByRole('button', { name: 'Salvar' });
    fireEvent.click(save);
    fireEvent.click(save);
    const { listNotes } = await import('../../../src/data/notes');
    await waitFor(async () => expect((await listNotes()).length).toBe(1));
    await new Promise((r) => setTimeout(r, 50));
    expect((await listNotes()).length).toBe(1);
  });

  it('does not steal focus back to the text field when data changes', async () => {
    renderAt('/biblia/12/5');
    const dialog = await writeNote('Foco');
    const cancel = within(dialog).getByRole('button', { name: 'Cancelar' });
    cancel.focus();
    const { setHighlight } = await import('../../../src/data/marks');
    await setHighlight([{ bookId: 12, chapter: 5, verse: 1 }], 'azul');
    await waitFor(() => expect(screen.getByTestId('verse-1')).toHaveAttribute('data-highlight', 'azul'));
    expect(document.activeElement).toBe(cancel);
  });
});
