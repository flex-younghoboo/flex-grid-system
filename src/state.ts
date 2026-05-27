import type { CardInstance, CardType, LayoutItem, Preset, SectionInstance } from './types';

const TITLES: Record<CardType, string[]> = {
  kpi: ['MRR', 'Active Users', 'Conversion', 'Churn', 'Trial → Paid', 'NPS'],
  chart: ['Sign-ups (12w)', 'DAU Trend', 'Revenue', 'Errors / hour', 'Latency p95'],
  table: ['Top Repos', 'Feature Adoption'],
  text: ['About this view', 'Notes'],
  stack: ['Group', 'Stack', 'Combined panel'],
  title: ['Title', 'Section header', 'Heading'],
};

let counter = 0;
const ids: Record<CardType, number> = { kpi: 0, chart: 0, table: 0, text: 0, stack: 0, title: 0 };

export function nextCardId(type: CardType) {
  counter += 1;
  return `${type}-${counter}`;
}

export function makeCard(type: CardType): CardInstance {
  const titles = TITLES[type];
  const i = ids[type]++ % titles.length;
  const card: CardInstance = { id: nextCardId(type), type, title: titles[i] };
  if (type === 'stack') {
    card.direction = 'row';
    card.children = [];
  }
  if (type === 'title') {
    card.heading = '제목을 입력하세요';
    card.description = '설명을 입력하세요';
  }
  return card;
}

export interface BreakpointDescriptor {
  key: string;
  breakpoint: number;
  cols: number;
  cardSpans?: Partial<Record<CardType, number>>;
}

export function getBreakpoints(preset: Preset, baseColsOverride?: number): BreakpointDescriptor[] {
  const baseCols = baseColsOverride ?? preset.cols;
  if (preset.responsive && preset.responsive.length > 0) {
    const sorted = [...preset.responsive].sort((a, b) => b.breakpoint - a.breakpoint);
    return sorted.map((stop, i) => ({
      key: `bp${i}`,
      breakpoint: stop.breakpoint,
      cols: i === 0 ? baseCols : stop.cols,
      cardSpans: stop.cardSpans,
    }));
  }
  if (preset.mobileBreakpoint) {
    return [
      { key: 'lg', breakpoint: preset.mobileBreakpoint, cols: baseCols },
      { key: 'xs', breakpoint: 0, cols: preset.mobileCols ?? 1 },
    ];
  }
  return [{ key: 'lg', breakpoint: 0, cols: baseCols }];
}

interface PlaceOptions {
  widthOverride?: number;
}

export function placeOne(
  card: CardInstance,
  existing: LayoutItem[],
  preset: Preset,
  cols: number,
  defaultWidthForType: number,
  defaultHeightForType: number,
  opts: PlaceOptions = {},
): LayoutItem {
  const size = preset.cardSizes[card.type];
  const wRaw = opts.widthOverride ?? defaultWidthForType;
  const w = Math.min(wRaw, cols);
  const h = defaultHeightForType;

  const occupancy: number[] = new Array(cols).fill(0);
  for (const item of existing) {
    for (let x = item.x; x < item.x + item.w && x < cols; x++) {
      occupancy[x] = Math.max(occupancy[x], item.y + item.h);
    }
  }

  let bestX = 0;
  let bestY = Number.POSITIVE_INFINITY;
  for (let x = 0; x <= cols - w; x++) {
    let y = 0;
    for (let dx = 0; dx < w; dx++) y = Math.max(y, occupancy[x + dx]);
    if (y < bestY) {
      bestY = y;
      bestX = x;
    }
  }

  const lockWidth = !!preset.lockWidthResize;

  return {
    i: card.id,
    x: bestX,
    y: bestY === Number.POSITIVE_INFINITY ? 0 : bestY,
    w,
    h,
    minW: lockWidth ? w : size.min.w,
    maxW: lockWidth ? w : size.max?.w,
    minH: size.min.h,
    maxH: size.max?.h,
  };
}

