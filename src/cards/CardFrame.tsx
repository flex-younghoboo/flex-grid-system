import type { MouseEvent, ReactNode } from 'react';
import type { CardType } from '../types';

interface Props {
  type: CardType;
  title: string;
  children: ReactNode;
  onRemove?: () => void;
  showRemove?: boolean;
  headerExtra?: ReactNode;
  headerLead?: ReactNode;
}

const TYPE_COLORS: Record<CardType, string> = {
  kpi: '#2161dc',
  chart: '#09bb1b',
  table: '#f24b17',
  text: '#102a5c',
  stack: '#8a36ff',
  title: '#646f7a',
};

export function CardFrame({ type, title, children, onRemove, showRemove = true, headerExtra, headerLead }: Props) {
  const handleRemove = (e: MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    onRemove?.();
  };

  return (
    <div className="card-frame">
      <div className="card-header">
        {headerLead}
        <span className="card-type-dot" style={{ backgroundColor: TYPE_COLORS[type] }} />
        <span className="card-title">{title}</span>
        <span className="card-type-label">{type.toUpperCase()}</span>
        {headerExtra}
        {showRemove && onRemove && (
          <button
            className="card-remove no-drag"
            onClick={handleRemove}
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            aria-label="remove"
          >
            ×
          </button>
        )}
      </div>
      <div className="card-body">{children}</div>
    </div>
  );
}
