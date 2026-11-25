// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../../../src/App';
import { BibleProvider } from '../../../src/ui/BibleContext';
import { syntheticBundle } from '../../helpers/bundles';

// "graça" aparece no v1 de todo capítulo (1.189 ocorrências); "esperança" só em João 3:16 e Gênesis 1:2.
const bundle = syntheticBundle(16, (b, c, v) => (v === 1 ? `A graça do capítulo ${c}.` : `Texto ${b}.${c}.${v}.`));
bundle.books[42].chapters[2][15] = 'Uma frase de esperança inventada.';
bundle.books[0].chapters[0][1] = 'Outra esperança no começo.';

function renderAt(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <BibleProvider getState={async () => ({ status: 'ready', bundle })}>
        <AppRoutes />
      </BibleProvider>
    </MemoryRouter>,
  );
}

const searchBox = () => screen.findAllByRole('searchbox').then((s) => s[0]);

describe('search bar', () => {
  it('jumps to a verse reference', async () => {
    renderAt();
    await userEvent.type(await searchBox(), 'Jo 3.16{Enter}');
    expect(await screen.findByRole('heading', { level: 1, name: 'João 3' })).toBeInTheDocument();
    expect(screen.getByTestId('verse-16')).toHaveClass('highlight');
  });

  it('jumps to Jó when typed with accent', async () => {
    renderAt();
    await userEvent.type(await searchBox(), 'Jó 1{Enter}');
    expect(await screen.findByRole('heading', { level: 1, name: 'Jó 1' })).toBeInTheDocument();
  });

  it('searches text and opens a result', async () => {
    renderAt();
    await userEvent.type(await searchBox(), 'esperanca{Enter}');
    const results = await screen.findByRole('list', { name: 'Resultados da busca' });
    const items = within(results).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Gênesis 1:2');
    await userEvent.click(within(items[1]).getByRole('link', { name: /João 3:16/ }));
    expect(await screen.findByRole('heading', { level: 1, name: 'João 3' })).toBeInTheDocument();
  });
});

describe('search results page', () => {
  it('filters by testament and book', async () => {
    renderAt('/busca?q=esperanca');
    await screen.findByRole('list', { name: 'Resultados da busca' });
    await userEvent.selectOptions(screen.getByLabelText('Testamento'), '2');
    expect(within(screen.getByRole('list', { name: 'Resultados da busca' })).getAllByRole('listitem')).toHaveLength(1);
    await userEvent.selectOptions(screen.getByLabelText('Testamento'), '');
    await userEvent.selectOptions(screen.getByLabelText('Livro'), '1');
    expect(within(screen.getByRole('list', { name: 'Resultados da busca' })).getAllByRole('listitem')[0]).toHaveTextContent(
      'Gênesis 1:2',
    );
  });

  it('caps at 500 and pages results by 100', async () => {
    renderAt('/busca?q=graca');
    expect(await screen.findByText('Mostrando 500 de 1189 resultados')).toBeInTheDocument();
    const list = screen.getByRole('list', { name: 'Resultados da busca' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(100);
    await userEvent.click(screen.getByRole('button', { name: 'Mostrar mais' }));
    expect(within(list).getAllByRole('listitem')).toHaveLength(200);
  });

  it('asks for at least 2 letters', async () => {
    renderAt('/busca?q=a');
    expect(await screen.findByText('Digite ao menos 2 letras.')).toBeInTheDocument();
  });

  it('says when nothing is found', async () => {
    renderAt('/busca?q=inexistentexyz');
    expect(await screen.findByText('Nenhum versículo encontrado.')).toBeInTheDocument();
  });
});