export function generateLayoutForCols(
  cards: CardInstance[],
  preset: Preset,
  cols: number,
  cardSpans?: Partial<Record<CardType, number>>,
): LayoutItem[] {
  const out: LayoutItem[] = [];
  for (const c of cards) {
    const size = preset.cardSizes[c.type];
    const w = cardSpans?.[c.type] ?? size.default.w;
    const item = placeOne(c, out, preset, cols, w, size.default.h);
    out.push(item);
  }
  return out;
}

export function seedDefault(preset: Preset, baseColsOverride?: number): { cards: CardInstance[]; layouts: Record<string, LayoutItem[]> } {
  ids.kpi = 0;
  ids.chart = 0;
  ids.table = 0;
  ids.text = 0;
  const types: CardType[] = ['kpi', 'kpi', 'kpi', 'kpi', 'chart', 'chart', 'table', 'text'];
  const cards: CardInstance[] = types.map((t) => makeCard(t));
  const bps = getBreakpoints(preset, baseColsOverride);
  const layouts: Record<string, LayoutItem[]> = {};
  for (const bp of bps) {
    layouts[bp.key] = generateLayoutForCols(cards, preset, bp.cols, bp.cardSpans);
  }
  return { cards, layouts };
}

export function addCardToLayouts(
  card: CardInstance,
  layouts: Record<string, LayoutItem[]>,
  preset: Preset,
  bps: BreakpointDescriptor[],
  widthOverride?: number,
): Record<string, LayoutItem[]> {
  const size = preset.cardSizes[card.type];
  const next: Record<string, LayoutItem[]> = {};
  for (const bp of bps) {
    const existing = layouts[bp.key] ?? [];
    const defaultW = bp.cardSpans?.[card.type] ?? size.default.w;
    const item = placeOne(card, existing, preset, bp.cols, defaultW, size.default.h, { widthOverride });
    next[bp.key] = [...existing, item];
  }
  return next;
}

export function removeCardFromLayouts(
  id: string,
  layouts: Record<string, LayoutItem[]>,
): Record<string, LayoutItem[]> {
  const next: Record<string, LayoutItem[]> = {};
  for (const key of Object.keys(layouts)) {
    next[key] = layouts[key].filter((l) => l.i !== id);
  }
  return next;
}

// ─── Section helpers (flex engine) ────────────────────────────────────────

let sectionCounter = 0;
const DEFAULT_SECTION_TITLES = ['요약', '판매', '운영', 'Trends'];

export function nextSectionId() {
  return `section-${++sectionCounter}`;
}

export function makeSection(preset: Preset, cards: CardInstance[] = []): SectionInstance {
  const idx = sectionCounter % DEFAULT_SECTION_TITLES.length;
  const title = DEFAULT_SECTION_TITLES[idx] ?? `Section ${sectionCounter + 1}`;
  const id = nextSectionId();
  const bps = getBreakpoints(preset);
  const layouts: Record<string, LayoutItem[]> = {};
  for (const bp of bps) {
    layouts[bp.key] = generateLayoutForCols(cards, preset, bp.cols, bp.cardSpans);
  }
  return { id, title, cards, layouts };
}

/**
 * Builder 전용 시드 — row 단위로 sections 분리.
 * ObjectPanel '그룹 N'과 메인 그리드 row가 1:1로 일치하도록.
 */
export function seedSectionsBuilder(preset: Preset): SectionInstance[] {
  sectionCounter = 0;
  ids.kpi = 0;
  ids.chart = 0;
  ids.table = 0;
  ids.text = 0;
  ids.stack = 0;
  ids.title = 0;

  const titleCard = makeCard('title');
  const titleSection = makeSection(preset, [titleCard]);

  const kpis = [makeCard('kpi'), makeCard('kpi'), makeCard('kpi'), makeCard('kpi')];
  const kpiSection = makeSection(preset, kpis);

  const charts = [makeCard('chart'), makeCard('chart')];
  const chartSection = makeSection(preset, charts);

  const tableCard = makeCard('table');
  const tableSection = makeSection(preset, [tableCard]);

  // 각 section의 layout을 균등 분할로 rebuild (1 section = 1 row)
  return [titleSection, kpiSection, chartSection, tableSection].map((s) =>
    rebuildSectionEvenSplit(s, preset),
  );
}

