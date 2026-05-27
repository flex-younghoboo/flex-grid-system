import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Responsive, type Layout } from 'react-grid-layout';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import type {
  CardInstance,
  CardType,
  EditorMode,
  LayoutItem,
  Preset,
  SectionInstance,
} from '../types';
import { GridGuides } from '../components/GridGuides';
import { CardActionMenu } from '../components/CardActionMenu';
import { BuilderColResizer } from '../components/BuilderColResizer';
import { renderCardContent, type StackHandlers, type TitleHandlers } from '../cards/render';
import { getBreakpoints } from '../state';

interface Props {
  preset: Preset;
  sections: SectionInstance[];
  mode: EditorMode;
  onAddCard: (sectionId: string, type: CardType, widthOverride?: number) => void;
  onRemoveCard: (sectionId: string, cardId: string) => void;
  onLayoutsChange: (sectionId: string, next: Record<string, LayoutItem[]>) => void;
  onSetSectionTitle: (sectionId: string, title: string) => void;
  onAddSection: () => void;
  onRemoveSection: (sectionId: string) => void;
  onSetCardSize: (sectionId: string, cardId: string, newW: number) => void;
  onMoveCardInSection: (sectionId: string, cardId: string, dir: -1 | 1) => void;
  onResizeColumns: (
    sectionId: string,
    leftId: string,
    rightId: string,
    leftW: number,
    rightW: number,
  ) => void;
  onBuilderInsertAt: (
    srcSectionId: string,
    srcCardId: string,
    targetSectionId: string,
    targetIdx: number,
  ) => void;
  onBuilderInsertNewRow: (srcSectionId: string, srcCardId: string, insertAtIdx: number) => void;
  showGuides: boolean;
  stackHandlers?: StackHandlers;
  titleHandlers?: TitleHandlers;
  onActiveBpChange?: (info: { key: string; cols: number }) => void;
}

const FLEX_SLOTS = [3, 4, 6, 8, 12];

const TYPE_DOT_COLOR: Record<CardType, string> = {
  kpi: '#2161dc',
  chart: '#09bb1b',
  table: '#f24b17',
  text: '#102a5c',
  stack: '#8a36ff',
  title: '#646f7a',
};

interface ActiveDrag {
  card: CardInstance;
  sectionId: string;
}

