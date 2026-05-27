import { useMemo, type ReactNode } from 'react';
import { CardFrame } from './CardFrame';
import { useContainerSize } from './useContainerSize';

interface Props {
  title: string;
  seed?: number;
  onRemove?: () => void;
  showRemove?: boolean;
  headerExtra?: ReactNode;
  headerLead?: ReactNode;
}

function pseudoRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

export function ChartCard({ title, seed = 42, onRemove, showRemove, headerExtra, headerLead }: Props) {
  const { ref, width, height } = useContainerSize();

  const data = useMemo(() => {
    const rnd = pseudoRandom(seed);
    return Array.from({ length: 12 }, (_, i) => ({ x: i, y: 30 + rnd() * 70 }));
  }, [seed]);

  const padding = { top: 12, right: 8, bottom: 18, left: 28 };
  const chartW = Math.max(0, width - padding.left - padding.right);
  const chartH = Math.max(0, height - padding.top - padding.bottom);

  const maxY = Math.max(...data.map((d) => d.y));
  const stepX = data.length > 1 ? chartW / (data.length - 1) : 0;

  const pathD = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${padding.left + i * stepX} ${padding.top + chartH - (d.y / maxY) * chartH}`)
    .join(' ');

  const areaD = `${pathD} L ${padding.left + chartW} ${padding.top + chartH} L ${padding.left} ${padding.top + chartH} Z`;

  const compact = height < 120;

  return (
    <CardFrame type="chart" title={title} onRemove={onRemove} showRemove={showRemove} headerExtra={headerExtra} headerLead={headerLead}>
      <div className="chart-body" ref={ref}>
        {width > 0 && height > 0 && (
          <svg width={width} height={height}>
            {!compact && (
              <g>
                {[0, 0.5, 1].map((r) => (
                  <line
                    key={r}
                    x1={padding.left}
                    x2={padding.left + chartW}
                    y1={padding.top + chartH * r}
                    y2={padding.top + chartH * r}
                    stroke="rgba(132,132,132,0.25)"
                  />
                ))}
              </g>
            )}
            <path d={areaD} fill="rgba(33, 97, 220, 0.14)" />
            <path d={pathD} stroke="#2161dc" strokeWidth={2} fill="none" />
          </svg>
        )}
      </div>
    </CardFrame>
  );
}
