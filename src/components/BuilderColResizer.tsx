import { useRef, useState } from 'react';
import type { MouseEvent as ReactMouseEvent } from 'react';

interface Props {
  /** 호출 시점에 현재 두 카드의 w와 cellPx를 반환 */
  onStart: () => { leftW: number; rightW: number; cellPx: number };
  /** mousemove 시 결정된 새 w (좌·우) — 합은 보존 */
  onMove: (newLeftW: number, newRightW: number) => void;
  /** 최소 카드 폭 (cols 단위) */
  minW?: number;
}

export function BuilderColResizer({ onStart, onMove, minW = 2 }: Props) {
  const [dragging, setDragging] = useState(false);
  const stateRef = useRef<{
    leftW: number;
    rightW: number;
    cellPx: number;
    startX: number;
  } | null>(null);

  const handleMouseDown = (e: ReactMouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const init = onStart();
    if (init.cellPx <= 0) return;
    stateRef.current = {
      leftW: init.leftW,
      rightW: init.rightW,
      cellPx: init.cellPx,
      startX: e.clientX,
    };
    setDragging(true);

    const total = init.leftW + init.rightW;

    const onMouseMove = (ev: globalThis.MouseEvent) => {
      const st = stateRef.current;
      if (!st) return;
      const deltaCells = Math.round((ev.clientX - st.startX) / st.cellPx);
      let newLeftW = st.leftW + deltaCells;
      let newRightW = st.rightW - deltaCells;
      // 옆 카드 minW까지만 - 자신은 더 늘려도 됨, 옆 카드가 min에 막힘
      if (newRightW < minW) {
        newRightW = minW;
        newLeftW = total - minW;
      }
      if (newLeftW < minW) {
        newLeftW = minW;
        newRightW = total - minW;
      }
      onMove(newLeftW, newRightW);
    };

    const onMouseUp = () => {
      setDragging(false);
      stateRef.current = null;
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  return (
    <div
      className={`builder-col-resizer no-drag ${dragging ? 'dragging' : ''}`}
      onMouseDown={handleMouseDown}
      onPointerDown={(e) => e.stopPropagation()}
      title="좌우 카드 폭 조정"
    >
      <div className="builder-col-resizer-line" />
      <div className="builder-col-resizer-grip">⇔</div>
    </div>
  );
}
