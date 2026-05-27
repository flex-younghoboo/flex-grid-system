import type { ViewportPreset } from '../types';
import { VIEWPORT_WIDTHS } from '../types';

interface Props {
  active: ViewportPreset;
  customWidth: number | null;
  onChange: (v: ViewportPreset) => void;
  onCustomWidthChange: (w: number | null) => void;
  measuredWidth: number;
}

const PRESETS: { id: ViewportPreset; label: string; w: string }[] = [
  { id: 'auto', label: 'Auto', w: 'fluid' },
  { id: 'desktop', label: 'Desktop', w: '1440' },
  { id: 'laptop', label: 'Laptop', w: '1024' },
  { id: 'tablet', label: 'Tablet', w: '768' },
  { id: 'mobile', label: 'Mobile', w: '375' },
];

export function ViewportToolbar({ active, customWidth, onChange, onCustomWidthChange, measuredWidth }: Props) {
  return (
    <div className="viewport-toolbar">
      <div className="vp-label">Canvas width</div>
      <div className="vp-presets">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            className={`vp-btn ${active === p.id && customWidth === null ? 'on' : ''}`}
            onClick={() => {
              onChange(p.id);
              onCustomWidthChange(null);
            }}
          >
            <span className="vp-btn-label">{p.label}</span>
            <span className="vp-btn-width">{p.w}px</span>
          </button>
        ))}
      </div>
      <div className="vp-custom">
        <input
          type="range"
          min={320}
          max={1600}
          step={8}
          value={customWidth ?? VIEWPORT_WIDTHS[active] ?? measuredWidth}
          onChange={(e) => onCustomWidthChange(Number(e.target.value))}
        />
        <span className="vp-measured">{measuredWidth}px actual</span>
      </div>
    </div>
  );
}
