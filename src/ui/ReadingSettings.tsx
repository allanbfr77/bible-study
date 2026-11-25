import { useId } from 'react';
import { useSettings, type Theme } from './settings';

/** Tema e tamanho da letra. Usado na barra lateral (computador) e no botão "Aa" do leitor (celular). */
export function ReadingSettings({ className = 'settings', label = 'Preferências' }: { className?: string; label?: string }) {
  const s = useSettings();
  const id = useId();
  return (
    <div className={className} role="group" aria-label={label}>
      <label htmlFor={`${id}-theme`}>Tema</label>
      <select id={`${id}-theme`} value={s.theme} onChange={(e) => s.setTheme(e.target.value as Theme)}>
        <option value="system">Do sistema</option>
        <option value="light">Claro</option>
        <option value="dark">Escuro</option>
      </select>
      <div className="font-buttons">
        <button type="button" onClick={s.decreaseFont} aria-label="Diminuir letra">
          A−
        </button>
        <button type="button" onClick={s.increaseFont} aria-label="Aumentar letra">
          A+
        </button>
      </div>
    </div>
  );
}
