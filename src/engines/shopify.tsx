import { useEffect, useMemo, useRef, useState } from 'react';
import type { CardInstance, CardType, EditorMode, Preset } from '../types';
import { renderCardContent, type StackHandlers, type TitleHandlers } from '../cards/render';

interface Props {
  preset: Preset;
  cards: CardInstance[];
  mode: EditorMode;
  onRemoveCard: (id: string) => void;
  onSetCardSpan: (id: string, span: number) => void;
  onMoveCard: (id: string, dir: -1 | 1) => void;
  onReorderCards: (srcId: string, targetId: string) => void;
  stackHandlers?: StackHandlers;
  titleHandlers?: TitleHandlers;
  onActiveBpChange?: (info: { key: string; cols: number }) => void;
}

const BP_LABELS = ['desktop', 'mobile'];

const CARD_TYPES_TO_CHECK: CardType[] = ['kpi', 'chart', 'table', 'text'];

const SPAN_SLOTS = [3, 4, 6, 8, 12] as const;
const SPAN_LABELS: Record<number, string> = {
  3: '1/4',
  4: '1/3',
  6: '1/2',
  8: '2/3',
  12: '1/1',
};

export function ShopifyEngine({
  preset,
  cards,
  mode,
  onRemoveCard,
  onSetCardSpan,
  onMoveCard,
  onReorderCards,
  stackHandlers,
  titleHandlers,
  onActiveBpChange,
}: Props) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  const [openPickerId, setOpenPickerId] = useState<string | null>(null);
  const [dragSrcId, setDragSrcId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const ro = new ResizeObserver((es) => {
      for (const e of es) if (e.contentRect.width > 0) setWidth(e.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Close picker on outside click
  useEffect(() => {
    if (!openPickerId) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.shopify-card-toolbar')) {
        setOpenPickerId(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [openPickerId]);

  const stops = useMemo(() => {
    const arr = preset.responsive ?? [];
    return [...arr].sort((a, b) => b.breakpoint - a.breakpoint);
  }, [preset.responsive]);

  const activeIdx = useMemo(() => {
    for (let i = 0; i < stops.length; i++) {
      if (width >= stops[i].breakpoint) return i;
    }
    return stops.length - 1;
  }, [stops, width]);

  const activeStop = stops[activeIdx];
  const activeLabel = BP_LABELS[activeIdx] ?? `bp${activeIdx}`;

  useEffect(() => {
    if (onActiveBpChange && activeStop) {
      onActiveBpChange({ key: activeLabel, cols: activeStop.cols });
    }
  }, [activeLabel, activeStop, onActiveBpChange]);

  const locked = !!preset.lockAlways || mode === 'preview';
  const kiosk = locked && !!preset.kioskOnPreview;

  const cardSpans = activeStop?.cardSpans ?? {};
  const cols = activeStop?.cols ?? 12;
  const [gapX, gapY] = preset.margin;

  const isMobile =
    activeLabel === 'mobile' ||
    CARD_TYPES_TO_CHECK.every((t) => (cardSpans[t] ?? 6) >= cols);

  const minHeightForType = (h: number) => h * preset.rowHeight + Math.max(0, h - 1) * gapY;

  return (
    <div ref={wrapperRef} className="shopify-stage">
      <div className="shopify-bp-banner">
        <span>
          breakpoint <strong>{activeLabel}</strong> (현재 폭 {Math.round(width)}px, 임계 ≥768px)
        </span>
        <span>·</span>
        <span>
          방향 <strong>{isMobile ? 'column (BlockStack)' : 'row + wrap (InlineStack)'}</strong>
        </span>
        <span>·</span>
        <span>
          모드 <strong>{locked ? 'preview (lock)' : 'edit (per-card span + reorder)'}</strong>
        </span>
        {!locked && !isMobile && (
          <span className="shopify-bp-hint">· 카드 hover → ⠿ drag 또는 ◀/▶로 순서, 1/3 클릭으로 폭 변경</span>
        )}
      </div>
      <div
        className={`shopify-stack ${isMobile ? 'is-column' : 'is-row'}`}
        style={{
          gap: `${gapY}px ${gapX}px`,
          padding: `${preset.containerPadding[1]}px ${preset.containerPadding[0]}px`,
        }}
      >
        {cards.map((card, idx) => {
          const defaultSpan =
            card.span ?? cardSpans[card.type] ?? preset.cardSizes[card.type].default.w;
          const span = isMobile ? cols : defaultSpan;
          const pct = isMobile ? 100 : (span / cols) * 100;
          const itemStyle = isMobile
            ? { width: '100%' as const, position: 'relative' as const }
            : {
                flex: `1 1 calc(${pct}% - ${gapX}px)`,
                maxWidth: `calc(${pct}% - ${gapX}px)`,
                minWidth: 0,
                position: 'relative' as const,
              };
          const minH = minHeightForType(preset.cardSizes[card.type].default.h);
          const showToolbar = !locked && !isMobile;
          const isPickerOpen = openPickerId === card.id;
          const isDragging = dragSrcId === card.id;
          const isDropTarget = dragOverId === card.id && dragSrcId && dragSrcId !== card.id;

          return (
            <div
              key={card.id}
              className={`shopify-item ${isDragging ? 'dragging' : ''} ${isDropTarget ? 'drop-over' : ''}`}
              style={{ ...itemStyle, minHeight: minH }}
              onDragOver={(e) => {
                if (dragSrcId && dragSrcId !== card.id) {
                  e.preventDefault();
                  if (dragOverId !== card.id) setDragOverId(card.id);
                }
              }}
              onDragLeave={(e) => {
                if (e.currentTarget === e.target) setDragOverId(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragSrcId && dragSrcId !== card.id) {
                  onReorderCards(dragSrcId, card.id);
                }
                setDragSrcId(null);
                setDragOverId(null);
              }}
            >
              {showToolbar && (
                <div
                  className={`shopify-card-toolbar ${isPickerOpen ? 'open' : ''}`}
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  <div className="shopify-reorder">
                    <button
                      onClick={() => onMoveCard(card.id, -1)}
                      disabled={idx === 0}
                      title="앞으로 이동"
                    >
                      ◀
                    </button>
                    <button
                      className="shopify-drag-handle"
                      draggable
                      onDragStart={(e) => {
                        setDragSrcId(card.id);
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData('text/plain', card.id);
                      }}
                      onDragEnd={() => {
                        setDragSrcId(null);
                        setDragOverId(null);
                      }}
                      title="드래그로 자유 위치 이동"
                    >
                      ⠿
                    </button>
                    <button
                      onClick={() => onMoveCard(card.id, 1)}
                      disabled={idx === cards.length - 1}
                      title="뒤로 이동"
                    >
                      ▶
                    </button>
                  </div>
                  <div className="shopify-picker-wrap">
                    <button
                      className="shopify-picker-trigger"
                      onClick={() => setOpenPickerId(isPickerOpen ? null : card.id)}
                      title="폭 변경"
                    >
                      {SPAN_LABELS[defaultSpan] ?? `${defaultSpan}/12`} ▾
                    </button>
                    {isPickerOpen && (
                      <div className="shopify-picker-pop">
                        {SPAN_SLOTS.map((s) => (
                          <button
                            key={s}
                            className={s === defaultSpan ? 'on' : ''}
                            onClick={() => {
                              onSetCardSpan(card.id, s);
                              setOpenPickerId(null);
                            }}
                          >
                            {SPAN_LABELS[s]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
              {renderCardContent(
                card,
                () => onRemoveCard(card.id),
                locked,
                kiosk,
                stackHandlers,
                undefined,
                undefined,
                titleHandlers,
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
