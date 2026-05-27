import type { ReactNode } from 'react';
import { CardFrame } from './CardFrame';

interface Props {
  title: string;
  body?: string;
  onRemove?: () => void;
  showRemove?: boolean;
  headerExtra?: ReactNode;
  headerLead?: ReactNode;
}

const DEFAULT_BODY =
  '메이커 트랙은 자유 편집, 사용자 빌더 트랙은 정책 제약 — 한 엔진에 모드 토글로 듀얼 트랙을 표현합니다.';

export function TextCard({ title, body = DEFAULT_BODY, onRemove, showRemove, headerExtra, headerLead }: Props) {
  return (
    <CardFrame type="text" title={title} onRemove={onRemove} showRemove={showRemove} headerExtra={headerExtra} headerLead={headerLead}>
      <div className="text-body">{body}</div>
    </CardFrame>
  );
}
