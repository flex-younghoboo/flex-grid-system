import { useEffect, useState } from 'react';
import type { CardType, EditorMode, Preset, SectionInstance } from '../types';

interface Props {
  preset: Preset;
  sections: SectionInstance[];
  mode: EditorMode;
  showGuides: boolean;
  onModeChange: (m: EditorMode) => void;
  onAddCard: (sectionId: string, type: CardType, widthOverride?: number) => void;
  onRemoveCard: (sectionId: string, cardId: string) => void;
  onAddNewRow: (type: CardType) => void;
  onRemoveSection: (sectionId: string) => void;
  onToggleGuides: (v: boolean) => void;
  onReorderInSection: (sectionId: string, srcCardId: string, targetCardId: string) => void;
  onMoveCardBetweenSections: (
    cardId: string,
    fromSectionId: string,
    toSectionId: string,
    targetCardId?: string,
  ) => void;
  onReorderSections: (srcId: string, targetId: string) => void;
}

const CARD_TYPES_OFFER: { type: CardType; label: string }[] = [
  { type: 'title', label: 'Title' },
  { type: 'kpi', label: 'KPI' },
  { type: 'chart', label: 'Chart' },
  { type: 'table', label: 'Table' },
  { type: 'text', label: 'Text' },
];

const TYPE_DOT_COLOR: Record<CardType, string> = {
  kpi: '#2161dc',
  chart: '#09bb1b',
  table: '#f24b17',
  text: '#102a5c',
  stack: '#8a36ff',
  title: '#646f7a',
};