export function seedSections(preset: Preset): SectionInstance[] {
  sectionCounter = 0;
  ids.kpi = 0;
  ids.chart = 0;
  ids.table = 0;
  ids.text = 0;
  ids.stack = 0;

  // Section 1: KPIs + main chart
  const s1Cards: CardInstance[] = [
    makeCard('kpi'),
    makeCard('kpi'),
    makeCard('kpi'),
    makeCard('kpi'),
    makeCard('chart'),
    makeCard('table'),
  ];
  const s1 = makeSection(preset, s1Cards);

  // Section 2: smaller charts + text
  const s2Cards: CardInstance[] = [makeCard('chart'), makeCard('chart'), makeCard('text')];
  const s2 = makeSection(preset, s2Cards);

  return [s1, s2];
}

export function addCardToSection(
  section: SectionInstance,
  card: CardInstance,
  preset: Preset,
  widthOverride?: number,
): SectionInstance {
  const bps = getBreakpoints(preset);
  return {
    ...section,
    cards: [...section.cards, card],
    layouts: addCardToLayouts(card, section.layouts, preset, bps, widthOverride),
  };
}

export function removeCardFromSection(section: SectionInstance, cardId: string): SectionInstance {
  return {
    ...section,
    cards: section.cards.filter((c) => c.id !== cardId),
    layouts: removeCardFromLayouts(cardId, section.layouts),
  };
}

// ─── Builder policies (flex builder mode) ─────────────────────────────────

/** Same y(row) → all items get max h. */
export function normalizeRowHeights(layout: LayoutItem[]): LayoutItem[] {
  const byY = new Map<number, LayoutItem[]>();
  for (const l of layout) {
    const arr = byY.get(l.y) ?? [];
    arr.push(l);
    byY.set(l.y, arr);
  }
  const out: LayoutItem[] = [];
  for (const arr of byY.values()) {
    const maxH = Math.max(...arr.map((i) => i.h));
    for (const item of arr) {
      out.push({ ...item, h: maxH });
    }
  }
  return out;
}

/** Stretch a row's items to fill `cols` width (preserve x order). */
function stretchRowToFill(rowItems: LayoutItem[], cols: number): LayoutItem[] {
  const sorted = [...rowItems].sort((a, b) => a.x - b.x);
  const totalW = sorted.reduce((s, i) => s + i.w, 0);
  if (totalW >= cols) return sorted;
  const remaining = cols - totalW;
  const count = sorted.length;
  const base = Math.floor(remaining / count);
  const extra = remaining - base * count;
  let cursor = 0;
  return sorted.map((item, i) => {
    const addW = base + (i < extra ? 1 : 0);
    const newW = item.w + addW;
    const result = { ...item, x: cursor, w: newW };
    cursor += newW;
    return result;
  });
}

