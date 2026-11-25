import { useState } from 'react';

const TABS = [
  { id: 'contexto', label: 'Contexto', body: 'Contexto em preparação.' },
  { id: 'notas', label: 'Minhas notas', body: 'Disponível em breve.' },
  { id: 'marcacoes', label: 'Marcações', body: 'Disponível em breve.' },
] as const;

export function SidePanel({ open, onClose }: { open: boolean; onClose(): void }) {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('contexto');
  const current = TABS.find((t) => t.id === tab)!;
  return (
    <aside className={`side-panel${open ? ' open' : ''}`} aria-label="Painel de estudo">
      <div className="sheet-grip only-mobile" aria-hidden="true" />
      <div className="tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            id={`tab-${t.id}`}
            aria-selected={t.id === tab}
            aria-controls="panel-body"
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
        <button className="close-panel only-mobile" onClick={onClose} aria-label="Fechar painel">
          ×
        </button>
      </div>
      <div className="panel-body" id="panel-body" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        <p className="muted">{current.body}</p>
      </div>
    </aside>
  );
}
