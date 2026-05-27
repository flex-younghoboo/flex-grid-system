declare module '*.css';

declare module 'react-grid-layout' {
  import type { ComponentType, CSSProperties, ReactNode, Ref } from 'react';

  export interface Layout {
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
    isDraggable?: boolean;
    isResizable?: boolean;
    moved?: boolean;
  }

  export type Layouts = Record<string, Layout[]>;

  export type ResizeHandle = 's' | 'w' | 'e' | 'n' | 'sw' | 'nw' | 'se' | 'ne';

  export interface CoreProps {
    className?: string;
    style?: CSSProperties;
    rowHeight?: number;
    margin?: [number, number];
    containerPadding?: [number, number];
    isDraggable?: boolean;
    isResizable?: boolean;
    isBounded?: boolean;
    compactType?: 'vertical' | 'horizontal' | null;
    preventCollision?: boolean;
    draggableHandle?: string;
    draggableCancel?: string;
    resizeHandles?: ResizeHandle[] | string[];
    children?: ReactNode;
  }

  export interface ResponsiveProps extends CoreProps {
    layouts: Layouts;
    breakpoints: Record<string, number>;
    cols: Record<string, number>;
    width?: number;
    onLayoutChange?: (current: Layout[], all: Record<string, Layout[]>) => void;
    onBreakpointChange?: (breakpoint: string, cols: number) => void;
    onWidthChange?: (width: number, margin: [number, number], cols: number, containerPadding: [number, number] | null) => void;
  }

  export const Responsive: ComponentType<ResponsiveProps & { ref?: Ref<unknown> }>;
  export function WidthProvider<P>(C: ComponentType<P>): ComponentType<Omit<P, 'width'>>;

  export interface GridLayoutProps extends CoreProps {
    cols?: number;
    layout?: Layout[];
    width: number;
    onLayoutChange?: (layout: Layout[]) => void;
  }

  const GridLayout: ComponentType<GridLayoutProps>;
  export default GridLayout;
}
