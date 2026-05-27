import type { ReactNode } from 'react';
import { CardFrame } from './CardFrame';
import { useContainerSize } from './useContainerSize';

interface Props {
  title: string;
  onRemove?: () => void;
  showRemove?: boolean;
  headerExtra?: ReactNode;
  headerLead?: ReactNode;
}

const ROWS = [
  ['React 18', '24.1k', '+3.2%'],
  ['Next.js', '18.7k', '+5.1%'],
  ['Remix', '9.4k', '-0.6%'],
  ['Vite', '12.2k', '+8.0%'],
  ['Astro', '7.1k', '+2.4%'],
  ['SvelteKit', '5.9k', '+1.1%'],
  ['Solid', '3.2k', '+0.4%'],
  ['Qwik', '2.7k', '+1.9%'],
];

export function TableCard({ title, onRemove, showRemove, headerExtra, headerLead }: Props) {
  const { ref, height } = useContainerSize();
  const visibleRows = Math.max(2, Math.floor((height - 56) / 28));

  return (
    <CardFrame type="table" title={title} onRemove={onRemove} showRemove={showRemove} headerExtra={headerExtra} headerLead={headerLead}>
      <div className="table-body" ref={ref}>
        <table>
          <thead>
            <tr>
              <th>Framework</th>
              <th>Users</th>
              <th>Δ</th>
            </tr>
          </thead>
          <tbody>
            {ROWS.slice(0, visibleRows).map((row) => (
              <tr key={row[0]}>
                <td>{row[0]}</td>
                <td>{row[1]}</td>
                <td className={row[2].startsWith('-') ? 'neg' : 'pos'}>{row[2]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </CardFrame>
  );
}
