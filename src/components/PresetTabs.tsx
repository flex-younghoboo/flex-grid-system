import { PRESET_ORDER, PRESETS } from '../presets';
import type { PresetId } from '../types';

interface Props {
  active: PresetId;
  onChange: (id: PresetId) => void;
}

export function PresetTabs({ active, onChange }: Props) {
  return (
    <div className="preset-tabs">
      {PRESET_ORDER.map((id) => (
        <button
          key={id}
          className={`preset-tab ${id === active ? 'active' : ''}`}
          onClick={() => onChange(id)}
        >
          <span className="preset-tab-label">{PRESETS[id].label}</span>
          <span className="preset-tab-meta">
            {PRESETS[id].cols}c · {PRESETS[id].rowHeight}px
          </span>
        </button>
      ))}
    </div>
  );
}
