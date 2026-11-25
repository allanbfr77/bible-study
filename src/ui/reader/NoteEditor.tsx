import { useEffect, useRef, useState } from 'react';
import { formatReference } from '../../bible/reference';
import { deleteNote, saveNote } from '../../data/notes';
import type { Note } from '../../data/types';
import { readJSON, writeJSON } from '../storage';

export interface NoteTarget {
  bookId: number;
  chapter: number;
  verseStart: number;
  verseEnd: number;
  note?: Note;
}

export function noteReference(t: { bookId: number; chapter: number; verseStart: number; verseEnd: number }): string {
  return formatReference({
    bookId: t.bookId,
    chapter: t.chapter,
    verseStart: t.verseStart,
    verseEnd: t.verseEnd > t.verseStart ? t.verseEnd : undefined,
  });
}

/** Rascunho guardado enquanto se escreve: sobrevive ao gesto de voltar, à troca de tela e ao app fechado. */
const draftKey = (t: NoteTarget) =>
  `note-draft:${t.bookId}.${t.chapter}.${t.verseStart}-${t.verseEnd}:${t.note?.id ?? 'nova'}`;
const clearDraft = (t: NoteTarget) => writeJSON(draftKey(t), null);

type Mode = 'edit' | 'confirm-delete' | 'confirm-discard';

export function NoteEditor({ target, onClose }: { target: NoteTarget; onClose(): void }) {
  const original = target.note?.text ?? '';
  const [text, setText] = useState(() => readJSON<string | null>(draftKey(target), null) ?? original);
  const [mode, setMode] = useState<Mode>('edit');
  const [busy, setBusy] = useState(false);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const dirty = text !== original;
  const title = `Anotação — ${noteReference(target)}`;

  // Foco inicial só ao abrir (não a cada nova renderização).
  useEffect(() => {
    fieldRef.current?.focus();
  }, []);

  const requestClose = () => {
    if (dirty && text.trim()) setMode('confirm-discard');
    else {
      clearDraft(target);
      onClose();
    }
  };
  const closeRef = useRef(requestClose);
  closeRef.current = requestClose;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  function change(value: string) {
    setText(value);
    writeJSON(draftKey(target), value !== original ? value : null);
  }

  async function save() {
    if (busy) return;
    setBusy(true);
    await saveNote({
      id: target.note?.id,
      bookId: target.bookId,
      chapter: target.chapter,
      verseStart: target.verseStart,
      verseEnd: target.verseEnd,
      text,
    });
    clearDraft(target);
    onClose();
  }

  async function remove() {
    if (busy) return;
    setBusy(true);
    if (target.note) await deleteNote(target.note.id);
    clearDraft(target);
    onClose();
  }

  return (
    <div className="dialog-backdrop" onClick={requestClose}>
      <div
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="note-editor-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="note-editor-title">{title}</h2>
        <label htmlFor="note-text">Texto da anotação</label>
        <textarea id="note-text" ref={fieldRef} rows={6} value={text} onChange={(e) => change(e.target.value)} />
        {mode === 'confirm-delete' && (
          <div className="dialog-actions confirm">
            <span>Excluir esta anotação?</span>
            <button type="button" className="btn danger" onClick={remove}>
              Excluir
            </button>
            <button type="button" className="btn" onClick={() => setMode('edit')}>
              Cancelar
            </button>
          </div>
        )}
        {mode === 'confirm-discard' && (
          <div className="dialog-actions confirm">
            <span>Descartar o texto não salvo?</span>
            <button
              type="button"
              className="btn danger"
              onClick={() => {
                clearDraft(target);
                onClose();
              }}
            >
              Descartar
            </button>
            <button type="button" className="btn" onClick={() => setMode('edit')}>
              Continuar editando
            </button>
          </div>
        )}
        {mode === 'edit' && (
          <div className="dialog-actions">
            {target.note && (
              <button type="button" className="btn danger-outline" onClick={() => setMode('confirm-delete')}>
                Excluir
              </button>
            )}
            <span className="spacer" />
            <button type="button" className="btn" onClick={requestClose}>
              Cancelar
            </button>
            <button type="button" className="btn primary" disabled={!text.trim() || busy} onClick={save}>
              Salvar
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
