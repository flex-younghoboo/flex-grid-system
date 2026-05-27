import type { CardType, EditorMode, JiraSlot, LayoutPolicy, Preset } from '../types';

interface Props {
  preset: Preset;
  mode: EditorMode;
  policy: LayoutPolicy;
  cols: number;
  rowHeight: number;
  marginX: number;
  marginY: number;
  cardCount: number;
  showGuides: boolean;
  activeCols: number;
  onModeChange: (m: EditorMode) => void;
  onPolicyChange: (p: LayoutPolicy) => void;
  onColsChange: (c: number) => void;
  onRowHeightChange: (h: number) => void;
  onMarginXChange: (m: number) => void;
  onMarginYChange: (m: number) => void;
  onAddCard: (type: CardType, widthOverride?: number) => void;
  onReset: () => void;
  onToggleGuides: (v: boolean) => void;
}

const CARD_TYPES: { type: CardType; label: string; hint: string }[] = [
  { type: 'title', label: '+ Title', hint: '제목·설명' },
  { type: 'kpi', label: '+ KPI', hint: '메트릭' },
  { type: 'chart', label: '+ Chart', hint: '시계열' },
  { type: 'table', label: '+ Table', hint: '표' },
  { type: 'text', label: '+ Text', hint: '텍스트' },
  { type: 'stack', label: '+ Stack', hint: 'Flex 컨테이너' },
];

const SLOT_LABEL: Record<JiraSlot, string> = { 1: '1-col (full)', 2: '2-col (half)', 3: '3-col (third)' };

