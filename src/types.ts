export type CardType = 'kpi' | 'chart' | 'table' | 'text' | 'stack' | 'title';
export type ChildCardType = Exclude<CardType, 'stack'>;
export type StackDirection = 'row' | 'column';

export type EditorMode = 'edit' | 'preview' | 'builder';

export interface BuilderConfig {
  /** Allowed column-span slots (cols units, 1..cols) for adding cards in builder mode */
  slots: number[];
  /** Width drag is locked in builder mode (height-only resize) */
  lockWidthResize?: boolean;
  /** Height drag is locked too — positions only, sizes fixed */
  lockHeightResize?: boolean;
}

export type LayoutPolicy = 'ordered' | 'free';

export interface CardInstance {
  id: string;
  type: CardType;
  title: string;
  data?: unknown;
  /** Stack-specific: direction of nested flex layout */
  direction?: StackDirection;
  /** Stack-specific: nested child cards (one level only, no nested stacks) */
  children?: CardInstance[];
  /** Shopify engine: desktop column span override (3/4/6/8/12). When unset, falls back to cardSpans by type. */
  span?: number;
  /** Title card: 큰 제목 */
  heading?: string;
  /** Title card: 설명 */
  description?: string;
  /** Title card: 설명 표시 여부 (기본 true). false면 카드 height도 작아짐 */
  descriptionVisible?: boolean;
}

export interface LayoutItem {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  maxW?: number;
  minH?: number;
  maxH?: number;
  static?: boolean;
}

export interface CardSizePolicy {
  default: { w: number; h: number };
  min: { w: number; h: number };
  max?: { w: number; h: number };
}

export type PresetId = 'shopify' | 'grafana' | 'metabase' | 'jira' | 'retool' | 'flex';

export interface ResponsiveStop {
  breakpoint: number;
  cols: number;
  /** Polaris-style: per-card-type column span at this breakpoint. */
  cardSpans?: Partial<Record<CardType, number>>;
}

export type JiraSlot = 1 | 2 | 3;

export interface Preset {
  id: PresetId;
  label: string;
  source: string;
  description: string;
  cols: number;
  rowHeight: number;
  margin: [number, number];
  containerPadding: [number, number];
  mobileBreakpoint?: number;
  mobileCols?: number;
  /** Multi-stop responsive (Metabase-style). When set, overrides single mobileBreakpoint. */
  responsive?: ResponsiveStop[];
  supportsFreeMode?: boolean;
  defaultPolicy?: LayoutPolicy;
  supportsEditPreviewGating?: boolean;
  cardWhitelist?: CardType[];
  cardSizes: Record<CardType, CardSizePolicy>;
  /** Jira-style: lock width-resize entirely; only height resizable. */
  lockWidthResize?: boolean;
  /** Jira-style slot picker. Each slot maps to a column span. */
  slotPicker?: { slots: JiraSlot[]; cardSpanForSlot: Record<JiraSlot, number> };
  /** Grafana-style "kiosk" — strip card chrome in view/preview mode. */
  kioskOnPreview?: boolean;
  /** Always show grid guides when in edit mode. */
  alwaysShowGuides?: boolean;
  /** Polaris-style: runtime drag/resize is never allowed (code-only definition). */
  lockAlways?: boolean;
  /** Engine kind. 'rgl' (default) = react-grid-layout grid. 'stack' = flex-wrap stack (no grid). 'sections' = nested Dashboard > Section > Card grid (flex preset). */
  engine?: 'rgl' | 'stack' | 'sections';
  /** Dual-track 'builder' (user-builder) mode config. When set, the second mode toggle becomes 'Builder' instead of 'Preview'. */
  builder?: BuilderConfig;
  notes: string[];
}

export type ViewportPreset = 'auto' | 'desktop' | 'laptop' | 'tablet' | 'mobile';

export const VIEWPORT_WIDTHS: Record<ViewportPreset, number | null> = {
  auto: null,
  desktop: 1440,
  laptop: 1024,
  tablet: 768,
  mobile: 375,
};

export interface SectionInstance {
  id: string;
  title: string;
  cards: CardInstance[];
  /** Per-breakpoint layouts for this section's inner grid */
  layouts: Record<string, LayoutItem[]>;
}

export interface PlaygroundState {
  presetId: PresetId;
  mode: EditorMode;
  policy: LayoutPolicy;
  cards: CardInstance[];
  layout: LayoutItem[];
  colsOverride?: number;
  rowHeightOverride?: number;
  marginOverride?: [number, number];
}
