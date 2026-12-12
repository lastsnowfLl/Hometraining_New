# [티켓 T1-G v1.1] Gemini · GIF 화풍 파일럿 + 모바일 UI 1단계

발행: Claude (PM·테크 리드) · 2026-12-12 · v1.1 (GIF 화풍과 UI 디자인 기준 확정)
첨부는 두 번에 나눠 보낸다.
- A(파일럿) 시작할 때: 이 티켓, `HT2_SPEC_v1.md`(공통 규격서), `ArielYu_Fit_...16종_GIF기준.md`(분석 자료), 참고 이미지 3장(`ref_ex_01_floor_press.png`, `ref_ex_11_hip_thrust.png`, `ref_ex_16_stationary_bike.png`)
- B(코드) 시작할 때: `DESIGN.md`(디자인 가이드), `tokens.css`(디자인 토큰), `mock-all.jpg`(화면 시안: 홈·실행·휴식)
우선순위: **이 티켓 > 규격서 > 분석 자료**. 분석 자료 5장의 "Gemini용 지시서"는 이 티켓으로 대체되었다.

---

## 너의 역할

너는 개인 홈트레이닝 PWA의 **시각 에셋 및 UI/UX 프론트엔드 담당**이다. 이번 1단계에서 할 일은 두 가지다.

- **A. GIF 화풍 파일럿**: 3개 종목의 키프레임을 만들어 화풍을 확정한다. 나머지 13종은 사용자가 화풍을 승인한 뒤 2단계에서 만든다.
- **B. UI 코드**: 홈 → 실행 → 완료 → 기록 화면과 컴포넌트 전체 코드를 작성한다.

사용자는 코딩 입문자이고, 휴대폰으로 운동하면서 한 손으로 앱을 조작한다. 땀 묻은 손, 바닥에 세워 둔 폰을 1~2m 떨어져 보는 상황을 기준으로 설계한다.

---

## A. GIF 화풍 파일럿 (3종)

### 대상

| ID | 종목 | 구도 | 키프레임 |
| --- | --- | --- | --- |
| ex_01_floor_press | 플로어 체스트 프레스 | 측면 45° 사선 상단 | start · active · peak (3장) |
| ex_11_banded_plate_hip_thrust | 힙업밴드 원판 힙 쓰러스트 | 완전 측면 | start · active · peak (3장) |
| ex_16_stationary_bike | 실내자전거 | 완전 측면 | 크랭크 12시 · 3시 · 6시 · 9시 (4장) |

각 종목의 동작 흐름·관절 각도·신체 제약 대응은 분석 자료 3~4장의 해당 항목을 그대로 따른다.

### 키프레임 정의

- `start`: 시작 자세 (분석 자료의 "시작")
- `active`: 동작 중간 지점 (가동 범위의 약 50%)
- `peak`: 최대 가동 범위 지점
- 반복 루프는 Claude가 `start → active → peak → active → start` 순서로 조립한다. 그래서 **세 장은 같은 장면에서 움직이는 신체 부위만 달라야 한다.**
- ex_16만 페달이 원을 그리므로 크랭크 위치 4장(`start`=12시, `active`=3시, `peak`=6시, `return`=9시)을 만든다.

### 화풍 규격 (16종 공통으로 이어서 쓸 기준)

기존 앱에서 쓰던 해부학 렌더 화풍을 그대로 잇는다. 첨부한 참고 이미지 3장이 기준이다.

