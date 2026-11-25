import { useState } from 'react';
import type { ChapterMarks } from '../../data/marks';
import type { Note } from '../../data/types';
import { noteReference } from './NoteEditor';

type Tab = 'contexto' | 'notas' | 'marcacoes';
const TABS: { id: Tab; label: string }[] = [
  { id: 'contexto', label: 'Contexto' },
  { id: 'notas', label: 'Minhas notas' },
  { id: 'marcacoes', label: 'Marcações' },
];

interface Props {
  open: boolean;
  onClose(): void;
  chapter: number;
  notes: Note[];
  marks: ChapterMarks;
  onEditNote(note: Note): void;
}

export function SidePanel({ open, onClose, chapter, notes, marks, onEditNote }: Props) {
  const [tab, setTab] = useState<Tab>('contexto');
  const markItems = [
    ...[...marks.highlights].map(([verse, color]) => ({ verse, label: `${chapter}:${verse} — ${color}` })),
    ...[...marks.favorites].map((verse) => ({ verse, label: `${chapter}:${verse} — favorito` })),
  ].sort((a, b) => a.verse - b.verse);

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
        {tab === 'contexto' && <p className="muted">Contexto em preparação.</p>}
        {tab === 'notas' &&
          (notes.length === 0 ? (
            <p className="muted">Nenhuma anotação neste capítulo.</p>
          ) : (
            <ul className="panel-list">
              {notes.map((n) => (
                <li key={n.id}>
                  <button type="button" className="note-item" onClick={() => onEditNote(n)}>
                    <span className="note-ref">{noteReference(n)}</span>
                    <span className="note-text">{n.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          ))}
        {tab === 'marcacoes' &&
          (markItems.length === 0 ? (
            <p className="muted">Nenhuma marcação neste capítulo.</p>
          ) : (
            <ul className="panel-list">
              {markItems.map((m) => (
                <li key={m.label}>{m.label}</li>
              ))}
            </ul>
          ))}
      </div>
    </aside>
  );
}
