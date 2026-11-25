import { useState, type FormEvent } from 'react';
import { CorruptBundleError, WrongPassphraseError } from '../bible/crypto';

interface Props {
  offline: boolean;
  onUnlock(passphrase: string): Promise<void>;
}

function messageFor(e: unknown): string {
  if (e instanceof WrongPassphraseError) return 'Frase-senha incorreta. Confira e tente de novo.';
  if (e instanceof CorruptBundleError) return 'Arquivo da Bíblia corrompido — recarregue a página.';
  return 'Não foi possível baixar a Bíblia. Verifique a internet e tente de novo.';
}

export function UnlockScreen({ offline, onUnlock }: Props) {
  const [passphrase, setPassphrase] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await onUnlock(passphrase);
    } catch (err) {
      setError(messageFor(err));
      setBusy(false);
    }
  }

  return (
    <main className="unlock">
      <div className="unlock-card">
        <h1>Formação Bíblica</h1>
        {offline ? (
          <p>Conecte-se à internet uma vez para baixar a Bíblia.</p>
        ) : (
          <form onSubmit={submit}>
            <label htmlFor="passphrase">Digite sua frase-senha</label>
            <p className="hint" id="passphrase-hint">
              Pedida apenas uma vez neste aparelho.
            </p>
            <input
              id="passphrase"
              type="password"
              autoComplete="current-password"
              aria-describedby="passphrase-hint"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              required
            />
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
            <button type="submit" className="btn primary" disabled={busy}>
              {busy ? 'Liberando…' : 'Liberar a Bíblia'}
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
