interface Props {
  cols: number;
  rowHeight: number;
  margin: [number, number];
  containerPadding: [number, number];
  width: number;
  rows: number;
}

export function GridGuides({ cols, rowHeight, margin, containerPadding, width, rows }: Props) {
  if (width <= 0 || cols <= 0) return null;
  const [mx, my] = margin;
  const [px, py] = containerPadding;

  const colWidth = (width - 2 * px - (cols - 1) * mx) / cols;
  if (!isFinite(colWidth) || colWidth <= 0) return null;

  const lines: { x: number; w: number }[] = [];
  for (let c = 0; c < cols; c++) {
    const x = px + c * (colWidth + mx);
    lines.push({ x, w: colWidth });
  }

  const totalHeight = py * 2 + rows * (rowHeight + my) - my;

  const hLines: number[] = [];
  for (let r = 0; r <= rows; r++) {
    hLines.push(py + r * (rowHeight + my) - my / 2);
  }

  return (
    <div className="grid-guides" aria-hidden>
      <svg width={width} height={totalHeight}>
        {lines.map((l, i) => (
          <rect
            key={i}
            x={l.x}
            y={py}
            width={l.w}
            height={totalHeight - py * 2}
            fill="rgba(33, 97, 220, 0.04)"
            stroke="rgba(33, 97, 220, 0.18)"
            strokeWidth={1}
          />
        ))}
        {hLines.map((y, i) => (
          <line
            key={i}
            x1={px}
            x2={width - px}
            y1={y}
            y2={y}
            stroke="rgba(132, 132, 132, 0.12)"
            strokeDasharray="2 4"
          />
        ))}
        <text x={px + 4} y={py + 12} fill="rgba(132,132,132,0.6)" fontSize={10}>
          {cols} cols · {Math.round(colWidth)}px
        </text>
      </svg>
    </div>
  );
}
