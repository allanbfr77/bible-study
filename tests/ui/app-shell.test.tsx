// @vitest-environment jsdom
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { CorruptBundleError, WrongPassphraseError } from '../../src/bible/crypto';
import type { BibleState } from '../../src/bible/store';
import { BibleProvider } from '../../src/ui/BibleContext';
import { AppRoutes } from '../../src/App';
import { tinyBundle } from '../helpers/bundles';

function renderApp(getState: () => Promise<BibleState>, unlock = vi.fn(), path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <BibleProvider getState={getState} unlock={unlock}>
        <AppRoutes />
      </BibleProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.style.removeProperty('--reading-size');
});

describe('unlock flow', () => {
  it('asks for the passphrase when locked', async () => {
    renderApp(async () => ({ status: 'locked' }));
    expect(await screen.findByLabelText('Digite sua frase-senha')).toBeInTheDocument();
  });

  it('shows an error on a wrong passphrase and keeps the field', async () => {
    const unlock = vi.fn().mockRejectedValue(new WrongPassphraseError());
    renderApp(async () => ({ status: 'locked' }), unlock);
    await userEvent.type(await screen.findByLabelText('Digite sua frase-senha'), 'frase errada mas longa');
    await userEvent.click(screen.getByRole('button', { name: 'Liberar a Bíblia' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Frase-senha incorreta');
    expect(screen.getByLabelText('Digite sua frase-senha')).toBeEnabled();
  });

  it('shows a corrupt-file message', async () => {
    const unlock = vi.fn().mockRejectedValue(new CorruptBundleError('x'));
    renderApp(async () => ({ status: 'locked' }), unlock);
    await userEvent.type(await screen.findByLabelText('Digite sua frase-senha'), 'um dois tres quatro');
    await userEvent.click(screen.getByRole('button', { name: 'Liberar a Bíblia' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Arquivo da Bíblia corrompido — recarregue a página');
  });

  it('asks to connect once when offline and never loaded', async () => {
    renderApp(async () => ({ status: 'offline-never-loaded' }));
    expect(await screen.findByText('Conecte-se à internet uma vez para baixar a Bíblia.')).toBeInTheDocument();
  });

  it('opens the app after a successful unlock', async () => {
    const unlock = vi.fn().mockResolvedValue(tinyBundle);
    renderApp(async () => ({ status: 'locked' }), unlock);
    await userEvent.type(await screen.findByLabelText('Digite sua frase-senha'), 'um dois tres quatro');
    await userEvent.click(screen.getByRole('button', { name: 'Liberar a Bíblia' }));
    expect(await screen.findByRole('link', { name: /Continuar leitura/ })).toBeInTheDocument();
  });
});

describe('home and settings', () => {
  const ready = async (): Promise<BibleState> => ({ status: 'ready', bundle: tinyBundle });

  it('continues reading at 2 Reis 1 by default', async () => {
    renderApp(ready);
    expect(await screen.findByRole('link', { name: /Continuar leitura/ })).toHaveAttribute('href', '/biblia/12/1');
  });

  it('continues at the last read chapter', async () => {
    localStorage.setItem('reader:last', JSON.stringify({ bookId: 43, chapter: 3 }));
    renderApp(ready);
    const link = await screen.findByRole('link', { name: /Continuar leitura/ });
    expect(link).toHaveAttribute('href', '/biblia/43/3');
    expect(link).toHaveTextContent('João 3');
  });

  it('switches theme', async () => {
    renderApp(ready);
    await userEvent.selectOptions(await screen.findByLabelText('Tema'), 'dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    await userEvent.selectOptions(screen.getByLabelText('Tema'), 'light');
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it('adjusts reading size within 0.875–1.5rem', async () => {
    renderApp(ready);
    const bigger = await screen.findByRole('button', { name: 'Aumentar letra' });
    for (let i = 0; i < 10; i++) await userEvent.click(bigger);
    expect(document.documentElement.style.getPropertyValue('--reading-size')).toBe('1.5rem');
    const smaller = screen.getByRole('button', { name: 'Diminuir letra' });
    for (let i = 0; i < 10; i++) await userEvent.click(smaller);
    expect(document.documentElement.style.getPropertyValue('--reading-size')).toBe('0.875rem');
  });

  it('survives a localStorage that throws', async () => {
    const spy = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    const spy2 = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    renderApp(ready);
    expect(await screen.findByRole('link', { name: /Continuar leitura/ })).toBeInTheDocument();
    await userEvent.selectOptions(screen.getByLabelText('Tema'), 'dark');
    await waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'));
    spy.mockRestore();
    spy2.mockRestore();
  });
});