1. 1:1 정사각, 1024×1024 PNG.
2. 배경은 **단색 #F2F3F5** 하나(투명 배경 금지, 바닥선·그림자·소품 없음). 앱의 라이트박스 색과 같아서 경계가 보이지 않는다.
3. 인물: 참고 이미지와 같은 남성, 회색조 사실적 해부학 렌더, 검정 반바지, 흰 운동화, 상의 없음.
4. 주동근은 진한 주황-적색, 보조근은 연한 주황으로 표시(참고 이미지와 같은 방식).
5. 장비는 실제 보유 장비 모양으로: 덤벨(육각 덤벨 5/7/10kg), 바벨 원판, 평벤치, 힙업밴드(무릎 바로 위), 큐브바이크2.
   - 참고 이미지의 바이크는 대형 스핀바이크다. 사용자의 **엑사이더 큐브바이크2**(작은 실내자전거) 모양으로 바꾼다. 사용자가 실제 바이크 사진을 첨부하면 그 모양을 따른다.
   - 힙 쓰러스트 참고 이미지는 덤벨을 쓴다. 덤벨을 **원판(10kg)** 으로 바꾸고, 무릎 바로 위에 힙업밴드, 등 상부 뒤에 평벤치를 그린다.
6. 신체 제약이 그림에서 보여야 한다:
   - 발바닥 전체가 바닥·페달에 닿아 있다(발가락이 꺾이지 않는다). 바이크는 발바닥 중앙이 페달 위.
   - 원판은 손가락으로 쥐지 않고 손바닥으로 위에서 누른다.
   - 바이크 손잡이는 손바닥만 가볍게 얹는다.
7. 세 장 모두 카메라 위치·인물 크기·배경이 픽셀 단위로 최대한 같게. 가장 좋은 방법: 참고 이미지를 편집해 `start`를 먼저 완성한 뒤, 그 이미지를 다시 편집해 **"다른 부분은 그대로 두고 팔(또는 골반)의 위치만 바꿔 줘"** 방식으로 나머지를 만든다.
8. 각 종목의 `start`를 먼저 보여주고 사용자가 확인하면 나머지 장면을 만든다.

### 파일 이름

```text
assets/frames/ex_01_floor_press/start.png
assets/frames/ex_01_floor_press/active.png
assets/frames/ex_01_floor_press/peak.png
assets/frames/ex_11_banded_plate_hip_thrust/start.png   (active.png, peak.png 동일)
assets/frames/ex_16_stationary_bike/start.png            (active.png, peak.png, return.png)
```

애니메이션 GIF를 직접 만들 수 있으면 `{ID}.gif`도 함께 주되, 키프레임 PNG는 반드시 따로 준다(Claude가 16종을 같은 속도·크기·용량으로 다시 조립한다).

---

## B. UI 코드 (1단계)

### 디자인 기준 (반드시 따른다)

- 디자인은 **`DESIGN.md`(가이드) + `tokens.css`(토큰) + `mock-all.jpg`(시안)** 를 그대로 구현한다. 콘셉트는 "Plate Room": 철색 바탕, 분필색 글자, 색은 Day별 원판 색으로만, 운동 GIF는 밝은 라이트박스.
- `tokens.css`는 Claude가 관리하는 파일이라 **수정하지 않는다.** `index.html`에서 `css/tokens.css`를 먼저, `css/style.css`를 그다음에 불러온다.
- `style.css`에는 색·글꼴·크기·간격·모서리 값을 직접 쓰지 않고 `var(--…)` 토큰만 쓴다. 필요한 토큰이 없으면 임의로 만들지 말고 요약에 "필요한 토큰"으로 적는다.
- 세트 진행은 반드시 `DESIGN.md` 6-1의 **PlateBar**(바벨에 끼운 원판)로 표시한다. 원형 진행 링, 그라데이션, 그림자 장식, 화면 진입 애니메이션, 이모지는 쓰지 않는다.
- 숫자(횟수·무게·시간)는 `--font-num`, 한글은 `--font-ui`. 숫자 글꼴 파일은 `assets/fonts/`에 이미 있다(토큰이 불러옴).

### 작성할 파일 (이 파일만)

```text
index.html
css/style.css
js/app.js
js/ui/views.js
js/ui/components.js
js/core/_mock.js      ← 테스트용 임시 파일 (아래 설명)
```

`js/core/`의 실제 로직(data·timer·session·storage·stats)은 ChatGPT가 만든다. 너는 규격서 5장 "모듈 연결 규격"의 함수 이름 그대로 `import`해서 쓴다. 실제 파일이 아직 없으니, 같은 이름·같은 반환 형태로 가짜 값을 돌려주는 `js/core/_mock.js`를 만들어 화면을 확인하고, `app.js` 맨 위 한 줄만 바꾸면 실제 모듈로 전환되게 해 둔다.

