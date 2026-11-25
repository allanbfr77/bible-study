import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { readJSON, writeJSON } from './storage';

export type Theme = 'light' | 'dark' | 'system';
export const FONT_MIN = 0.875;
export const FONT_MAX = 1.5;
const FONT_STEP = 0.125;

interface Settings {
  theme: Theme;
  fontScale: number;
}
interface SettingsApi extends Settings {
  setTheme(t: Theme): void;
  increaseFont(): void;
  decreaseFont(): void;
}

const KEY = 'settings';
const DEFAULTS: Settings = { theme: 'system', fontScale: 1.125 };
const Ctx = createContext<SettingsApi | null>(null);

function systemPrefersDark(): boolean {
  try {
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  } catch {
    return false;
  }
}

const clamp = (n: number) => Math.min(FONT_MAX, Math.max(FONT_MIN, Math.round(n / FONT_STEP) * FONT_STEP));

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(() => ({ ...DEFAULTS, ...readJSON<Partial<Settings>>(KEY, {}) }));

  useEffect(() => {
    writeJSON(KEY, settings);
    const root = document.documentElement;
    root.dataset.theme = settings.theme === 'system' ? (systemPrefersDark() ? 'dark' : 'light') : settings.theme;
    root.style.setProperty('--reading-size', `${settings.fontScale}rem`);
  }, [settings]);

  const api: SettingsApi = {
    ...settings,
    setTheme: (theme) => setSettings((s) => ({ ...s, theme })),
    increaseFont: () => setSettings((s) => ({ ...s, fontScale: clamp(s.fontScale + FONT_STEP) })),
    decreaseFont: () => setSettings((s) => ({ ...s, fontScale: clamp(s.fontScale - FONT_STEP) })),
  };
  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useSettings(): SettingsApi {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSettings fora do SettingsProvider');
  return ctx;
}