/** Builder insertion policy: fit in last row if room, otherwise stretch last row to fill and start a new row. */
export function builderInsert(
  layout: LayoutItem[],
  cardId: string,
  cardW: number,
  cardH: number,
  cols: number,
  /** title 카드는 항상 단독 row + full width (다른 카드와 공유 X) */
  isTitle: boolean = false,
): LayoutItem[] {
  if (cols <= 1) {
    const y = layout.length > 0 ? Math.max(...layout.map((l) => l.y + l.h)) : 0;
    return [...layout, { i: cardId, x: 0, y, w: 1, h: cardH }];
  }
  if (layout.length === 0) {
    return [{ i: cardId, x: 0, y: 0, w: isTitle ? cols : cardW, h: cardH }];
  }
  const ys = Array.from(new Set(layout.map((l) => l.y))).sort((a, b) => a - b);
  const lastY = ys[ys.length - 1];
  const lastRow = layout.filter((l) => l.y === lastY).sort((a, b) => a.x - b.x);
  const lastRowWidth = lastRow.reduce((sum, l) => sum + l.w, 0);
  const remaining = cols - lastRowWidth;

  // Title: 빈자리 활용 안 함. 항상 새 row, full width. 직전 row stretch.
  if (isTitle) {
    const others = layout.filter((l) => l.y !== lastY);
    const stretched = stretchRowToFill(lastRow, cols);
    const lastH = Math.max(...stretched.map((s) => s.h));
    const newY = lastY + lastH;
    return [...others, ...stretched, { i: cardId, x: 0, y: newY, w: cols, h: cardH }];
  }

  if (cardW <= remaining) {
    return [...layout, { i: cardId, x: lastRowWidth, y: lastY, w: cardW, h: cardH }];
  }
  const others = layout.filter((l) => l.y !== lastY);
  const stretched = stretchRowToFill(lastRow, cols);
  const lastH = Math.max(...stretched.map((s) => s.h));
  const newY = lastY + lastH;
  return [...others, ...stretched, { i: cardId, x: 0, y: newY, w: cardW, h: cardH }];
}

export function regenerateSectionLayouts(section: SectionInstance, preset: Preset): SectionInstance {
  const bps = getBreakpoints(preset);
  const layouts: Record<string, LayoutItem[]> = {};
  for (const bp of bps) {
    layouts[bp.key] = generateLayoutForCols(section.cards, preset, bp.cols, bp.cardSpans);
  }
  return { ...section, layouts };
}

export function reorderCardInSection(
  section: SectionInstance,
  srcCardId: string,
  targetCardId: string,
  preset: Preset,
): SectionInstance {
  const srcIdx = section.cards.findIndex((c) => c.id === srcCardId);
  const tgtIdx = section.cards.findIndex((c) => c.id === targetCardId);
  if (srcIdx === -1 || tgtIdx === -1 || srcIdx === tgtIdx) return section;
  const next = [...section.cards];
  const [item] = next.splice(srcIdx, 1);
  next.splice(tgtIdx, 0, item);
  return regenerateSectionLayouts({ ...section, cards: next }, preset);
}

/** flex: 카드 삭제 시 같은 row의 남은 카드들을 stretch로 12 채움 */
export function removeCardWithRowFill(
  section: SectionInstance,
  cardId: string,
  preset: Preset,
): SectionInstance {
  const bps = getBreakpoints(preset);
  const nextLayouts: Record<string, LayoutItem[]> = {};
  for (const bp of bps) {
    const layout = section.layouts[bp.key] ?? [];
    const removed = layout.find((l) => l.i === cardId);
    if (!removed) {
      nextLayouts[bp.key] = layout;
      continue;
    }
    const removedY = removed.y;
    const filtered = layout.filter((l) => l.i !== cardId);
    const sameRow = filtered.filter((l) => l.y === removedY);
    if (sameRow.length === 0) {
      nextLayouts[bp.key] = filtered;
    } else {
      const stretched = stretchRowToFill(sameRow, bp.cols);
      const others = filtered.filter((l) => l.y !== removedY);
      nextLayouts[bp.key] = [...others, ...stretched];
    }
  }
  return {
    ...section,
    cards: section.cards.filter((c) => c.id !== cardId),
    layouts: nextLayouts,
  };
}

