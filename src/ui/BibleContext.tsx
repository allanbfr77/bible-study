import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createSearchIndex, type SearchIndex } from '../bible/search';
import { getBibleState, unlockBible, type BibleState } from '../bible/store';
import type { BibleBundle } from '../bible/types';
import { UnlockScreen } from './UnlockScreen';

interface BibleApi {
  bundle: BibleBundle;
  index: SearchIndex;
}

const Ctx = createContext<BibleApi | null>(null);

interface Props {
  children: ReactNode;
  getState?: () => Promise<BibleState>;
  unlock?: (passphrase: string) => Promise<BibleBundle>;
}

export function BibleProvider({ children, getState = () => getBibleState(), unlock = (p) => unlockBible(p) }: Props) {
  const [state, setState] = useState<BibleState | 'loading'>('loading');

  useEffect(() => {
    let alive = true;
    getState().then(
      (s) => alive && setState(s),
      () => alive && setState({ status: 'locked' }),
    );
    return () => {
      alive = false;
    };
  }, []); // carregado uma única vez

  const bundle = state !== 'loading' && state.status === 'ready' ? state.bundle : null;
  const api = useMemo(() => (bundle ? { bundle, index: createSearchIndex(bundle) } : null), [bundle]);

  if (state === 'loading') return <p className="center-message">Carregando…</p>;
  if (!api) {
    return (
      <UnlockScreen
        offline={state.status === 'offline-never-loaded'}
        onUnlock={async (p) => setState({ status: 'ready', bundle: await unlock(p) })}
      />
    );
  }
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useBible(): BibleApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useBible fora do BibleProvider');
  return ctx;
}
