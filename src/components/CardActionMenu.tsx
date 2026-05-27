import { useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';

import type { ReactNode } from 'react';

interface Props {
  currentSize?: number;
  slots: number[];
  canMoveLeft: boolean;
  canMoveRight: boolean;
  onRemove: () => void;
  onSetSize: (slot: number) => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  /** 추가 액션 (예: Title 카드 설명 토글) */
  extraActions?: ReactNode;
}

const SLOT_LABELS: Record<number, string> = {
  3: '1/4',
  4: '1/3',
  6: '1/2',
  8: '2/3',
  12: '1/1',
};

function stop(e: MouseEvent) {
  e.stopPropagation();
}

export function CardActionMenu({
  currentSize,
  slots,
  canMoveLeft,
  canMoveRight,
  onRemove,
  onSetSize,
  onMoveLeft,
  onMoveRight,
  extraActions,
}: Props) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: globalThis.MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!wrapRef.current?.contains(target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  return (
    <div className="card-action-menu no-drag" ref={wrapRef}>
      <button
        className="card-action-trigger no-drag"
        onClick={(e) => {
          stop(e);
          setOpen((v) => !v);
        }}
        onMouseDown={stop}
        onPointerDown={stop}
        title="액션 메뉴"
      >
        ⋯
      </button>
      {open && (
        <div className="card-action-pop no-drag" onMouseDown={stop} onPointerDown={stop}>
          <div className="card-action-section">
            <div className="card-action-label">순서</div>
            <div className="card-action-arrows">
              <button
                disabled={!canMoveLeft}
                onClick={(e) => {
                  stop(e);
                  onMoveLeft();
                  setOpen(false);
                }}
                title="앞으로"
              >
                ◀
              </button>
              <button
                disabled={!canMoveRight}
                onClick={(e) => {
                  stop(e);
                  onMoveRight();
                  setOpen(false);
                }}
                title="뒤로"
              >
                ▶
              </button>
            </div>
          </div>
          {slots.length > 0 && (
            <div className="card-action-section">
              <div className="card-action-label">사이즈</div>
              <div className="card-action-slots">
                {slots.map((s) => (
                  <button
                    key={s}
                    className={s === currentSize ? 'on' : ''}
                    onClick={(e) => {
                      stop(e);
                      onSetSize(s);
                      setOpen(false);
                    }}
                  >
                    {SLOT_LABELS[s] ?? `${s}/12`}
                  </button>
                ))}
              </div>
            </div>
          )}
          {extraActions && <div className="card-action-section">{extraActions}</div>}
          <button
            className="card-action-danger"
            onClick={(e) => {
              stop(e);
              onRemove();
              setOpen(false);
            }}
          >
            삭제
          </button>
        </div>
      )}
    </div>
  );
}