export function FlexEngine({
  preset,
  sections,
  mode,
  onAddCard,
  onRemoveCard,
  onLayoutsChange,
  onSetSectionTitle,
  onSetCardSize,
  onMoveCardInSection,
  onResizeColumns,
  onBuilderInsertAt,
  onBuilderInsertNewRow,
  showGuides,
  stackHandlers,
  titleHandlers,
  onActiveBpChange,
}: Props) {
  const inBuilder = mode === 'builder';
  const [activeDrag, setActiveDrag] = useState<ActiveDrag | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
  );

  const handleDragStart = ({ active }: DragStartEvent) => {
    const data = active.data.current;
    if (!data || data.type !== 'card') return;
    const sec = sections.find((s) => s.id === data.sectionId);
    const card = sec?.cards.find((c) => c.id === data.cardId);
    if (sec && card) setActiveDrag({ card, sectionId: sec.id });
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    setActiveDrag(null);
    if (!over) return;
    const srcData = active.data.current;
    const tgtData = over.data.current;
    if (!srcData || !tgtData || srcData.type !== 'card') return;

    if (tgtData.type === 'card-edge') {
      // 자기 자신의 좌/우는 무시
      if (srcData.cardId === tgtData.cardId) return;
      const tgtSec = sections.find((s) => s.id === tgtData.sectionId);
      if (!tgtSec) return;
      const tgtIdx = tgtSec.cards.findIndex((c) => c.id === tgtData.cardId);
      if (tgtIdx === -1) return;
      const insertIdx = tgtData.side === 'left' ? tgtIdx : tgtIdx + 1;
      onBuilderInsertAt(srcData.sectionId, srcData.cardId, tgtData.sectionId, insertIdx);
    } else if (tgtData.type === 'row-gap') {
      onBuilderInsertNewRow(srcData.sectionId, srcData.cardId, tgtData.idx);
    }
  };

  // ─── Edit 모드: dnd-kit 안 씀 (RGL 자유 drag) ───────────────────────────
  if (!inBuilder) {
    return (
      <div className="flex-stage flex-stage-unified">
        {sections.map((section, idx) => (
          <SectionContainer
            key={section.id}
            section={section}
            isFirst={idx === 0}
            preset={preset}
            mode={mode}
            onAddCard={onAddCard}
            onRemoveCard={onRemoveCard}
            onLayoutsChange={onLayoutsChange}
            onSetSectionTitle={onSetSectionTitle}
            onRemoveSection={() => {}}
            onSetCardSize={onSetCardSize}
            onMoveCardInSection={onMoveCardInSection}
            onResizeColumns={onResizeColumns}
            showGuides={showGuides}
            stackHandlers={stackHandlers}
            titleHandlers={titleHandlers}
            onActiveBpChange={onActiveBpChange}
          />
        ))}
      </div>
    );
  }

  // ─── Builder 모드: dnd-kit context ───────────────────────────────────────
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveDrag(null)}
    >
      <div className="flex-stage flex-stage-unified">
        {activeDrag && <RowGapDroppable idx={0} />}
        {sections.map((section, idx) => (
          <Fragment key={section.id}>
            <SectionContainer
              section={section}
              isFirst={idx === 0}
              preset={preset}
              mode={mode}
              onAddCard={onAddCard}
              onRemoveCard={onRemoveCard}
              onLayoutsChange={onLayoutsChange}
              onSetSectionTitle={onSetSectionTitle}
              onRemoveSection={() => {}}
              onSetCardSize={onSetCardSize}
              onMoveCardInSection={onMoveCardInSection}
              onResizeColumns={onResizeColumns}
              showGuides={showGuides}
              stackHandlers={stackHandlers}
              titleHandlers={titleHandlers}
              onActiveBpChange={onActiveBpChange}
            />
            {activeDrag && <RowGapDroppable idx={idx + 1} />}
          </Fragment>
        ))}
      </div>
      <DragOverlay dropAnimation={null} zIndex={1000}>
        {activeDrag ? (
          <div className="flex-drag-overlay">
            <div className="card-frame">
              <div className="card-header">
                <span
                  className="card-type-dot"
                  style={{ backgroundColor: TYPE_DOT_COLOR[activeDrag.card.type] }}
                />
                <span className="card-title">{activeDrag.card.title}</span>
                <span className="card-type-label">{activeDrag.card.type.toUpperCase()}</span>
              </div>
              <div className="card-body" />
            </div>
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

// ─── RowGapDroppable ───────────────────────────────────────────────────────
function RowGapDroppable({ idx }: { idx: number }) {
  const { setNodeRef, isOver } = useDroppable({
    id: `row-gap:${idx}`,
    data: { type: 'row-gap', idx },
  });
  return (
    <div ref={setNodeRef} className={`flex-row-gap-zone ${isOver ? 'active' : ''}`}>
      <div className="flex-row-gap-line" />
    </div>
  );
}

// ─── BuilderCardInner (dnd-kit draggable + 좌/우 droppable) ─────────────────
// 외곽 rgl-cell div는 RGL이 직접 cloneElement로 style/transform 적용해야 하므로
// 이 컴포넌트는 그 안쪽에서만 동작 (width/height 100%로 외곽 cell 채움).
interface BuilderCardInnerProps {
  card: CardInstance;
  section: SectionInstance;
  item: LayoutItem;
  locked: boolean;
  isMobile: boolean;
  preset: Preset;
  activeBpKey: string;
  activeBpCols: number;
  width: number;
  isSameRowNext: boolean;
  nextCardId?: string;
  onRemoveCard: (sectionId: string, cardId: string) => void;
  onSetCardSize: (sectionId: string, cardId: string, newW: number) => void;
  onMoveCardInSection: (sectionId: string, cardId: string, dir: -1 | 1) => void;
  onResizeColumns: (
    sectionId: string,
    leftId: string,
    rightId: string,
    leftW: number,
    rightW: number,
  ) => void;
  stackHandlers?: StackHandlers;
  titleHandlers?: TitleHandlers;
}

function BuilderCardInner({
  card,
  section,
  item,
  locked,
  isMobile,
  preset,
  activeBpKey,
  activeBpCols,
  width,
  isSameRowNext,
  nextCardId,
  onRemoveCard,
  onSetCardSize,
  onMoveCardInSection,
  onResizeColumns,
  stackHandlers,
  titleHandlers,
}: BuilderCardInnerProps) {
  const dragDisabled = locked || isMobile;
  const { attributes, listeners, setNodeRef: setDragRef, isDragging } = useDraggable({
    id: `card:${card.id}`,
    disabled: dragDisabled,
    data: { type: 'card', cardId: card.id, sectionId: section.id },
  });

  const headerActions = !locked && !isMobile ? (
    <CardActionMenu
      currentSize={item.w}
      slots={[]}
      canMoveLeft={true}
      canMoveRight={true}
      onRemove={() => onRemoveCard(section.id, card.id)}
      onSetSize={(w) => onSetCardSize(section.id, card.id, w)}
      onMoveLeft={() => onMoveCardInSection(section.id, card.id, -1)}
      onMoveRight={() => onMoveCardInSection(section.id, card.id, 1)}
    />
  ) : undefined;

  const headerLead = !locked && !isMobile ? (
    <span className="card-drag-handle" title="드래그로 이동">⠿</span>
  ) : undefined;

  return (
    <div
      ref={setDragRef}
      className={`builder-card-inner ${isDragging ? 'is-dragging-src' : ''}`}
      {...listeners}
      {...attributes}
    >
      {!dragDisabled && (
        <>
          <CardEdgeDroppable cardId={card.id} sectionId={section.id} side="left" />
          <CardEdgeDroppable cardId={card.id} sectionId={section.id} side="right" />
        </>
      )}
      {renderCardContent(
        card,
        () => onRemoveCard(section.id, card.id),
        locked,
        false,
        stackHandlers,
        headerActions,
        headerLead,
        titleHandlers,
      )}
      {isSameRowNext && nextCardId && (
        <BuilderColResizer
          onStart={() => {
            const list = section.layouts[activeBpKey] ?? [];
            const left = list.find((l) => l.i === card.id);
            const right = list.find((l) => l.i === nextCardId);
            const cellPx =
              (width - 2 * preset.containerPadding[0] - (activeBpCols - 1) * preset.margin[0]) /
              activeBpCols;
            return {
              leftW: left?.w ?? 1,
              rightW: right?.w ?? 1,
              cellPx,
            };
          }}
          onMove={(newLeftW, newRightW) => {
            onResizeColumns(section.id, card.id, nextCardId, newLeftW, newRightW);
          }}
        />
      )}
    </div>
  );
}

function CardEdgeDroppable({
  cardId,
  sectionId,
  side,
}: {
  cardId: string;
  sectionId: string;
  side: 'left' | 'right';
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `card:${cardId}:${side}`,
    data: { type: 'card-edge', cardId, sectionId, side },
  });
  return (
    <div
      ref={setNodeRef}
      className={`card-edge-drop card-edge-drop-${side} ${isOver ? 'active' : ''}`}
    />
  );
}

// ─── SectionContainer ──────────────────────────────────────────────────────
interface SectionProps {
  section: SectionInstance;
  isFirst: boolean;
  preset: Preset;
  mode: EditorMode;
  onAddCard: (sectionId: string, type: CardType, widthOverride?: number) => void;
  onRemoveCard: (sectionId: string, cardId: string) => void;
  onLayoutsChange: (sectionId: string, next: Record<string, LayoutItem[]>) => void;
  onSetSectionTitle: (sectionId: string, title: string) => void;
  onRemoveSection: (sectionId: string) => void;
  onSetCardSize: (sectionId: string, cardId: string, newW: number) => void;
  onMoveCardInSection: (sectionId: string, cardId: string, dir: -1 | 1) => void;
  onResizeColumns: (
    sectionId: string,
    leftId: string,
    rightId: string,
    leftW: number,
    rightW: number,
  ) => void;
  showGuides: boolean;
  stackHandlers?: StackHandlers;
  titleHandlers?: TitleHandlers;
  onActiveBpChange?: (info: { key: string; cols: number }) => void;
}

function SectionContainer({
  section,
  preset,
  mode,
  onRemoveCard,
  onLayoutsChange,
  onSetSectionTitle,
  onSetCardSize,
  onMoveCardInSection,
  onResizeColumns,
  showGuides,
  stackHandlers,
  titleHandlers,
  onActiveBpChange,
  isFirst,
}: SectionProps) {
  void onSetSectionTitle;

  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const ro = new ResizeObserver((es) => {
      for (const e of es) if (e.contentRect.width > 0) setWidth(e.contentRect.width);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const bps = useMemo(() => getBreakpoints(preset), [preset]);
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
      if (width >= bp.breakpoint) return bp;
    }
    return sorted[sorted.length - 1];
  }, [bps, width]);

  useEffect(() => {
    if (onActiveBpChange && isFirst) onActiveBpChange({ key: activeBp.key, cols: activeBp.cols });
  }, [activeBp.key, activeBp.cols, onActiveBpChange, isFirst]);

  const locked = mode === 'preview';
  const inBuilder = mode === 'builder';
  const widthLocked = inBuilder && !!preset.builder?.lockWidthResize;
  const isMobile = activeBp.cols === 1;

  const resizeHandles = widthLocked ? (['s'] as const) : (['se'] as const);

  const maxRow = useMemo(() => {
    const list = section.layouts[activeBp.key] ?? [];
    return Math.max(4, ...list.map((l) => l.y + l.h));
  }, [section.layouts, activeBp.key]);

  return (
    <section className={`flex-section flex-section-bare ${isMobile ? 'is-mobile' : ''} ${locked ? 'locked' : ''}`}>
      <div ref={wrapperRef} className="flex-section-body">
        {section.cards.length === 0 ? (
          <div className="flex-section-empty">"{section.title}" 섹션 — 좌측 ObjectPanel에서 카드 추가</div>
        ) : width > 0 ? (
          <>
            {showGuides && !isMobile && (
              <GridGuides
                cols={activeBp.cols}
                rowHeight={preset.rowHeight}
                margin={preset.margin}
                containerPadding={[0, 0]}
                width={width}
                rows={maxRow}
              />
            )}
            <Responsive
              className="rgl-root"
              width={width}
              layouts={section.layouts}
              breakpoints={breakpointsMap}
              cols={colsMap}
              rowHeight={preset.rowHeight}
              margin={preset.margin}
              containerPadding={[0, 0]}
              isDraggable={!locked && !inBuilder}
              isResizable={!locked}
              compactType="vertical"
              preventCollision={false}
              resizeHandles={resizeHandles as unknown as string[]}
              draggableCancel=".no-drag,.card-remove,.stack-toolbar,.stack-dir-btn,.stack-child-remove,button,input,textarea,select"
              onLayoutChange={(_curr: Layout[], all: Record<string, Layout[]>) => {
                const next: Record<string, LayoutItem[]> = {};
                for (const key of Object.keys(all)) {
                  const layout = all[key].map((l) => ({ ...l })) as LayoutItem[];
                  if (inBuilder) {
                    const prev = section.layouts[key] ?? [];
                    let changedY: number | null = null;
                    let changedH: number | null = null;
                    for (const item of layout) {
                      const prevItem = prev.find((p) => p.i === item.i);
                      if (prevItem && prevItem.h !== item.h) {
                        changedY = item.y;
                        changedH = item.h;
                        break;
                      }
                    }
                    if (changedY !== null && changedH !== null) {
                      next[key] = layout.map((l) =>
                        l.y === changedY ? { ...l, h: changedH! } : l,
                      );
                    } else {
                      next[key] = layout;
                    }
                  } else {
                    next[key] = layout;
                  }
                }
                onLayoutsChange(section.id, next);
              }}
              draggableHandle=".card-header"
            >
              {section.cards.map((card, cardIdx) => {
                const item = section.layouts[activeBp.key]?.find((l) => l.i === card.id);
                if (!item) return null;
                const nextCard = section.cards[cardIdx + 1];
                const nextItem = nextCard
                  ? section.layouts[activeBp.key]?.find((l) => l.i === nextCard.id)
                  : undefined;
                const isSameRowNext = !!nextItem && nextItem.y === item.y;
                const showColResizer = inBuilder && !locked && !isMobile && isSameRowNext;

                // Edit 모드: dnd-kit 안 씀, 기본 RGL 그대로
                if (!inBuilder) {
                  const headerActions = !locked && !isMobile ? (
                    <CardActionMenu
                      currentSize={item.w}
                      slots={FLEX_SLOTS}
                      canMoveLeft={cardIdx > 0}
                      canMoveRight={cardIdx < section.cards.length - 1}
                      onRemove={() => onRemoveCard(section.id, card.id)}
                      onSetSize={(w) => onSetCardSize(section.id, card.id, w)}
                      onMoveLeft={() => onMoveCardInSection(section.id, card.id, -1)}
                      onMoveRight={() => onMoveCardInSection(section.id, card.id, 1)}
                    />
                  ) : undefined;

                  return (
                    <div key={card.id} data-grid={item} className="rgl-cell">
                      {renderCardContent(
                        card,
                        () => onRemoveCard(section.id, card.id),
                        locked,
                        false,
                        stackHandlers,
                        headerActions,
                        undefined,
                        titleHandlers,
                      )}
                    </div>
                  );
                }

                // Builder 모드: 외곽 div(RGL용) + 안쪽 BuilderCardInner(dnd-kit)
                return (
                  <div key={card.id} data-grid={item} className="rgl-cell">
                    <BuilderCardInner
                      card={card}
                      section={section}
                      item={item}
                      locked={locked}
                      isMobile={isMobile}
                      preset={preset}
                      activeBpKey={activeBp.key}
                      activeBpCols={activeBp.cols}
                      width={width}
                      isSameRowNext={showColResizer}
                      nextCardId={nextCard?.id}
                      onRemoveCard={onRemoveCard}
                      onSetCardSize={onSetCardSize}
                      onMoveCardInSection={onMoveCardInSection}
                      onResizeColumns={onResizeColumns}
                      stackHandlers={stackHandlers}
                      titleHandlers={titleHandlers}
                    />
                  </div>
                );
              })}
            </Responsive>
          </>
        ) : null}
      </div>
    </section>
  );
}