export function ControlPanel({
  preset,
  mode,
  policy,
  cols,
  rowHeight,
  marginX,
  marginY,
  cardCount,
  showGuides,
  activeCols,
  onModeChange,
  onPolicyChange,
  onColsChange,
  onRowHeightChange,
  onMarginXChange,
  onMarginYChange,
  onAddCard,
  onReset,
  onToggleGuides,
}: Props) {
  const isJira = !!preset.slotPicker;
  const visibleCardTypes = CARD_TYPES.filter((c) => {
    if (c.type === 'stack') {
      return preset.cardWhitelist?.includes('stack') ?? false;
    }
    return true;
  });

  return (
    <div className="control-panel">
      <section className="cp-section">
        <h3>현재 프리셋</h3>
        <div className="cp-preset-name">{preset.label}</div>
        <div className="cp-preset-desc">{preset.description}</div>
        <ul className="cp-preset-notes">
          {preset.notes.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
        <div className="cp-source">{preset.source}</div>
      </section>

      <section className="cp-section">
        <h3>모드</h3>
        <div className={`cp-segment ${preset.lockAlways ? 'disabled' : ''}`}>
          <button
            className={mode === 'edit' ? 'on' : ''}
            onClick={() => onModeChange('edit')}
            disabled={!!preset.lockAlways}
          >
            {preset.supportsEditPreviewGating || preset.builder ? 'Edit (Maker)' : 'Edit'}
          </button>
          <button
            className={mode !== 'edit' ? 'on' : ''}
            onClick={() => onModeChange(preset.builder ? 'builder' : 'preview')}
            disabled={!!preset.lockAlways}
          >
            {preset.builder
              ? 'Builder (Constrained)'
              : preset.kioskOnPreview
                ? 'Preview (Kiosk)'
                : preset.supportsEditPreviewGating
                  ? 'Preview (Locked)'
                  : 'View'}
          </button>
        </div>
        {preset.lockAlways && (
          <p className="cp-hint accent">
            🔒 런타임 편집 비활성화 — 카드 span은 breakpoint마다 코드로 정의됨.
          </p>
        )}
        {mode === 'builder' && preset.builder && (
          <p className="cp-hint accent">
            🧱 Builder 모드: 카드 추가는 슬롯({preset.builder.slots.join('·')})에서만, width 드래그 잠금.
          </p>
        )}

        {preset.supportsFreeMode && (
          <>
            <div className="cp-label">레이아웃 정책</div>
            <div className="cp-segment">
              <button className={policy === 'ordered' ? 'on' : ''} onClick={() => onPolicyChange('ordered')}>
                ordered (정책)
              </button>
              <button className={policy === 'free' ? 'on' : ''} onClick={() => onPolicyChange('free')}>
                free (자유)
              </button>
            </div>
            <p className="cp-hint">
              {policy === 'ordered'
                ? '카드 삭제·이동 시 자동 vertical compact로 빈자리가 닫힘.'
                : '빈자리가 그대로 유지되고 충돌 시 못 놓음. 그리드 가이드로 빈칸이 보임.'}
            </p>
          </>
        )}

        {preset.lockWidthResize && (
          <p className="cp-hint accent">
            ⚠ width 잠금: 좌·우 리사이즈 핸들이 없습니다. 카드 추가 시 슬롯으로 폭을 선택.
          </p>
        )}
      </section>

      <section className="cp-section">
        <h3>그리드 설정</h3>
        <label className="cp-row">
          <span>cols (base)</span>
          <input
            type="number"
            min={1}
            max={48}
            value={cols}
            onChange={(e) => onColsChange(Math.max(1, Math.min(48, Number(e.target.value) || 1)))}
          />
        </label>
        {preset.responsive && (
          <div className="cp-active-cols">
            현재 폭에서 활성 cols = <strong>{activeCols}</strong>
          </div>
        )}
        <label className="cp-row">
          <span>row height</span>
          <input
            type="number"
            min={10}
            max={200}
            value={rowHeight}
            onChange={(e) => onRowHeightChange(Math.max(10, Math.min(200, Number(e.target.value) || 10)))}
          />
        </label>
        <label className="cp-row">
          <span>margin X</span>
          <input
            type="number"
            min={0}
            max={40}
            value={marginX}
            onChange={(e) => onMarginXChange(Math.max(0, Math.min(40, Number(e.target.value) || 0)))}
          />
        </label>
        <label className="cp-row">
          <span>margin Y</span>
          <input
            type="number"
            min={0}
            max={40}
            value={marginY}
            onChange={(e) => onMarginYChange(Math.max(0, Math.min(40, Number(e.target.value) || 0)))}
          />
        </label>
        <label className="cp-row cp-toggle">
          <span>그리드 가이드</span>
          <input type="checkbox" checked={showGuides} onChange={(e) => onToggleGuides(e.target.checked)} />
        </label>
      </section>

      <section className="cp-section">
        <h3>카드 추가 ({cardCount})</h3>
        {preset.engine === 'sections' ? (
          <p className="cp-hint">
            🪟 Section 헤더에서 카드를 추가하세요. (Dashboard &gt; Section &gt; Card)
          </p>
        ) : isJira ? (
          <div className="cp-cards">
            {visibleCardTypes
              .filter((c) => c.type !== 'stack')
              .map((c) => (
                <div key={c.type} className="cp-jira-slot-group">
                  <div className="cp-jira-type">{c.label.replace('+ ', '')}</div>
                  <div className="cp-jira-slots">
                    {preset.slotPicker!.slots.map((s) => (
                      <button
                        key={s}
                        className="cp-jira-slot"
                        onClick={() => onAddCard(c.type, preset.slotPicker!.cardSpanForSlot[s])}
                        title={SLOT_LABEL[s]}
                      >
                        {s}/3
                      </button>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        ) : mode === 'builder' && preset.builder ? (
          <div className="cp-cards">
            {visibleCardTypes.map((c) => (
              <div key={c.type} className="cp-jira-slot-group">
                <div className="cp-jira-type">{c.label.replace('+ ', '')}</div>
                <div className="cp-jira-slots">
                  {preset.builder!.slots.map((w) => (
                    <button
                      key={w}
                      className="cp-jira-slot"
                      onClick={() => onAddCard(c.type, w)}
                      title={`width = ${w}/12`}
                    >
                      {w}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="cp-cards">
            {visibleCardTypes.map((c) => {
              const size = preset.cardSizes[c.type];
              return (
                <button key={c.type} className="cp-add-card" onClick={() => onAddCard(c.type)}>
                  <span className="cp-add-card-label">{c.label}</span>
                  <span className="cp-add-card-hint">
                    {c.hint} · {size.default.w}×{size.default.h} cells
                  </span>
                </button>
              );
            })}
          </div>
        )}
        <button className="cp-reset" onClick={onReset}>
          ↺ 프리셋 기본 레이아웃으로 리셋
        </button>
      </section>
    </div>
  );
}