/** Set a single card's width in all breakpoint layouts. */
export function setCardSizeInSection(
  section: SectionInstance,
  cardId: string,
  newW: number,
  preset: Preset,
): SectionInstance {
  const bps = getBreakpoints(preset);
  const nextLayouts: Record<string, LayoutItem[]> = {};
  for (const bp of bps) {
    const layout = section.layouts[bp.key] ?? [];
    const clampedW = Math.max(1, Math.min(newW, bp.cols));
    nextLayouts[bp.key] = layout.map((l) =>
      l.i === cardId ? { ...l, w: clampedW, maxW: undefined, minW: undefined } : l,
    );
  }
  return { ...section, layouts: nextLayouts };
}

/** Swap card with neighbor in section.cards (+ regenerate layouts row-by-row). */
export function moveCardInSection(
  section: SectionInstance,
  cardId: string,
  dir: -1 | 1,
  preset: Preset,
): SectionInstance {
  const idx = section.cards.findIndex((c) => c.id === cardId);
  if (idx === -1) return section;
  const nextIdx = idx + dir;
  if (nextIdx < 0 || nextIdx >= section.cards.length) return section;
  const cards = [...section.cards];
  [cards[idx], cards[nextIdx]] = [cards[nextIdx], cards[idx]];
  return regenerateSectionLayouts({ ...section, cards }, preset);
}

export function moveCardBetweenSections(
  sections: SectionInstance[],
  cardId: string,
  fromSectionId: string,
  toSectionId: string,
  targetCardId: string | undefined,
  preset: Preset,
): SectionInstance[] {
  if (fromSectionId === toSectionId) return sections;
  const fromSec = sections.find((s) => s.id === fromSectionId);
  const toSec = sections.find((s) => s.id === toSectionId);
  if (!fromSec || !toSec) return sections;
  const card = fromSec.cards.find((c) => c.id === cardId);
  if (!card) return sections;

  const newFrom = regenerateSectionLayouts(
    { ...fromSec, cards: fromSec.cards.filter((c) => c.id !== cardId) },
    preset,
  );

  let nextCards: CardInstance[];
  if (targetCardId) {
    const tgtIdx = toSec.cards.findIndex((c) => c.id === targetCardId);
    if (tgtIdx === -1) {
      nextCards = [...toSec.cards, card];
    } else {
      nextCards = [...toSec.cards];
      nextCards.splice(tgtIdx, 0, card);
    }
  } else {
    nextCards = [...toSec.cards, card];
  }
  const newTo = regenerateSectionLayouts({ ...toSec, cards: nextCards }, preset);

  return sections.map((s) => {
    if (s.id === fromSectionId) return newFrom;
    if (s.id === toSectionId) return newTo;
    return s;
  });
}

// ─── Section reorder ──────────────────────────────────────────────────────

export function reorderSections(
  sections: SectionInstance[],
  srcId: string,
  targetId: string,
): SectionInstance[] {
  const srcIdx = sections.findIndex((s) => s.id === srcId);
  const tgtIdx = sections.findIndex((s) => s.id === targetId);
  if (srcIdx === -1 || tgtIdx === -1 || srcIdx === tgtIdx) return sections;
  const next = [...sections];
  const [item] = next.splice(srcIdx, 1);
  next.splice(tgtIdx, 0, item);
  return next;
}

export function moveSection(
  sections: SectionInstance[],
  sectionId: string,
  dir: -1 | 1,
): SectionInstance[] {
  const idx = sections.findIndex((s) => s.id === sectionId);
  if (idx === -1) return sections;
  const nextIdx = idx + dir;
  if (nextIdx < 0 || nextIdx >= sections.length) return sections;
  const next = [...sections];
  [next[idx], next[nextIdx]] = [next[nextIdx], next[idx]];
  return next;
}

// ─── Builder column-split add ─────────────────────────────────────────────

/**
 * section.cards 순서대로 12를 N등분해 layouts 재생성.
 * row 내 h는: 기존 카드들의 layout h가 있으면 그것의 max(=사용자가 수정한 h 보존),
 *           없으면 default h (새 section). 새로 들어온 카드는 도착 row의 h에 맞춤.
 */
