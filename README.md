# Dashboard Grid Playground

여러 제품의 그리드 시스템을 비교·테스트하는 React 플레이그라운드.
다양한 정책(자유 캔버스 ↔ 정책 제약)을 토글하며 카드 배치 패턴을 검증.

## 실행

```bash
cd ~/dashboard-grid-playground
pnpm install          # 첫 1회
pnpm dev              # http://localhost:5180
pnpm build            # 정적 빌드 (dist/)
pnpm typecheck        # tsc --noEmit
```

> NODE_OPTIONS 환경 변수가 깨진 경우: `env NODE_OPTIONS= pnpm dev`

## 6개 프리셋

| 프리셋 | 엔진 | 핵심 |
|---|---|---|
| **flex** (기본) | `sections` | Dashboard > Section > Card 네스티드. Edit(자유 RGL) ↔ Builder(정책 제약) 듀얼 트랙. dnd-kit 기반 drag |
| **shopify** | `stack` | flex-wrap stack (격자 X). desktop/mobile 2단계 breakpoint. Edit에서 카드별 폭 slot picker |
| **grafana** | `rgl` | 24-col. 셀 가이드 항상. Kiosk preview |
| **metabase** | `rgl` | 다단 breakpoint로 cols 자동 축소 (24→18→12→1) |
| **jira** | `rgl` | width 잠금 + 슬롯 picker (1/2/3). 카드 hover에 slot picker |
| **retool** | `rgl` | Stack 카드(셀 안 nested flex). Edit/Preview 게이팅 |

## 6개 카드 타입

- `kpi` — 단일 메트릭
- `chart` — 시계열 차트
- `table` — 데이터 테이블
- `text` — 텍스트 블록
- `stack` — Flex 컨테이너 (Retool에서만 추가 가능)
- `title` — 제목+설명 헤더 (bg 없는 별도 패턴, hover toolbar)

## 폴더 구조

```
src/
  presets/        프리셋 정의 (cardSizes, responsive, builder 정책 등)
  engines/
    rgl.tsx       RGL 기반 엔진 (5개 프리셋 공유)
    flex.tsx     flex 전용 엔진 (sections 모델 + dnd-kit drag)
    shopify.tsx   stack 엔진 (flex-wrap)
  components/
    ObjectPanel.tsx       flex 전용 좌측 패널
    ControlPanel.tsx      flex 외 프리셋 좌측 패널
    ViewportToolbar.tsx   캔버스 폭 시뮬레이터
    CardActionMenu.tsx    카드 헤더 ⋯ 메뉴
    BuilderColResizer.tsx 카드 사이 폭 조정 핸들
    GridGuides.tsx        그리드 가이드 오버레이
  cards/
    KPICard, ChartCard, TableCard, TextCard, StackCard, TitleCard
    CardFrame.tsx         공용 카드 chrome
    render.tsx           renderCardContent dispatcher
  state.ts        데이터 모델 + 정책 helpers
  types.ts        CardInstance, SectionInstance, Preset 등
  App.tsx         최상위 + 모든 핸들러
  styles.css      라이트 테마 토큰 + 컴포넌트 스타일
```

## 디자인 토큰

라이트 테마. flex.team Figma에서 추출한 토큰 매핑 (`--bg #f6f6f6`, `--bg-card #fff`, `--accent #2161dc`, `--pos #09bb1b`, `--neg #f24b17` 등). 카드 라운드 10px, 헤더 40px.

## 주요 기술

- React 18 + Vite + TypeScript
- react-grid-layout 1.5 (RGL/flex/shopify에서 활용 또는 부분 활용)
- @dnd-kit/core 6.3 (flex Builder의 카드 drag)

## 분석 자료

설계 디스커버리: `~/design-wiki/raw/dashboard-grid-system-analysis.md`
참조 Figma: `figma.com/.../Discover-대시보드` (flex 카드 anatomy: node 39:118143)
