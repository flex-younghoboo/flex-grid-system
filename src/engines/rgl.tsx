import { useEffect, useMemo, useRef, useState } from 'react';
import { Responsive, type Layout } from 'react-grid-layout';
import type { CardInstance, LayoutItem, Preset, EditorMode, LayoutPolicy } from '../types';
import { GridGuides } from '../components/GridGuides';
import { getBreakpoints } from '../state';
import { renderCardContent, type StackHandlers, type TitleHandlers } from '../cards/render';

export type { StackHandlers };

interface Props {
  preset: Preset;
  mode: EditorMode;
  policy: LayoutPolicy;
  cards: CardInstance[];
  layouts: Record<string, LayoutItem[]>;
  onLayoutsChange: (next: Record<string, LayoutItem[]>) => void;
  onRemoveCard: (id: string) => void;
  onSetCardSize?: (cardId: string, newW: number) => void;
  onActiveBpChange?: (info: { key: string; cols: number }) => void;
  baseCols: number;
  rowHeight: number;
  margin: [number, number];
  showGuides: boolean;
  stackHandlers?: StackHandlers;
  titleHandlers?: TitleHandlers;
}

const SLOT_LABELS: Record<number, string> = {
  3: '1/4',
  4: '1/3',
  6: '1/2',
  8: '2/3',
  12: '1/1',
};


export function RGLEngine({
  preset,
  mode,
  policy,
  cards,
  layouts,
  onLayoutsChange,
  onRemoveCard,
  onSetCardSize,
  onActiveBpChange,
  baseCols,
  rowHeight,
  margin,
  showGuides,
  stackHandlers,
  titleHandlers,
}: Props) {
  const locked = mode === 'preview' || !!preset.lockAlways;
  const inBuilder = mode === 'builder';
  const isFree = policy === 'free';
  const kiosk = (locked && !!preset.kioskOnPreview) || !!preset.lockAlways;

  const widthLocked = !!preset.lockWidthResize || (inBuilder && !!preset.builder?.lockWidthResize);
  const heightLocked = inBuilder && !!preset.builder?.lockHeightResize;
  const sizesFullyLocked = widthLocked && heightLocked;

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        if (w > 0) setContainerWidth(w);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const bps = useMemo(() => getBreakpoints(preset, baseCols), [preset, baseCols]);

  const breakpointsMap = useMemo<Record<string, number>>(() => {
    const m: Record<string, number> = {};
    for (const bp of bps) m[bp.key] = bp.breakpoint;
    return m;
  }, [bps]);

  const colsMap = useMemo<Record<string, number>>(() => {
    const m: Record<string, number> = {};
    for (const bp of bps) m[bp.key] = bp.cols;
    return m;
  }, [bps]);

  const activeBp = useMemo(() => {
    const sorted = [...bps].sort((a, b) => b.breakpoint - a.breakpoint);
    for (const bp of sorted) {
      if (containerWidth >= bp.breakpoint) return bp;
    }
    return sorted[sorted.length - 1];
  }, [bps, containerWidth]);

  useEffect(() => {
    if (onActiveBpChange) onActiveBpChange({ key: activeBp.key, cols: activeBp.cols });
  }, [activeBp.key, activeBp.cols, onActiveBpChange]);

  const resizeHandles =
    widthLocked && !heightLocked
      ? (['s'] as const)
      : !widthLocked && heightLocked
        ? (['e'] as const)
        : (['se'] as const);

  const maxRow = useMemo(() => {
    const list = layouts[activeBp.key] ?? [];
    return Math.max(8, ...list.map((l) => l.y + l.h));
  }, [layouts, activeBp.key]);

  return (
    <div
      ref={wrapperRef}
      className={`rgl-wrapper ${kiosk ? 'kiosk' : ''} ${isFree ? 'free' : 'ordered'} ${locked ? 'locked' : ''}`}
    >
      {showGuides && containerWidth > 0 && (
        <GridGuides
          cols={activeBp.cols}
          rowHeight={rowHeight}
          margin={margin}
          containerPadding={preset.containerPadding}
          width={containerWidth}
          rows={maxRow}
        />
      )}
      {containerWidth > 0 && (
        <Responsive
          className="rgl-root"
          width={containerWidth}
          layouts={layouts}
          breakpoints={breakpointsMap}
          cols={colsMap}
          rowHeight={rowHeight}
          margin={margin}
          containerPadding={preset.containerPadding}
          isDraggable={!locked}
          isResizable={!locked && !sizesFullyLocked}
          compactType={isFree ? null : 'vertical'}
          preventCollision={isFree}
          resizeHandles={resizeHandles as unknown as string[]}
          draggableCancel=".no-drag,.card-remove,.stack-toolbar,.stack-dir-btn,.stack-child-remove,button,input,textarea,select"
          onLayoutChange={(_curr: Layout[], all: Record<string, Layout[]>) => {
            const next: Record<string, LayoutItem[]> = {};
            for (const key of Object.keys(all)) {
              next[key] = all[key].map((l) => ({ ...l })) as LayoutItem[];
            }
            onLayoutsChange(next);
          }}
          draggableHandle=".card-header"
        >
          {cards.map((card) => {
            const item = layouts[activeBp.key]?.find((l) => l.i === card.id);
            if (!item) return null;
            const showSlotPicker =
              !locked && !!preset.slotPicker && !!onSetCardSize && activeBp.cols > 1;
            const slotWidths = preset.slotPicker
              ? preset.slotPicker.slots.map((s) => preset.slotPicker!.cardSpanForSlot[s])
              : [];
            return (
              <div key={card.id} data-grid={item} className="rgl-cell">
                {showSlotPicker && (
                  <div className="rgl-size-picker">
                    {slotWidths.map((w) => (
                      <button
                        key={w}
                        className={item.w === w ? 'on' : ''}
                        onMouseDown={(e) => e.stopPropagation()}
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSetCardSize?.(card.id, w);
                        }}
                      >
                        {SLOT_LABELS[w] ?? `${w}/12`}
                      </button>
                    ))}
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
        </Responsive>
      )}
    </div>
  );
}