export function rebuildSectionEvenSplit(section: SectionInstance, preset: Preset): SectionInstance {
  const bps = getBreakpoints(preset);
  const nextLayouts: Record<string, LayoutItem[]> = {};
  for (const bp of bps) {
    const N = section.cards.length;
    if (N === 0) {
      nextLayouts[bp.key] = [];
      continue;
    }
    const prevLayout = section.layouts[bp.key] ?? [];
    if (bp.cols <= 1) {
      nextLayouts[bp.key] = section.cards.map((c, idx) => {
        const prev = prevLayout.find((p) => p.i === c.id);
        return {
          i: c.id,
          x: 0,
          y: idx,
          w: 1,
          h: prev?.h ?? preset.cardSizes[c.type].default.h,
        };
      });
      continue;
    }
    const baseW = Math.floor(bp.cols / N);
    const extra = bp.cols - baseW * N;
    // 도착 row의 기존 카드 h 모음 — 그 max를 row h로. 없으면 default.
    const existingHs = section.cards
      .map((c) => prevLayout.find((p) => p.i === c.id)?.h)
      .filter((h): h is number => h !== undefined);
    const rowH =
      existingHs.length > 0
        ? Math.max(...existingHs)
        : Math.max(...section.cards.map((c) => preset.cardSizes[c.type].default.h));
    let cursor = 0;
    nextLayouts[bp.key] = section.cards.map((c, idx) => {
      const w = baseW + (idx < extra ? 1 : 0);
      const item: LayoutItem = { i: c.id, x: cursor, y: 0, w, h: rowH };
      cursor += w;
      return item;
    });
  }
  return { ...section, layouts: nextLayouts };
}

/** Builder: 카드 추가 시 모든 카드 폭을 12/N 균등 분할. */
export function addCardEvenSplit(
  section: SectionInstance,
  card: CardInstance,
  preset: Preset,
): SectionInstance {
  const newCards = [...section.cards, card];
  return rebuildSectionEvenSplit({ ...section, cards: newCards }, preset);
}

/**
 * Builder: 카드를 src에서 빼서 target section의 targetIdx 자리에 삽입.
 * - 같은 section: cards 순서만 변경
 * - 다른 section: src section 카드 -1, target section 카드 +1
 * - 두 section 모두 균등 재분할
 * - src section이 비면 자동 삭제
 */
export function builderInsertCardAt(
  sections: SectionInstance[],
  srcSectionId: string,
  srcCardId: string,
  targetSectionId: string,
  targetIdx: number,
  preset: Preset,
): SectionInstance[] {
  const srcSecIdx = sections.findIndex((s) => s.id === srcSectionId);
  if (srcSecIdx === -1) return sections;
  const card = sections[srcSecIdx].cards.find((c) => c.id === srcCardId);
  if (!card) return sections;

  if (srcSectionId === targetSectionId) {
    const sec = sections[srcSecIdx];
    const fromIdx = sec.cards.findIndex((c) => c.id === srcCardId);
    if (fromIdx === -1) return sections;
    const newCards = [...sec.cards];
    newCards.splice(fromIdx, 1);
    const insertIdx = fromIdx < targetIdx ? targetIdx - 1 : targetIdx;
    const clampedIdx = Math.max(0, Math.min(insertIdx, newCards.length));
    newCards.splice(clampedIdx, 0, card);
    const rebuilt = rebuildSectionEvenSplit({ ...sec, cards: newCards }, preset);
    return sections.map((s, i) => (i === srcSecIdx ? rebuilt : s));
  }

  const tgtSecIdx = sections.findIndex((s) => s.id === targetSectionId);
  if (tgtSecIdx === -1) return sections;

  const newFromCards = sections[srcSecIdx].cards.filter((c) => c.id !== srcCardId);
  const newToCards = [...sections[tgtSecIdx].cards];
  const clampedIdx = Math.max(0, Math.min(targetIdx, newToCards.length));
  newToCards.splice(clampedIdx, 0, card);

  const rebuiltFrom = rebuildSectionEvenSplit(
    { ...sections[srcSecIdx], cards: newFromCards },
    preset,
  );
  const rebuiltTo = rebuildSectionEvenSplit(
    { ...sections[tgtSecIdx], cards: newToCards },
    preset,
  );

  const next = sections.map((s, i) => {
    if (i === srcSecIdx) return rebuiltFrom;
    if (i === tgtSecIdx) return rebuiltTo;
    return s;
  });
  return next.filter((s) => s.cards.length > 0);
}

