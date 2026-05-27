import { CardFrame } from './CardFrame';
import { useContainerSize } from './useContainerSize';

import type { ReactNode } from 'react';

interface Props {
  title: string;
  value?: string;
  delta?: string;
  onRemove?: () => void;
  showRemove?: boolean;
  headerExtra?: ReactNode;
  headerLead?: ReactNode;
}

export function KPICard({ title, value = '1,284', delta = '+12.4%', onRemove, showRemove, headerExtra, headerLead }: Props) {
  const { ref, height } = useContainerSize();
  const compact = height < 110;
  const valueSize = compact ? 22 : Math.min(48, Math.max(28, height * 0.32));

  return (
    <CardFrame type="kpi" title={title} onRemove={onRemove} showRemove={showRemove} headerExtra={headerExtra} headerLead={headerLead}>
      <div className="kpi-body" ref={ref}>
        <div className="kpi-value" style={{ fontSize: valueSize }}>
          {value}
        </div>
        {!compact && <div className="kpi-delta">{delta} vs last week</div>}
      </div>
    </CardFrame>
  );
}