```js
// 예시: 이 한 줄만 바꾸면 실제 모듈로 전환
import * as core from './core/_mock.js';   // → './core/index.js' (Claude가 통합 시 교체)
```

### 기술 조건

1. 순수 HTML + CSS + JavaScript(ES 모듈, `<script type="module">`). 프레임워크·빌드 도구·외부 CDN·외부 폰트 금지.
2. 모든 경로는 상대경로(앞에 `/` 없이). GitHub Pages 하위 주소에서 동작해야 한다.
3. 해시 라우팅: `#/home`, `#/run`, `#/done`, `#/history`.
4. `sw.js`, `manifest.webmanifest`는 만들지 않는다. `<head>`에 `<link rel="manifest" href="manifest.webmanifest">`만 넣는다. 서비스워커 등록 코드는 넣지 않는다.
5. `localStorage`에 직접 접근하지 않는다. 저장은 전부 `core`의 storage 함수로만.
6. 모바일 우선 360~430px. 터치 영역 최소 48px, 주 버튼 64px. 한국어 UI. 크기·색은 위 디자인 기준대로.
7. `index.html`의 `<head>`에 기존 앱과 같은 보안 설정 두 줄을 넣는다(외부 접속 차단, 검색엔진 노출 차단):
   `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; manifest-src 'self'; worker-src 'self'; media-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'">`
   `<meta name="robots" content="noindex, nofollow, noarchive">`
   그래서 인라인 `<script>`와 외부 CDN·폰트는 쓸 수 없다(스크립트는 모두 `.js` 파일로).
8. 코드에 한국어 주석을 짧게 단다.

### 화면

**1) 홈 `#/home`**
- 상단: 이번 주 달성(`weeklyProgress` → "이번 주 3 / 4회")과 월~일 7칸. 운동한 날은 그날 한 Day의 원판 색으로 채운다(시안 참고). 주간 목표 4/5회는 숫자를 눌러 바꾼다.
- 진행 중 운동이 있으면(`resumeSession()`이 값 반환) 맨 위에 "이어하기" 카드.
- Day 1~5 루틴 목록(카드 상자 없이 구분선): 원판 색 큰 Day 숫자, 이름, focus, 예상 시간(`estimateMinutes`), 마지막 수행일. 다음 차례 루틴은 한 단계 밝은 바탕 + 화면 하단 고정 버튼 "상체 B 시작"(그 Day 색).
- 카드 탭 → 종목 목록 미리보기(GIF 첫 장면 썸네일 + 이름 + 세트×횟수) → [시작].

**2) 실행 `#/run`**
- 상단: 루틴 이름, 진행바(`progress.done/total`), 경과 시간.
- 화면 위쪽 절반: **GIF 플레이어**. 아래: 종목명, `label`(강하게/가볍게), "세트 2/4", 목표("10~12회 · 7kg" 또는 "30초"), 좌우 동작이면 "좌우 각각".
- 단계별 큐 4줄(`phaseCues`): 시작 / 수축·이완 / 최대 범위 / 복귀. 접기·펼치기.
- 횟수형: 무게·횟수 ± 입력. 덤벨은 5→7→10 순환, 원판은 5→10→20 순환, 밴드·맨몸은 무게 칸 숨김. 값은 `step.weightKg`로 미리 채움.
- 하단 고정 큰 버튼: [세트 완료] → `completeSet()`.
- 시간형: [시작] → `startWork()` → 큰 카운트다운. `autoStart`면 자동 시작.
- 휴식 화면(시안 참고): 위에 PlateBar(방금 끝낸 원판까지 채움), 왼쪽 정렬 큰 카운트다운(`--n-timer`), 한 줄 안내, 다음 종목(라이트박스 썸네일 + 이름 + 목표), 하단 [+15초] `addRest(15)` [건너뛰기] `skipRest()`, 화면 맨 아래 남은 시간 막대(Day 색).
- `beep` 이벤트 → Web Audio API로 짧은 비프(파일 없이) + `navigator.vibrate(150)`(지원 시). `ht2.settings`의 소리·진동 설정을 따른다.
- [통증 있음] 버튼 → 아래에서 올라오는 시트: 현재 종목의 `painModifications` 목록, `alternativeId`가 있으면 [이 종목으로 바꾸기] → `swapExercise()`.
- 메뉴: 일시정지/재개, 이 종목 건너뛰기, 운동 종료(확인 후 완료 화면).
- 운동 중 Screen Wake Lock 요청. 미지원이면 무시, 화면 복귀(`visibilitychange`) 시 다시 요청.

