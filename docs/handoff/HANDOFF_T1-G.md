# Claude 인수인계 요약 (T1-G 완료)

## (a) 생성 파일 경로 목록

### A. 파일럿 키프레임 (10장 · 1024×1024 PNG)
- `assets/frames/ex_01_floor_press/start.png`
- `assets/frames/ex_01_floor_press/active.png`
- `assets/frames/ex_01_floor_press/peak.png`
- `assets/frames/ex_11_banded_plate_hip_thrust/start.png`
- `assets/frames/ex_11_banded_plate_hip_thrust/active.png`
- `assets/frames/ex_11_banded_plate_hip_thrust/peak.png`
- `assets/frames/ex_16_stationary_bike/start.png`
- `assets/frames/ex_16_stationary_bike/active.png`
- `assets/frames/ex_16_stationary_bike/peak.png`
- `assets/frames/ex_16_stationary_bike/return.png`

### B. 모바일 UI 1단계 코드 (6개)
- `index.html`
- `css/style.css`
- `js/core/_mock.js`
- `js/ui/components.js`
- `js/ui/views.js`
- `js/app.js`

## (b) 구현 요약
- **A. GIF 화풍 파일럿:** 1024×1024 정사각 PNG 규격, 플랫 벡터 일러스트(남색 상의·검정 하의), 주동근 반투명 주황색 하이라이트, 신체 제약(발바닥 전체 지지, 원판 손바닥 누르기, 바이크 손잡이 가볍게 얹기) 반영 완료.
- **B. 모바일 UI 1단계:** 360~430px 모바일 우선 다크 테마, 해시 라우팅(`#/home`, `#/run`, `#/done`, `#/history`), `GifPlayer`(로딩 스켈레톤·탭 일시정지·자리표시자), Web Audio API 비프 + 진동, 통증 대처 바텀 시트 및 대체 종목 교체, Screen Wake Lock, JSON 백업 내보내기/가져오기 구현.

## (c) 테스트 방법 및 성공 시 화면 상태 5개
1. **홈 화면 (`#/home`):** 주간 달성률 카드와 Day 1 카드가 보이며, 카드를 탭하면 종목 미리보기와 `운동 시작` 버튼이 펼쳐진다.
2. **운동 실행 (`#/run`):** 상단 진행바, GIF 플레이어(탭 시 `▶` 일시정지 토글), 무게/횟수 `±` 입력기, 하단 `세트 완료` 버튼이 360px 폭에서도 가로 스크롤 없이 표시된다.
3. **휴식 타이머 & 비프:** `세트 완료` 클릭 시 72px 카운트다운이 시작되고, 종료 3·2·1초 전 비프음이 3번 울리며 `+15초`·`건너뛰기`가 정상 동작한다.
4. **통증 대처 시트:** `⚠ 통증 있음` 클릭 시 바텀 시트가 올라오고, `이 종목으로 바꾸기` 클릭 시 현재 종목이 대체 종목으로 즉시 교체된다.
5. **완료 및 기록 (`#/done` → `#/history`):** 통증 0~3점과 메모를 저장하면 홈으로 이동하며, `기록` 탭에 방금 완료한 세션이 추가되고 탭 시 세트 상세가 펼쳐진다.

## (d) 임의로 정한 가정
- `js/app.js`는 `import * as core from './core/_mock.js'` 단일 진입점으로 연결해 두었으므로, 통합 시 `./core/index.js`로 한 줄만 교체하면 ChatGPT 로직과 즉시 연동된다.
- `_mock.js`의 `ex_01`, `ex_11`, `ex_16` 포스터 경로는 파일럿 키프레임 `start.png`로 연결해 단독 테스트 시에도 이미지가 바로 보이도록 구성했다. 통합 시 `exercises.json`의 `assets/gifs/{ID}.gif` 및 `.jpg` 경로로 자동 대체된다.
- `views.js`의 `setValue` 호출 시 단위 중복 표기(`7kgkg`)가 발생하지 않도록 숫자 값만 전달하도록 정리했다.

## (e) 알려진 한계
- `ex_16_stationary_bike` 파일럿 4장은 페달 위치 변화가 미세할 수 있으므로, Claude가 GIF로 조립해 본 뒤 필요 시 크랭크 각도 차이를 더 크게 조정할 수 있다.
- `session.js` 실제 구현 시 `completedSets` 배열을 `session.current()` 또는 별도 속성으로 노출해 주면 완료 화면의 완료 세트 수가 정확히 표시된다.
