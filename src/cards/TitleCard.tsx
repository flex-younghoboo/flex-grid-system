import type { ReactNode } from 'react';

interface Props {
  title: string;
  heading?: string;
  description?: string;
  descriptionVisible?: boolean;
  onChangeHeading?: (v: string) => void;
  onChangeDescription?: (v: string) => void;
  onToggleDescription?: () => void;
  onRemove?: () => void;
  showRemove?: boolean;
  headerExtra?: ReactNode;
  headerLead?: ReactNode;
  editable?: boolean;
}

export function TitleCard({
  title,
  heading = '제목을 입력하세요',
  description = '설명을 입력하세요',
  descriptionVisible = true,
  onChangeHeading,
  onChangeDescription,
  onToggleDescription,
  onRemove,
  showRemove,
  headerExtra,
  headerLead,
  editable = true,
}: Props) {
  void title;
  const showDescription = descriptionVisible !== false;
  return (
    <div
      className={`title-card ${editable ? 'is-editable' : ''} ${
        showDescription ? 'has-description' : 'no-description'
      }`}
    >
      <div className="title-card-inner">
        <div className="title-card-row">
          {headerLead ? (
            <span className="title-card-lead">{headerLead}</span>
          ) : (
            editable && <span className="title-card-lead card-drag-handle">⠿</span>
          )}
          {editable ? (
            <input
              className="title-heading-input"
              value={heading}
              placeholder="제목을 입력하세요"
              onChange={(e) => onChangeHeading?.(e.target.value)}
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            />
          ) : (
            <h2 className="title-heading-display">{heading}</h2>
          )}
          {(headerExtra || onToggleDescription || (showRemove && onRemove)) && (
            <div
              className="title-card-actions no-drag"
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            >
              {editable && onToggleDescription && (
                <button
                  className="title-card-toggle-desc no-drag"
                  onMouseDown={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleDescription();
                  }}
                  title="설명 표시/숨김"
                >
                  {showDescription ? '− 설명' : '+ 설명'}
                </button>
              )}
              {headerExtra}
              {showRemove && onRemove && (
                <button
                  className="title-card-remove no-drag"
                  onMouseDown={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemove();
                  }}
                  aria-label="remove"
                >
                  ×
                </button>
              )}
            </div>
          )}
        </div>
        {showDescription &&
          (editable ? (
            <textarea
              className="title-description-input"
              value={description}
              placeholder="설명을 입력하세요 (선택)"
              onChange={(e) => onChangeDescription?.(e.target.value)}
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              rows={2}
            />
          ) : (
            <p className="title-description-display">{description}</p>
          ))}
      </div>
    </div>
  );
}
