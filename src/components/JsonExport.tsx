import { useState } from 'react';
import type { LayoutItem } from '../types';

interface Props {
  layout: LayoutItem[];
}

export function JsonExport({ layout }: Props) {
  const [open, setOpen] = useState(false);
  const text = JSON.stringify(layout, null, 2);

  return (
    <div className={`json-export ${open ? 'open' : ''}`}>
      <button className="json-toggle" onClick={() => setOpen((v) => !v)}>
        {open ? '▾' : '▸'} 레이아웃 JSON ({layout.length} items)
      </button>
      {open && (
        <pre className="json-content">
          <code>{text}</code>
        </pre>
      )}
    </div>
  );
}