/**
 * Builder: 카드를 src section에서 빼서 새 row(section)로 sections 배열의 insertAtIdx 자리에 삽입.
 * 출발 section이 비면 자동 제거. 모든 영향 section은 균등 재분할.
 */
export function builderInsertCardAsNewRow(
  sections: SectionInstance[],
  srcSectionId: string,
  srcCardId: string,
  insertAtIdx: number,
  preset: Preset,
): SectionInstance[] {
  const srcSecIdx = sections.findIndex((s) => s.id === srcSectionId);
  if (srcSecIdx === -1) return sections;
  const card = sections[srcSecIdx].cards.find((c) => c.id === srcCardId);
  if (!card) return sections;

  // 1. src section에서 카드 제거 후 rebuild
  const newFromCards = sections[srcSecIdx].cards.filter((c) => c.id !== srcCardId);
  const rebuiltFrom = rebuildSectionEvenSplit(
    { ...sections[srcSecIdx], cards: newFromCards },
    preset,
  );
  // 2. 새 section 1개 카드 = full width
  const newSec = makeSection(preset, [card]);
  const newSecRebuilt = rebuildSectionEvenSplit(newSec, preset);

  // 3. 원래 위치에 rebuiltFrom 적용
  const applied = sections.map((s, i) => (i === srcSecIdx ? rebuiltFrom : s));

  // 4. 빈 section 제거 — insertAtIdx 보정
  const willRemoveSrc = rebuiltFrom.cards.length === 0;
  let adjustedIdx = insertAtIdx;
  if (willRemoveSrc && srcSecIdx < insertAtIdx) {
    adjustedIdx = insertAtIdx - 1;
  }
  const filtered = applied.filter((s) => s.cards.length > 0);

  adjustedIdx = Math.max(0, Math.min(adjustedIdx, filtered.length));
  filtered.splice(adjustedIdx, 0, newSecRebuilt);
  return filtered;
}

/**
 * Builder: 카드를 sequence(좌→우, 위→아래)에서 한 자리 이동.
 * - 같은 section 내: cards swap
 * - section 마지막 카드의 ▶: 다음 section의 첫 자리로 이동 (출발 section 카드 -1, 도착 +1)
 * - section 첫 카드의 ◀: 이전 section의 마지막 자리로 이동
 * - 마지막 section의 마지막 카드의 ▶: 새 section 생성 + 카드 1개로
 * - row 카드 수가 변한 모든 section은 균등 분할 자동 재계산
 */