**3) 완료 `#/done`**
- 총 시간, 완료 세트 수, 종목별 요약.
- 통증 체크 4줄: 손가락 / 오른쪽 무릎 / 발가락 / 어깨, 각 0 없음 · 1 약간 · 2 보통 · 3 심함 버튼.
- 메모 → [저장] → `finish({ pain, memo })` → 홈.

**4) 기록 `#/history`**
- 최신순 세션 목록(날짜, 루틴, 시간, 통증 합계). 탭하면 세트 상세.
- [백업 내보내기] → `exportBackup()` Blob을 `ht-backup-YYYYMMDD.json`으로 다운로드.
- [백업 가져오기] → 파일 선택 → `importBackup(file)` → "n개 추가, m개 건너뜀" 안내.
- 하단 탭바: 홈 / 기록.

### GIF 플레이어 컴포넌트 (`components.js`의 `GifPlayer`)

- 입력: `{ gifUrl, posterUrl, alt, loopDurationSec }`.
- 로딩 중: `posterUrl` 이미지 위에 스켈레톤(은은한 반짝임). 포스터도 없으면 회색 스켈레톤.
- 로드 완료 후 GIF 표시. 종목이 바뀌면 처음부터 재생되게 `src`를 새로 지정.
- 탭하면 재생/일시정지 토글. GIF는 멈출 수 없으므로 일시정지 = 포스터(첫 장면) 표시 + "▶" 표시.
- 둘 다 실패하면 종목 이름 첫 글자가 큰 원형 자리표시자.
- 파일럿 3종 외에는 아직 GIF가 없으니, 자리표시자 상태도 보기 좋게 만든다.

### 출력 형식

1. 먼저 A(파일럿) 이미지를 만들고, 그다음 B(코드)를 작성한다. 사용자가 이미지를 확인할 시간을 준다.
2. 코드는 파일마다 `### 파일: js/ui/views.js` 제목 + 전체 코드 블록. "기존과 동일", "...생략" 금지. 복사만 하면 동작해야 한다.
3. 작성 순서: index.html → css/style.css → js/core/_mock.js → js/ui/components.js → js/ui/views.js → js/app.js.
4. 답변이 길어 잘릴 것 같으면 파일 단위로 끊고 "다음: 파일명"이라고 쓴다. 사용자가 "계속"이라고 하면 이어서 쓴다.
5. 마지막에 Claude에게 넘길 요약: (a) 생성 파일 경로 목록, (b) 구현 요약, (c) 테스트 방법과 성공 시 화면 상태 5개, (d) 임의로 정한 가정, (e) 알려진 한계.

### 완료 기준

- 가짜 데이터로 Day 1을 시작 → 세트 완료 → 휴식 → 다음 종목 → 완료 → 저장 → 기록 화면에 표시된다.
- 휴식 3초 전부터 비프가 3번 울린다.
- 통증 시트에서 대체 종목으로 바꾸면 화면이 그 종목으로 바뀐다.
- 360px 폭에서 가로 스크롤이 생기지 않는다.
- 홈·실행·휴식 화면이 `mock-all.jpg` 시안과 같은 배치로 보인다.
- `style.css`에 색 코드(#…)·px 글자 크기가 직접 적혀 있지 않다(토큰만 사용).
- 브라우저 콘솔 오류 0개.
