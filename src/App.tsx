import { useCallback, useEffect, useMemo, useState } from 'react';
import { PRESETS } from './presets';
import type { CardInstance, CardType, ChildCardType, EditorMode, LayoutItem, LayoutPolicy, PresetId, ViewportPreset } from './types';
import { VIEWPORT_WIDTHS } from './types';
import { ControlPanel } from './components/ControlPanel';
import { ObjectPanel } from './components/ObjectPanel';
import { PresetTabs } from './components/PresetTabs';
import { JsonExport } from './components/JsonExport';
import { ViewportToolbar } from './components/ViewportToolbar';
import { RGLEngine } from './engines/rgl';
import { ShopifyEngine } from './engines/shopify';
import { FlexEngine } from './engines/flex';
import type { SectionInstance } from './types';
import {
  addCardEvenSplit,
  addCardToLayouts,
  addCardToSection,
  addCardToSectionBuilderKeepLayout,
  builderInsertCardAt,
  builderInsertCardAsNewRow,
  builderMoveCard,
  getBreakpoints,
  makeCard,
  makeSection,
  moveCardBetweenSections as moveCardBetweenSectionsState,
  moveCardInSection,
  regenerateSectionLayouts,
  removeCardFromLayouts,
  removeCardWithRowFill,
  reorderCardInSection,
  reorderSections as reorderSectionsState,
  setCardSizeInSection,
  seedDefault,
  seedSections,
  seedSectionsBuilder,
} from './state';
import { useContainerSize } from './cards/useContainerSize';