export function builderMoveCard(
  sections: SectionInstance[],
  sectionId: string,
  cardId: string,
  dir: -1 | 1,
  preset: Preset,
): SectionInstance[] {
  const fromSecIdx = sections.findIndex((s) => s.id === sectionId);
  if (fromSecIdx === -1) return sections;
  const fromSec = sections[fromSecIdx];
  const cardIdx = fromSec.cards.findIndex((c) => c.id === cardId);
  if (cardIdx === -1) return sections;

  // 같은 section 내 swap?
  const newIdxInSameSec = cardIdx + dir;
  if (newIdxInSameSec >= 0 && newIdxInSameSec < fromSec.cards.length) {
    const newCards = [...fromSec.cards];
    [newCards[cardIdx], newCards[newIdxInSameSec]] = [newCards[newIdxInSameSec], newCards[cardIdx]];
    const rebuilt = rebuildSectionEvenSplit({ ...fromSec, cards: newCards }, preset);
    return sections.map((s, i) => (i === fromSecIdx ? rebuilt : s));
  }

  // section 경계 넘기
  const targetSecIdx = fromSecIdx + dir;

  // 마지막 section의 마지막 카드 ▶ → 새 section 생성
  if (dir === 1 && targetSecIdx >= sections.length) {
    const card = fromSec.cards[cardIdx];
    const newFrom: SectionInstance = {
      ...fromSec,
      cards: fromSec.cards.filter((c) => c.id !== cardId),
    };
    const newSec = makeSection(preset, [card]);
    const rebuiltFrom = rebuildSectionEvenSplit(newFrom, preset);
    const rebuiltNew = rebuildSectionEvenSplit(newSec, preset);
    const out = sections.map((s, i) => (i === fromSecIdx ? rebuiltFrom : s));
    // 비어버린 from section 제거
    const filtered = out.filter((s) => s.cards.length > 0);
    return [...filtered, rebuiltNew];
  }

  // 첫 section의 첫 카드 ◀ → 동작 안 함
  if (dir === -1 && targetSecIdx < 0) {
    return sections;
  }

  const toSec = sections[targetSecIdx];
  const card = fromSec.cards[cardIdx];
  const newFromCards = fromSec.cards.filter((c) => c.id !== cardId);
  // dir=1: 다음 section의 맨 앞
  // dir=-1: 이전 section의 맨 뒤
  const newToCards = dir === 1 ? [card, ...toSec.cards] : [...toSec.cards, card];

  const rebuiltFrom = rebuildSectionEvenSplit({ ...fromSec, cards: newFromCards }, preset);
  const rebuiltTo = rebuildSectionEvenSplit({ ...toSec, cards: newToCards }, preset);

  const next = sections.map((s, i) => {
    if (i === fromSecIdx) return rebuiltFrom;
    if (i === targetSecIdx) return rebuiltTo;
    return s;
  });
  // 빈 section 자동 제거
  return next.filter((s) => s.cards.length > 0);
}

/** Builder: 카드 추가 시 기존 카드 폭 유지 + 빈자리 활용. 자리 부족하면 새 row.
 *  Title 카드는 항상 단독 row + full width (P1 정책). */
export function addCardToSectionBuilderKeepLayout(
  section: SectionInstance,
  card: CardInstance,
  preset: Preset,
): SectionInstance {
  const isTitle = card.type === 'title';
  const bps = getBreakpoints(preset);
  const nextLayouts: Record<string, LayoutItem[]> = {};
  for (const bp of bps) {
    const layout = section.layouts[bp.key] ?? [];
    const size = preset.cardSizes[card.type];
    const w = isTitle ? bp.cols : Math.min(size.default.w, bp.cols);
    // Title 기본 height: descriptionVisible !== false → 2, else 1
    const h = isTitle ? (card.descriptionVisible === false ? 1 : 2) : size.default.h;
    nextLayouts[bp.key] = builderInsert(layout, card.id, w, h, bp.cols, isTitle);
  }
  return { ...section, cards: [...section.cards, card], layouts: nextLayouts };
}

export function addCardToSectionBuilder(
  section: SectionInstance,
  card: CardInstance,
  preset: Preset,
  widthOverride?: number,
): SectionInstance {
  const bps = getBreakpoints(preset);
  const layouts: Record<string, LayoutItem[]> = {};
  const size = preset.cardSizes[card.type];
  for (const bp of bps) {
    const layout = section.layouts[bp.key] ?? [];
    const w = widthOverride ?? bp.cardSpans?.[card.type] ?? size.default.w;
    const clampedW = Math.min(w, bp.cols);
    const h = size.default.h;
    layouts[bp.key] = normalizeRowHeights(
      builderInsert(layout, card.id, clampedW, h, bp.cols),
    );
  }
  return {
    ...section,
    cards: [...section.cards, card],
    layouts,
  };
}
