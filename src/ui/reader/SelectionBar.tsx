import { HIGHLIGHT_COLORS, type HighlightColor } from '../../data/types';

interface Props {
  count: number;
  onColor(color: HighlightColor): void;
  onClearColor(): void;
  onFavorite(): void;
  onAddNote(): void;
  onCancel(): void;
}

export function SelectionBar({ count, onColor, onClearColor, onFavorite, onAddNote, onCancel }: Props) {
  return (
    <div className="selection-bar" role="toolbar" aria-label="Ações dos versículos selecionados">
      <span className="selection-count">{count === 1 ? '1 versículo' : `${count} versículos`}</span>
      <div className="color-swatches">
        {HIGHLIGHT_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            className="swatch"
            data-color={c}
            aria-label={`Marcar de ${c}`}
            title={`Marcar de ${c}`}
            onClick={() => onColor(c)}
          />
        ))}
      </div>
      <button type="button" className="bar-btn" onClick={onClearColor}>
        Remover marcação
      </button>
      <button type="button" className="bar-btn" onClick={onFavorite}>
        Favoritar
      </button>
      <button type="button" className="bar-btn" onClick={onAddNote}>
        Anotar
      </button>
      <button type="button" className="bar-btn" onClick={onCancel}>
        Cancelar
      </button>
    </div>
  );
}