export default function App() {
  const [presetId, setPresetId] = useState<PresetId>('flex');
  const preset = PRESETS[presetId];

  const initial = useMemo(() => seedDefault(preset), [presetId]);
  const initialSectionsByMode = useMemo<{ edit: SectionInstance[]; builder: SectionInstance[] }>(
    () =>
      preset.engine === 'sections'
        ? { edit: seedSections(preset), builder: seedSectionsBuilder(preset) }
        : { edit: [], builder: [] },
    [presetId],
  );
  const [cards, setCards] = useState(initial.cards);
  const [layouts, setLayouts] = useState<Record<string, LayoutItem[]>>(initial.layouts);
  const [sectionsByMode, setSectionsByMode] = useState<{
    edit: SectionInstance[];
    builder: SectionInstance[];
  }>(initialSectionsByMode);
  const [mode, setMode] = useState<EditorMode>('edit');
  const [policy, setPolicy] = useState<LayoutPolicy>(preset.defaultPolicy ?? 'ordered');
  const [cols, setCols] = useState(preset.cols);
  const [rowHeight, setRowHeight] = useState(preset.rowHeight);
  const [marginX, setMarginX] = useState(preset.margin[0]);
  const [marginY, setMarginY] = useState(preset.margin[1]);
  const [showGuides, setShowGuides] = useState(!!preset.alwaysShowGuides);
  const [activeBp, setActiveBp] = useState<{ key: string; cols: number }>({
    key: 'lg',
    cols: preset.cols,
  });
  const [viewport, setViewport] = useState<ViewportPreset>('auto');
  const [customWidth, setCustomWidth] = useState<number | null>(null);

  const { ref: stageRef, width: stageWidth } = useContainerSize<HTMLDivElement>();

  // Reseed when preset changes.
  useEffect(() => {
    const next = seedDefault(preset);
    setCards(next.cards);
    setLayouts(next.layouts);
    setSectionsByMode(
      preset.engine === 'sections'
        ? { edit: seedSections(preset), builder: seedSectionsBuilder(preset) }
        : { edit: [], builder: [] },
    );
    setMode('edit');
    setPolicy(preset.defaultPolicy ?? 'ordered');
    setCols(preset.cols);
    setRowHeight(preset.rowHeight);
    setMarginX(preset.margin[0]);
    setMarginY(preset.margin[1]);
    setShowGuides(!!preset.alwaysShowGuides);
    setActiveBp({ key: 'lg', cols: preset.cols });
  }, [presetId]);

  // 현재 모드의 sections 키 ('preview'는 'edit' 데이터 사용)
  const currentModeKey: 'edit' | 'builder' = mode === 'builder' ? 'builder' : 'edit';
  const sections = sectionsByMode[currentModeKey];

  const updateSections = (updater: (prev: SectionInstance[]) => SectionInstance[]) => {
    setSectionsByMode((prev) => ({
      ...prev,
      [currentModeKey]: updater(prev[currentModeKey]),
    }));
  };

  const updateCardField = (cardId: string, partial: Partial<CardInstance>) => {
    if (preset.engine === 'sections') {
      updateSections((ss) =>
        ss.map((s) => ({
          ...s,
          cards: s.cards.map((c) => (c.id === cardId ? { ...c, ...partial } : c)),
        })),
      );
    } else {
      setCards((cs) => cs.map((c) => (c.id === cardId ? { ...c, ...partial } : c)));
    }
  };

  const toggleDescriptionVisible = (cardId: string) => {
    const flipFor = (c: CardInstance): CardInstance =>
      c.id === cardId
        ? { ...c, descriptionVisible: c.descriptionVisible === false ? true : false }
        : c;
    if (preset.engine === 'sections') {
      // 카드 toggle + 그 카드의 layout h 자동 조정 (description on: h=2, off: h=1)
      setSectionsByMode((prev) => {
        const key = currentModeKey;
        const next = prev[key].map((s) => {
          if (!s.cards.find((c) => c.id === cardId)) return s;
          const newCards = s.cards.map(flipFor);
          const card = newCards.find((c) => c.id === cardId)!;
          const newH = card.descriptionVisible === false ? 1 : 2;
          const newLayouts: Record<string, LayoutItem[]> = {};
          for (const bp of Object.keys(s.layouts)) {
            newLayouts[bp] = s.layouts[bp].map((l) =>
              l.i === cardId ? { ...l, h: newH } : l,
            );
          }
          return { ...s, cards: newCards, layouts: newLayouts };
        });
        return { ...prev, [key]: next };
      });
    } else {
      setCards((cs) => cs.map(flipFor));
      // flat layouts h 조정은 카드 찾기 후
      setLayouts((curr) => {
        const next: Record<string, LayoutItem[]> = {};
        for (const k of Object.keys(curr)) {
          next[k] = curr[k].map((l) => {
            if (l.i !== cardId) return l;
            const card = cards.find((c) => c.id === cardId);
            const willBeVisible = card?.descriptionVisible === false; // 이미 toggle 직전
            return { ...l, h: willBeVisible ? 2 : 1 };
          });
        }
        return next;
      });
    }
  };

  const titleHandlers = {
    onChangeHeading: (cardId: string, value: string) =>
      updateCardField(cardId, { heading: value }),
    onChangeDescription: (cardId: string, value: string) =>
      updateCardField(cardId, { description: value }),
    onToggleDescription: toggleDescriptionVisible,
  };

  const setCardSizeFlat = (cardId: string, newW: number) => {
    setLayouts((curr) => {
      const next: Record<string, LayoutItem[]> = {};
      for (const key of Object.keys(curr)) {
        next[key] = curr[key].map((l) =>
          l.i === cardId ? { ...l, w: newW, maxW: newW, minW: newW } : l,
        );
      }
      return next;
    });
  };

  const addCard = (type: CardType, widthOverride?: number) => {
    const card = makeCard(type);
    const bps = getBreakpoints(preset, cols);
    setCards((cs) => [...cs, card]);
    setLayouts((curr) => addCardToLayouts(card, curr, preset, bps, widthOverride));
  };

  const removeCard = (id: string) => {
    setCards((cs) => cs.filter((c) => c.id !== id));
    setLayouts((curr) => removeCardFromLayouts(id, curr));
  };

  const resetLayout = () => {
    const next = seedDefault(preset, cols);
    setCards(next.cards);
    setLayouts(next.layouts);
  };

  const addChildToStack = (stackId: string, type: ChildCardType) => {
    const child = makeCard(type);
    setCards((cs) =>
      cs.map((c) =>
        c.id === stackId ? { ...c, children: [...(c.children ?? []), child] } : c,
      ),
    );
  };

  const removeChildFromStack = (stackId: string, childId: string) => {
    setCards((cs) =>
      cs.map((c) =>
        c.id === stackId
          ? { ...c, children: (c.children ?? []).filter((ch) => ch.id !== childId) }
          : c,
      ),
    );
  };

  const toggleStackDirection = (stackId: string) => {
    setCards((cs) =>
      cs.map((c) =>
        c.id === stackId ? { ...c, direction: c.direction === 'column' ? 'row' : 'column' } : c,
      ),
    );
  };

  const setCardSpan = (id: string, span: number) => {
    setCards((cs) => cs.map((c) => (c.id === id ? { ...c, span } : c)));
  };

  const moveCard = (id: string, dir: -1 | 1) => {
    setCards((cs) => {
      const idx = cs.findIndex((c) => c.id === id);
      if (idx === -1) return cs;
      const next = idx + dir;
      if (next < 0 || next >= cs.length) return cs;
      const out = [...cs];
      [out[idx], out[next]] = [out[next], out[idx]];
      return out;
    });
  };

  // ── Section handlers (flex engine) ────────────────────────────────────
  const addSection = () => {
    const sec = makeSection(preset, []);
    updateSections((ss) => [...ss, sec]);
  };

  const removeSection = (sectionId: string) => {
    updateSections((ss) => ss.filter((s) => s.id !== sectionId));
  };

  const setSectionTitle = (sectionId: string, title: string) => {
    updateSections((ss) => ss.map((s) => (s.id === sectionId ? { ...s, title } : s)));
  };

  const setSectionLayouts = (sectionId: string, next: Record<string, LayoutItem[]>) => {
    updateSections((ss) => ss.map((s) => (s.id === sectionId ? { ...s, layouts: next } : s)));
  };

  const addCardToSectionHandler = (sectionId: string, type: CardType, widthOverride?: number) => {
    const card = makeCard(type);
    updateSections((ss) =>
      ss.map((s) => {
        if (s.id !== sectionId) return s;
        return mode === 'builder'
          ? addCardToSectionBuilderKeepLayout(s, card, preset)
          : addCardToSection(s, card, preset, widthOverride);
      }),
    );
  };

  const addNewRow = (type: CardType) => {
    const sec = makeSection(preset, []);
    const card = makeCard(type);
    const filled = addCardEvenSplit(sec, card, preset);
    updateSections((ss) => [...ss, filled]);
  };

  const handleReorderSections = (srcId: string, targetId: string) => {
    updateSections((ss) => reorderSectionsState(ss, srcId, targetId));
  };

  const removeCardFromSectionHandler = (sectionId: string, cardId: string) => {
    updateSections((ss) =>
      ss.map((s) =>
        s.id === sectionId ? removeCardWithRowFill(s, cardId, preset) : s,
      ),
    );
  };

  const setCardSizeHandler = (sectionId: string, cardId: string, newW: number) => {
    updateSections((ss) =>
      ss.map((s) =>
        s.id === sectionId ? setCardSizeInSection(s, cardId, newW, preset) : s,
      ),
    );
  };

  const builderInsertAt = (
    srcSectionId: string,
    srcCardId: string,
    targetSectionId: string,
    targetIdx: number,
  ) => {
    updateSections((ss) =>
      builderInsertCardAt(ss, srcSectionId, srcCardId, targetSectionId, targetIdx, preset),
    );
  };

  const builderInsertNewRow = (srcSectionId: string, srcCardId: string, insertAtIdx: number) => {
    updateSections((ss) =>
      builderInsertCardAsNewRow(ss, srcSectionId, srcCardId, insertAtIdx, preset),
    );
  };

  const resizeColumns = (
    sectionId: string,
    leftId: string,
    rightId: string,
    leftW: number,
    rightW: number,
  ) => {
    updateSections((ss) =>
      ss.map((s) => {
        if (s.id !== sectionId) return s;
        const nextLayouts: Record<string, LayoutItem[]> = {};
        for (const key of Object.keys(s.layouts)) {
          const layout = s.layouts[key];
          const leftItem = layout.find((l) => l.i === leftId);
          const rightItem = layout.find((l) => l.i === rightId);
          if (!leftItem || !rightItem || leftItem.y !== rightItem.y) {
            nextLayouts[key] = layout;
            continue;
          }
          nextLayouts[key] = layout.map((l) => {
            if (l.i === leftId) return { ...l, w: leftW };
            if (l.i === rightId) return { ...l, x: leftItem.x + leftW, w: rightW };
            return l;
          });
        }
        return { ...s, layouts: nextLayouts };
      }),
    );
  };

  const moveCardInSectionHandler = (sectionId: string, cardId: string, dir: -1 | 1) => {
    if (mode === 'builder') {
      // Builder: sequence-aware (row 경계 넘기 + 균등 분할 재계산)
      updateSections((ss) => builderMoveCard(ss, sectionId, cardId, dir, preset));
    } else {
      updateSections((ss) =>
        ss.map((s) => (s.id === sectionId ? moveCardInSection(s, cardId, dir, preset) : s)),
      );
    }
  };

  const handleReorderInSection = (
    sectionId: string,
    srcCardId: string,
    targetCardId: string,
  ) => {
    if (mode === 'builder') {
      // Builder: 균등 분할 정책 (builderInsertCardAt)
      updateSections((ss) => {
        const sec = ss.find((s) => s.id === sectionId);
        if (!sec) return ss;
        const targetIdx = sec.cards.findIndex((c) => c.id === targetCardId);
        if (targetIdx === -1) return ss;
        return builderInsertCardAt(ss, sectionId, srcCardId, sectionId, targetIdx, preset);
      });
    } else {
      updateSections((ss) =>
        ss.map((s) =>
          s.id === sectionId ? reorderCardInSection(s, srcCardId, targetCardId, preset) : s,
        ),
      );
    }
  };

  const handleMoveCardBetweenSections = (
    cardId: string,
    fromSectionId: string,
    toSectionId: string,
    targetCardId?: string,
  ) => {
    if (mode === 'builder') {
      // Builder: 균등 분할 정책 — 모든 영향 row가 12로 가득 차도록
      updateSections((ss) => {
        const toSec = ss.find((s) => s.id === toSectionId);
        const targetIdx = targetCardId
          ? toSec?.cards.findIndex((c) => c.id === targetCardId) ?? toSec?.cards.length ?? 0
          : toSec?.cards.length ?? 0;
        return builderInsertCardAt(ss, fromSectionId, cardId, toSectionId, targetIdx, preset);
      });
    } else if (fromSectionId === toSectionId) {
      // Edit + 같은 section: targetCardId 없으면 마지막으로 이동
      updateSections((ss) =>
        ss.map((s) => {
          if (s.id !== fromSectionId) return s;
          const fromIdx = s.cards.findIndex((c) => c.id === cardId);
          if (fromIdx === -1) return s;
          const cards = [...s.cards];
          const [item] = cards.splice(fromIdx, 1);
          if (targetCardId) {
            const tgtIdx = cards.findIndex((c) => c.id === targetCardId);
            if (tgtIdx === -1) cards.push(item);
            else cards.splice(tgtIdx, 0, item);
          } else {
            cards.push(item);
          }
          return regenerateSectionLayouts({ ...s, cards }, preset);
        }),
      );
    } else {
      updateSections((ss) =>
        moveCardBetweenSectionsState(ss, cardId, fromSectionId, toSectionId, targetCardId, preset),
      );
    }
  };

  const reorderCards = (srcId: string, targetId: string) => {
    setCards((cs) => {
      const srcIdx = cs.findIndex((c) => c.id === srcId);
      const targetIdx = cs.findIndex((c) => c.id === targetId);
      if (srcIdx === -1 || targetIdx === -1 || srcIdx === targetIdx) return cs;
      const out = [...cs];
      const [item] = out.splice(srcIdx, 1);
      out.splice(targetIdx, 0, item);
      return out;
    });
  };

  const handleActiveBpChange = useCallback((info: { key: string; cols: number }) => {
    setActiveBp((prev) => (prev.key === info.key && prev.cols === info.cols ? prev : info));
  }, []);

  const presetWidth = VIEWPORT_WIDTHS[viewport];
  const forcedWidth = customWidth ?? presetWidth;
  const stageStyle = forcedWidth ? { maxWidth: forcedWidth } : undefined;

  // Re-clamp base cols if user changes it (and reseed only if structure broke).
  useEffect(() => {
    setLayouts((curr) => {
      const bps = getBreakpoints(preset, cols);
      const next: Record<string, LayoutItem[]> = {};
      for (const bp of bps) {
        if (curr[bp.key]) next[bp.key] = curr[bp.key];
      }
      // If any bp missing (cols changed shape), reseed those.
      for (const bp of bps) {
        if (!next[bp.key]) {
          // build from canonical (largest) layout if available
          const canon = next[bps[0].key];
          if (canon) {
            next[bp.key] = canon.map((l) => ({
              ...l,
              w: Math.min(l.w, bp.cols),
              x: Math.min(l.x, Math.max(0, bp.cols - Math.min(l.w, bp.cols))),
            }));
          } else {
            next[bp.key] = [];
          }
        }
      }
      return next;
    });
  }, [cols, preset]);

  const exportLayout = layouts[activeBp.key] ?? [];

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-title">
          <span className="app-mark">◧</span>
          <span>Dashboard Grid Playground</span>
        </div>
        <PresetTabs active={presetId} onChange={setPresetId} />
        <div className="app-status">
          <span className={`mode-pill ${mode}`}>{mode}</span>
          {preset.supportsFreeMode && <span className={`policy-pill ${policy}`}>{policy}</span>}
          <span className="cols-pill" title={`active breakpoint: ${activeBp.key}`}>
            {activeBp.cols}c
          </span>
        </div>
      </header>

      <ViewportToolbar
        active={viewport}
        customWidth={customWidth}
        measuredWidth={stageWidth}
        onChange={setViewport}
        onCustomWidthChange={setCustomWidth}
      />

      <div className="app-body">
        <aside className="app-sidebar">
          {preset.engine === 'sections' ? (
            <ObjectPanel
              preset={preset}
              sections={sections}
              mode={mode}
              showGuides={showGuides}
              onModeChange={setMode}
              onAddCard={addCardToSectionHandler}
              onRemoveCard={removeCardFromSectionHandler}
              onAddNewRow={addNewRow}
              onRemoveSection={removeSection}
              onToggleGuides={setShowGuides}
              onReorderInSection={handleReorderInSection}
              onMoveCardBetweenSections={handleMoveCardBetweenSections}
              onReorderSections={handleReorderSections}
            />
          ) : (
            <ControlPanel
              preset={preset}
              mode={mode}
              policy={policy}
              cols={cols}
              rowHeight={rowHeight}
              marginX={marginX}
              marginY={marginY}
              cardCount={cards.length}
              showGuides={showGuides}
              activeCols={activeBp.cols}
              onModeChange={setMode}
              onPolicyChange={setPolicy}
              onColsChange={setCols}
              onRowHeightChange={setRowHeight}
              onMarginXChange={setMarginX}
              onMarginYChange={setMarginY}
              onAddCard={addCard}
              onReset={resetLayout}
              onToggleGuides={setShowGuides}
            />
          )}
        </aside>

        <main className="app-canvas">
          <div className="canvas-scroll">
            <div className="canvas-stage" ref={stageRef} style={stageStyle}>
              {preset.engine === 'sections' ? (
                <FlexEngine
                  preset={preset}
                  sections={sections}
                  mode={mode}
                  onAddCard={addCardToSectionHandler}
                  onRemoveCard={removeCardFromSectionHandler}
                  onLayoutsChange={setSectionLayouts}
                  onSetSectionTitle={setSectionTitle}
                  onAddSection={addSection}
                  onRemoveSection={removeSection}
                  onSetCardSize={setCardSizeHandler}
                  onMoveCardInSection={moveCardInSectionHandler}
                  onResizeColumns={resizeColumns}
                  onBuilderInsertAt={builderInsertAt}
                  onBuilderInsertNewRow={builderInsertNewRow}
                  showGuides={showGuides}
                  onActiveBpChange={handleActiveBpChange}
                  stackHandlers={{
                    onAddChild: addChildToStack,
                    onRemoveChild: removeChildFromStack,
                    onToggleDirection: toggleStackDirection,
                  }}
                  titleHandlers={titleHandlers}
                />
              ) : preset.engine === 'stack' ? (
                <ShopifyEngine
                  preset={preset}
                  cards={cards}
                  mode={mode}
                  onRemoveCard={removeCard}
                  onSetCardSpan={setCardSpan}
                  onMoveCard={moveCard}
                  onReorderCards={reorderCards}
                  onActiveBpChange={handleActiveBpChange}
                  stackHandlers={{
                    onAddChild: addChildToStack,
                    onRemoveChild: removeChildFromStack,
                    onToggleDirection: toggleStackDirection,
                  }}
                  titleHandlers={titleHandlers}
                />
              ) : (
                <RGLEngine
                  preset={preset}
                  mode={mode}
                  policy={policy}
                  cards={cards}
                  layouts={layouts}
                  baseCols={cols}
                  rowHeight={rowHeight}
                  margin={[marginX, marginY]}
                  showGuides={showGuides || !!preset.alwaysShowGuides}
                  onLayoutsChange={setLayouts}
                  onRemoveCard={removeCard}
                  onSetCardSize={setCardSizeFlat}
                  onActiveBpChange={handleActiveBpChange}
                  stackHandlers={{
                    onAddChild: addChildToStack,
                    onRemoveChild: removeChildFromStack,
                    onToggleDirection: toggleStackDirection,
                  }}
                  titleHandlers={titleHandlers}
                />
              )}
            </div>
          </div>
          <JsonExport layout={exportLayout} />
        </main>
      </div>
    </div>
  );
}
