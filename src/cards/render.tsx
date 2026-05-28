import type { ReactNode } from 'react';
import { ChartCard } from './ChartCard';
import { KPICard } from './KPICard';
import { TableCard } from './TableCard';
import { TextCard } from './TextCard';
import { StackCard } from './StackCard';
import type { CardInstance, ChildCardType } from '../types';

export interface StackHandlers {
  onAddChild: (stackId: string, type: ChildCardType) => void;
  onRemoveChild: (stackId: string, childId: string) => void;
  onToggleDirection: (stackId: string) => void;
}

export function hashId(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return h || 1;
}

export function renderCardContent(
  card: CardInstance,
  onRemove: () => void,
  locked: boolean,
  kiosk: boolean,
  stackHandlers?: StackHandlers,
  headerActions?: ReactNode,
  headerLead?: ReactNode,
) {
  const showRemove = !locked && !kiosk;
  switch (card.type) {
    case 'kpi':
      return (
        <KPICard title={card.title} onRemove={onRemove} showRemove={showRemove} headerExtra={headerActions} headerLead={headerLead} />
      );
    case 'chart':
      return (
        <ChartCard
          title={card.title}
          seed={hashId(card.id)}
          onRemove={onRemove}
          showRemove={showRemove}
          headerExtra={headerActions}
          headerLead={headerLead}
        />
      );
    case 'table':
      return (
        <TableCard title={card.title} onRemove={onRemove} showRemove={showRemove} headerExtra={headerActions} headerLead={headerLead} />
      );
    case 'text':
      return (
        <TextCard title={card.title} onRemove={onRemove} showRemove={showRemove} headerExtra={headerActions} headerLead={headerLead} />
      );
    case 'stack':
      return (
        <StackCard
          card={card}
          locked={locked || kiosk}
          showRemove={showRemove}
          onRemove={onRemove}
          onAddChild={(t) => stackHandlers?.onAddChild(card.id, t)}
          onRemoveChild={(cid) => stackHandlers?.onRemoveChild(card.id, cid)}
          onToggleDirection={() => stackHandlers?.onToggleDirection(card.id)}
        />
      );
  }
}
