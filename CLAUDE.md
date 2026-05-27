# Claude — Project Context (next-session handoff)

이 파일은 다음 세션에서 빠르게 컨텍스트를 잡기 위한 메모. 코드 변경 전에 반드시 한 번 훑을 것.

## 한 줄 요약

여러 제품의 그리드 시스템을 비교·테스트하는 라이트 테마 React 플레이그라운드. **flex 프리셋이 메인**(메이커 트랙 = Edit · 사용자 빌더 트랙 = Builder의 듀얼 트랙).

## 작업 규칙 (사용자가 명시한 메모리)

- **큰 변경(데이터 모델, 새 컴포넌트, 멀티 파일, 모드/정책 추가)은 작업 전 컨펌받기**. 단순 작업은 바로 진행.
- **단계별 확인 없이 자율 수행** — 단 공유 상태 변경은 예외.
- 한국어로 응답.

## 핵심 정책 (반드시 알아야)

### flex Edit (메이커 트랙)
- 자유 RGL drag/resize
- `seedSections`로 시드 (한 그룹에 6 카드 자유 캔버스)
- ⋯ 메뉴에 사이즈 슬롯(3/4/6/8/12) + ◀▶ 순서
- ObjectPanel "그룹" 라벨

### flex Builder (사용자 빌더 트랙)
- **1 그룹 = 1 row** (시드 기준 — `seedSectionsBuilder`로 row 단위 sections 분리)
- 카드 추가는 `builderInsert` (기존 폭 유지, 빈자리 활용 → 자리 부족 시 새 row + 직전 row stretch)
- **Title 카드는 항상 단독 row + full width** (P1 정책 — `builderInsert(isTitle=true)`)
- height resize 시 변경 카드 기준 row 통일 (rebuildSectionEvenSplit는 기존 h 보존)
- ⠿ 드래그 (dnd-kit DragOverlay)
- BuilderColResizer로 카드 사이 폭 조정 (옆 카드 minW까지)
- 카드 좌·우 divider drop + row 사이 RowGapDroppable (새 row 생성)
- ObjectPanel에서 그룹 reorder, 카드 reorder, row-tail drop
- ⋯ 메뉴: 사이즈 슬롯 없음(Builder에선), 순서 ◀▶ + 삭제

### Title 카드 (공통)
- bg/border 없는 별도 패턴 (`<div class="title-card">`, CardFrame 안 거침)
- 좌측 ⠿ drag handle (hover 시 노출)
- 우측 hover toolbar: `− 설명 / + 설명` 토글 + ×
- description on/off 토글 시 layout h 자동(2 ↔ 1)
- padding 20px(상) / 12px(하) — 위 아래 카드와 시각 gap

### Shopify
- `engine: 'stack'` (flex-wrap, 격자 X)
- breakpoint 2단: desktop ≥768 / mobile <768
- Edit: 카드별 폭 slot picker (1/4·1/3·1/2·2/3·1/1)
- Preview: lockAlways가 아닌 mode === 'preview'에서 chrome 제거
- mobile 자동 column 폴딩
- rowHeight 40 (이전 56에서 줄임)

### Jira
- width 잠금(`lockWidthResize`) + slotPicker (1/2/3-col)
- 카드 hover 시 우상단 slot picker 노출 (`.rgl-size-picker`)

### Edit/Builder 분리 (flex)
- `sectionsByMode: { edit, builder }` — 두 모드 데이터 완전 분리
- 모드 전환 시 sections 교체
- preset 변경 시 둘 다 reseed

## 의존성 + 환경

- React 18 + Vite + TS + RGL 1.5 + @dnd-kit/core 6.3
- 위치: `~/dashboard-grid-playground`
- 실행: `pnpm dev` (port 5180)
- NODE_OPTIONS가 깨진 경우: `env NODE_OPTIONS= pnpm <cmd>`

## 미해결 / 후속 후보

1. **그룹 헤더(=Section.heading) 모델** — 사용자가 한번 거론. Title 카드 대신 section 자체에 heading. (현재 Title은 카드로 처리, P1 정책으로 단독 row)
2. **메인 그리드에서 다른 section으로 카드 drag** — dnd-kit으로 코드는 가능. UX 다듬기 필요
3. **시각 chrome 다듬기** — Figma `24:40767` 카드의 우상단 IconButton 시리즈(필터·정렬·확장) 미구현
4. **dashboard JSON export/import** — 시안 저장/공유

## 자주 잘못 들어가는 곳

- `rebuildSectionEvenSplit`: cards 순서 변경 시 호출. **기존 layout h 보존**(default h 무시). 카드 이동 시 도착 row h에 맞춤.
- `builderInsert`: 정책 a(빈자리 활용) / 정책 b(직전 row stretch + 새 row). `isTitle=true`면 무조건 새 row + full.
- App.tsx `addCardToSectionHandler`: `mode === 'builder'`면 `addCardToSectionBuilderKeepLayout` (builderInsert 사용), else `addCardToSection` (Edit용 default 폭).
- ObjectPanel drag: native HTML5. 카드 wrapper(`op-card-item`) 자체에 `draggable` (이전 button draggable에서 변경 — Chrome 일관성 픽스).
- 메인 그리드 drag: **Builder만 dnd-kit**, Edit은 RGL 자유 drag.

## 빌드 검증 명령

```bash
env NODE_OPTIONS= pnpm typecheck
env NODE_OPTIONS= pnpm build
```

## 최근 작업 history (시간 역순)

- seedSectionsBuilder 도입 (1 그룹 = 1 row 시드)
- Title 카드 별도 패턴 (bg 없음, hover toolbar, description on/off)
- ⋯ 팝업 z-index 픽스 (CSS `:has`)
- Builder Title 단독 row 정책 (P1)
- Builder add row 합쳐짐 픽스 (builderInsert 사용)
- Shopify rowHeight 56 → 40
- Title 카드 추가 + 모든 프리셋 cardSizes에 title
- "행" 라벨 → "그룹"
- Datadog 프리셋 삭제
- Jira hover slot picker
- Shopify margin 16 → 12
- dnd-kit 도입 (flex Builder 메인 그리드만)
- Edit/Builder sections state 분리
- 그룹 reorder + row-tail drop
- Title 카드 도입
- flex Edit/Builder 모드 추가 + builderInsertCardAt/AsNewRow
- ObjectPanel 도입 (flex 좌측 사이드바 대체)
- FlexEngine 시각 통합 (섹션 박스 chrome 제거)
- Builder row-by-row 통일 + full-fill
- flex 프리셋 추가 (Figma anatomy 매핑)
- Shopify "Polaris admin" 정확 모델로 재설계 (stack 엔진)
- 라이트 테마 토큰 도입 (Figma 추출)
