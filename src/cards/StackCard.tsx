import type { MouseEvent } from 'react';
import { CardFrame } from './CardFrame';
import { KPICard } from './KPICard';
import { ChartCard } from './ChartCard';
import { TableCard } from './TableCard';
import { TextCard } from './TextCard';
import type { CardInstance, ChildCardType } from '../types';

interface Props {
  card: CardInstance;
  locked: boolean;
  showRemove?: boolean;
  onRemove?: () => void;
  onAddChild: (type: ChildCardType) => void;
  onRemoveChild: (childId: string) => void;
  onToggleDirection: () => void;
}

const CHILD_TYPES: { type: ChildCardType; label: string }[] = [
  { type: 'kpi', label: 'KPI' },
  { type: 'chart', label: 'Chart' },
  { type: 'table', label: 'Table' },
  { type: 'text', label: 'Text' },
];

function stop(e: MouseEvent) {
  e.stopPropagation();
}

export function StackCard({
  card,
  locked,
  showRemove,
  onRemove,
  onAddChild,
  onRemoveChild,
  onToggleDirection,
}: Props) {
  const direction = card.direction ?? 'row';
  const children = card.children ?? [];

  return (
    <CardFrame
      type="stack"
      title={`${card.title}`}
      onRemove={onRemove}
      showRemove={showRemove}
      headerExtra={
        !locked && (
          <button
            className="stack-dir-btn no-drag"
            onClick={(e) => {
              stop(e);
              onToggleDirection();
            }}
            onMouseDown={stop}
            onPointerDown={stop}
            title="방향 전환"
          >
            {direction === 'row' ? '⇆ row' : '⇵ col'}
          </button>
        )
      }
    >
      <div className={`stack-body stack-${direction}`}>
        {children.length === 0 ? (
          <div className="stack-empty">{locked ? '비어있음' : '아래 + 버튼으로 자식 추가'}</div>
        ) : (
          children.map((child) => (
            <div key={child.id} className="stack-child">
              {renderChild(child)}
              {!locked && (
                <button
                  className="stack-child-remove no-drag"
                  onClick={(e) => {
                    stop(e);
                    onRemoveChild(child.id);
                  }}
                  onMouseDown={stop}
                  onPointerDown={stop}
                  title="자식 제거"
                >
                  ×
                </button>
              )}
            </div>
          ))
        )}
      </div>
      {!locked && (
        <div className="stack-toolbar no-drag" onMouseDown={stop} onPointerDown={stop}>
          {CHILD_TYPES.map((t) => (
            <button
              key={t.type}
              onClick={(e) => {
                stop(e);
                onAddChild(t.type);
              }}
            >
              + {t.label}
            </button>
          ))}
        </div>
      )}
    </CardFrame>
  );
}

function renderChild(child: CardInstance) {
  switch (child.type) {
    case 'kpi':
      return <KPICard title={child.title} showRemove={false} />;
    case 'chart':
      return <ChartCard title={child.title} showRemove={false} />;
    case 'table':
      return <TableCard title={child.title} showRemove={false} />;
    case 'text':
      return <TextCard title={child.title} showRemove={false} />;
    default:
      return null;
  }
}