export function ObjectPanel({
  preset,
  sections,
  mode,
  showGuides,
  onModeChange,
  onAddCard,
  onRemoveCard,
  onAddNewRow,
  onRemoveSection,
  onToggleGuides,
  onReorderInSection,
  onMoveCardBetweenSections,
  onReorderSections,
}: Props) {
  const [addOpenForSection, setAddOpenForSection] = useState<string | null>(null);
  const [newRowMenuOpen, setNewRowMenuOpen] = useState(false);
  const [dragSrc, setDragSrc] = useState<
    | { kind: 'card'; cardId: string; sectionId: string }
    | { kind: 'section'; sectionId: string }
    | null
  >(null);
  const [dragOver, setDragOver] = useState<
    | { kind: 'card'; cardId: string; sectionId: string }
    | { kind: 'section-empty'; sectionId: string }
    | { kind: 'section-drop'; sectionId: string }
    | { kind: 'row-tail'; sectionId: string }
    | null
  >(null);

  useEffect(() => {
    if (!addOpenForSection) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.op-add-area')) {
        setAddOpenForSection(null);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [addOpenForSection]);

  useEffect(() => {
    if (!newRowMenuOpen) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.op-new-row-area')) {
        setNewRowMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [newRowMenuOpen]);

  void preset; // Builder slot picker는 제거됨 — preset.builder.slots 참조 안 함

  const handleAddTypeClick = (sectionId: string, type: CardType) => {
    // Builder: 균등 분할 자동 / Edit: default 폭 — App에서 분기
    onAddCard(sectionId, type);
    setAddOpenForSection(null);
  };

  const handleNewRowPick = (type: CardType) => {
    onAddNewRow(type);
    setNewRowMenuOpen(false);
  };

  return (
    <div className="object-panel">
      <header className="op-header">
        <h3 className="op-title">오브젝트 관리</h3>
      </header>

      <section className="op-mode">
        <div className="op-segment">
          <button
            className={mode === 'edit' ? 'on' : ''}
            onClick={() => onModeChange('edit')}
          >
            Edit
          </button>
          <button
            className={mode === 'builder' ? 'on' : ''}
            onClick={() => onModeChange(preset.builder ? 'builder' : 'preview')}
          >
            {preset.builder ? 'Builder' : 'Preview'}
          </button>
        </div>

        <div className="op-toolbar-row">
          <span className="op-toolbar-label">그리드 가이드</span>
          <div className="op-segment op-segment-sm">
            <button
              className={showGuides ? 'on' : ''}
              onClick={() => onToggleGuides(true)}
            >
              ON
            </button>
            <button
              className={!showGuides ? 'on' : ''}
              onClick={() => onToggleGuides(false)}
            >
              OFF
            </button>
          </div>
        </div>
      </section>

      <section className="op-sections">
        {sections.map((section, idx) => {
          const isAddOpen = addOpenForSection === section.id;
          const isSectionDropTarget =
            dragOver?.kind === 'section-drop' &&
            dragOver.sectionId === section.id &&
            dragSrc?.kind === 'section' &&
            dragSrc.sectionId !== section.id;
          const isSectionDragging = dragSrc?.kind === 'section' && dragSrc.sectionId === section.id;
          return (
            <div
              key={section.id}
              className={`op-section ${isSectionDropTarget ? 'drop-section' : ''} ${
                isSectionDragging ? 'dragging' : ''
              }`}
              onDragOver={(e) => {
                if (dragSrc?.kind === 'section' && dragSrc.sectionId !== section.id) {
                  e.preventDefault();
                  setDragOver({ kind: 'section-drop', sectionId: section.id });
                  return;
                }
                if (
                  dragSrc?.kind === 'card' &&
                  dragSrc.sectionId !== section.id &&
                  section.cards.length === 0
                ) {
                  e.preventDefault();
                  setDragOver({ kind: 'section-empty', sectionId: section.id });
                }
              }}
              onDragLeave={(e) => {
                if (e.currentTarget === e.target) setDragOver(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                if (dragSrc?.kind === 'section' && dragSrc.sectionId !== section.id) {
                  onReorderSections(dragSrc.sectionId, section.id);
                } else if (
                  dragSrc?.kind === 'card' &&
                  dragSrc.sectionId !== section.id &&
                  section.cards.length === 0
                ) {
                  onMoveCardBetweenSections(dragSrc.cardId, dragSrc.sectionId, section.id);
                }
                setDragSrc(null);
                setDragOver(null);
              }}
            >
              <div className="op-section-header">
                <button
                  className="op-section-handle"
                  draggable
                  onDragStart={(e) => {
                    setDragSrc({ kind: 'section', sectionId: section.id });
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', section.id);
                  }}
                  onDragEnd={() => {
                    setDragSrc(null);
                    setDragOver(null);
                  }}
                  title="드래그로 섹션 순서 변경"
                >
                  ⠿
                </button>
                <span className="op-section-label">그룹 {idx + 1}</span>
                {sections.length > 1 && (
                  <button
                    className="op-section-remove"
                    onClick={() => onRemoveSection(section.id)}
                    title="섹션 삭제"
                  >
                    ×
                  </button>
                )}
              </div>

              <div className="op-cards">
                {section.cards.length === 0 && (
                  <div
                    className={`op-section-empty ${
                      dragOver?.kind === 'section-empty' && dragOver.sectionId === section.id
                        ? 'drop-over'
                        : ''
                    }`}
                  >
                    카드 없음
                  </div>
                )}
                {section.cards.map((card) => {
                  const isCardDragSrc = dragSrc?.kind === 'card';
                  const isDropOver =
                    dragOver?.kind === 'card' &&
                    dragOver.cardId === card.id &&
                    dragOver.sectionId === section.id &&
                    isCardDragSrc &&
                    dragSrc.cardId !== card.id;
                  const isDragging = isCardDragSrc && dragSrc.cardId === card.id;
                  return (
                    <div
                      key={card.id}
                      className={`op-card-item ${isDropOver ? 'drop-over' : ''} ${
                        isDragging ? 'dragging' : ''
                      }`}
                      draggable
                      onDragStart={(e) => {
                        setDragSrc({ kind: 'card', cardId: card.id, sectionId: section.id });
                        e.dataTransfer.effectAllowed = 'move';
                        e.dataTransfer.setData(
                          'application/x-card',
                          JSON.stringify({ cardId: card.id, sectionId: section.id }),
                        );
                      }}
                      onDragEnd={() => {
                        setDragSrc(null);
                        setDragOver(null);
                      }}
                      onDragOver={(e) => {
                        if (!isCardDragSrc || dragSrc.cardId === card.id) return;
                        e.preventDefault();
                        e.stopPropagation();
                        if (
                          dragOver?.kind !== 'card' ||
                          dragOver.cardId !== card.id ||
                          dragOver.sectionId !== section.id
                        ) {
                          setDragOver({ kind: 'card', cardId: card.id, sectionId: section.id });
                        }
                      }}
                      onDragLeave={(e) => {
                        if (e.currentTarget === e.target) setDragOver(null);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const src = dragSrc;
                        setDragSrc(null);
                        setDragOver(null);
                        if (!src || src.kind !== 'card' || src.cardId === card.id) return;
                        if (src.sectionId === section.id) {
                          onReorderInSection(section.id, src.cardId, card.id);
                        } else {
                          onMoveCardBetweenSections(
                            src.cardId,
                            src.sectionId,
                            section.id,
                            card.id,
                          );
                        }
                      }}
                    >
                      <span className="op-card-handle" aria-hidden>⠿</span>
                      <span
                        className="op-card-dot"
                        style={{ backgroundColor: TYPE_DOT_COLOR[card.type] }}
                      />
                      <span className="op-card-title">{card.title}</span>
                      <button
                        className="op-card-remove"
                        draggable={false}
                        onMouseDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveCard(section.id, card.id);
                        }}
                        title="삭제"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}

                {dragSrc?.kind === 'card' && (
                  <div
                    className={`op-row-tail-drop ${
                      dragOver?.kind === 'row-tail' && dragOver.sectionId === section.id
                        ? 'drop-over'
                        : ''
                    }`}
                    onDragOver={(e) => {
                      if (!dragSrc || dragSrc.kind !== 'card') return;
                      e.preventDefault();
                      e.stopPropagation();
                      if (
                        dragOver?.kind !== 'row-tail' ||
                        dragOver.sectionId !== section.id
                      ) {
                        setDragOver({ kind: 'row-tail', sectionId: section.id });
                      }
                    }}
                    onDragLeave={(e) => {
                      if (e.currentTarget === e.target) setDragOver(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const src = dragSrc;
                      setDragSrc(null);
                      setDragOver(null);
                      if (!src || src.kind !== 'card') return;
                      onMoveCardBetweenSections(src.cardId, src.sectionId, section.id);
                    }}
                  >
                    <div className="op-row-tail-drop-line" />
                  </div>
                )}

                <div className="op-add-area">
                  <button
                    className="op-add-trigger"
                    onClick={() => {
                      setAddOpenForSection(isAddOpen ? null : section.id);
                                  }}
                  >
                    + 오브젝트 추가
                  </button>
                  {isAddOpen && (
                    <div className="op-add-menu">
                      {CARD_TYPES_OFFER.map((t) => (
                        <button
                          key={t.type}
                          onClick={() => handleAddTypeClick(section.id, t.type)}
                        >
                          + {t.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        <div className="op-new-row-area">
          <button
            className="op-add-section"
            onClick={() => setNewRowMenuOpen((v) => !v)}
          >
            + 새 그룹 추가
          </button>
          {newRowMenuOpen && (
            <div className="op-add-menu">
              {CARD_TYPES_OFFER.map((t) => (
                <button key={t.type} onClick={() => handleNewRowPick(t.type)}>
                  + {t.label} (새 그룹)
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

    </div>
  );
}
