# [티켓 T1-C v1.1] ChatGPT · 운동 데이터 JSON + 핵심 로직 1단계

발행: Claude (PM·테크 리드) · 2026-12-12
첨부: ① `HT2_SPEC_v1.md` (공통 규격서) ② `ArielYu_Fit_...16종_GIF기준.md` (운동 분석 자료)
우선순위: **이 티켓 > 규격서 > 분석 자료**. 분석 자료 5장의 "ChatGPT용 지시서"는 이 티켓으로 대체되었다.

---

## 너의 역할

너는 개인 홈트레이닝 PWA의 **운동 데이터 설계 및 핵심 로직 담당**이다. 이번 1단계에서 할 일은 두 가지다.

- **A. 데이터**: `data/exercises.json`(16종), `data/routines.json`(Day 1~5)
- **B. 로직**: `js/core/` 아래 5개 모듈 — 타이머, 운동 진행, 세트 기록 저장, 주간 달성률

화면(HTML·CSS·`js/ui/`)은 Gemini가 만든다. 너의 모듈은 화면을 전혀 건드리지 않고, 규격서 5장 "모듈 연결 규격"의 함수만 내보낸다.

### 사용자 조건 (어기면 전체 반려)

- 목표: 체지방 감량 + 근비대, 주 4~5회, 회당 40분.
- 손가락 통증: 매달리기·강한 악력 금지. 밴드는 손목에 감기, 원판은 손바닥으로 누르기.
- 오른쪽 무릎 통증: 깊은 굽힘·런지·점프·충격 금지, 무릎을 바닥에 직접 대는 자세 금지.
- 발가락 통증: 발가락 꺾임·발끝 지지 금지. 발바닥 전체 지지.
- 어깨: 대부분 호전. 머리 위·끝 범위 동작은 주의 표시.

---

## A. 데이터 (규격서 3·4·6장)

### data/exercises.json

1. 규격서 3장 매핑표의 16개 ID를 그대로 쓴다. 추가·누락·이름 변경 금지.
2. 각 종목의 `tempo`, `phaseCues`, `rom`, `media.camera`, `muscles`, `source`는 분석 자료 3~4장의 해당 항목에서 가져온다.
   - `tempo`: 분석 자료의 "GIF 연속 동작 흐름" 시간 표기(예: 3초 이완, 1초 정지)를 반영. 표기가 없으면 activeSec 1~2, peakHoldSec 0.5~1, returnSec 2~3.
   - `phaseCues`: 분석 자료의 시작 / 수축·이완 / 최대 가동범위 / 복귀를 각 60자 이내 한 문장으로.
3. `safety`와 `painModifications`는 위 사용자 조건과 분석 자료의 "신체 제약 대응"을 근거로 쓴다. 특히:
   - ex_10 인클라인 푸시업: 발가락이 꺾이지 않도록 손 위치를 충분히 높게(인클라인 벤치 최대 각도, 또는 벽). `toe` 대처법 필수. 무릎 대는 변형은 넣지 않는다.
   - ex_13: `rightKnee` 대처법 + `alternativeId: "ex_12_banded_glute_bridge"`.
   - ex_16: 안장 높이(페달 최하단 무릎 25~30° 굽힘), 발바닥 중앙, 손잡이 가볍게 → `rightKnee`·`toe`·`finger` 대처법.
   - 덤벨 종목: 손가락 대처법에 "더 가벼운 덤벨" 또는 "세라밴드 손목 감기" 대체를 적는다.
4. `load.suggestedKg` 시작값 가이드: 어깨 종목(ex_05, ex_07, ex_08)·ex_09는 5kg, 가슴 프레스(ex_01, ex_02)는 7kg, ex_03 원판 5kg, ex_11 원판 10kg. 밴드·맨몸은 null.
5. `media.gifUrl`·`posterUrl`은 `assets/gifs/{id}.gif`·`.jpg`. 파일이 아직 없어도 경로는 채운다.

### data/routines.json

1. 규격서 6장 표대로 루틴 5개를 만든다. ID와 `name`: `day1_upper_a` 상체 A, `day2_lower_glutes` 하체와 둔근, `day3_cardio_core` 유산소와 코어, `day4_upper_b` 상체 B, `day5_full_circuit` 전신 서킷. `name`에 "Day 1 ·"를 붙이지 않고, `focus`는 14자 이내.
2. 슈퍼세트·서킷 안 종목 사이 `restSec`는 15, 바퀴 끝 휴식은 표의 값.
3. 규격서 4-4의 계산법으로 루틴마다 예상 시간을 계산해 **38~42분**에 맞춘다. 초과하면 피니셔 라운드부터, 부족하면 마지막 슈퍼세트 라운드부터 조정한다.
4. 바이크 인터벌은 ex_16 항목 두 개(`label` "강하게"/"가볍게", `restSec` 0)를 슈퍼세트로 묶는다.

---

## B. 로직 (규격서 5장 "모듈 연결 규격")

### 작성할 파일 (이 파일만)

```text
js/core/data.js
js/core/timer.js
js/core/session.js
js/core/storage.js
js/core/stats.js
js/core/index.js     ← 위 5개의 export를 한곳에서 다시 내보내는 파일
```

### 공통 조건

1. 순수 JavaScript ES 모듈. 외부 라이브러리 금지. **DOM(document, window의 화면 요소)에 접근하지 않는다.** (`localStorage`, `fetch`, `Date`, `setInterval`은 사용 가능)
2. 함수 이름·인자·반환 형태는 규격서 5장과 정확히 같게. 바꿔야 할 이유가 있으면 코드 작성 전에 적고, 규격 이름은 유지한다.
3. 데이터 경로는 `fetch('data/exercises.json')`, `fetch('data/routines.json')`(상대경로).
4. 한국어 주석을 짧게 단다.

### 모듈별 요구사항

**data.js**
- `loadData()`: 두 JSON을 읽고 규격서 4-4의 1·3·6·10번 규칙을 간단히 검사. 어긋나면 어느 종목·필드인지 적은 오류를 던진다.
- `flattenRoutine()`: 루틴을 순서대로 실행할 `Step[]`로 펼친다.
  - straight: 종목 순서대로 `sets`만큼, 각 세트 뒤 `restAfterSec = restSec`.
  - superset: `rounds` 바퀴, 바퀴 안에서 항목 순서대로 1세트씩. 바퀴의 마지막 항목은 `restAfterSec = restAfterRoundSec`. `setIndex` = 현재 바퀴, `setTotal` = rounds.
  - 전체 마지막 스텝의 `restAfterSec` = 0.
  - `autoStart` = 이전 스텝의 `restAfterSec`가 0이고 같은 블록이며 이 스텝이 시간형.
  - `weightKg` = 항목 `weightKg` → `lastSetOf(exerciseId)?.weightKg` → `load.suggestedKg`.
- `estimateMinutes()`: 규격서 4-4 계산법 그대로. 소수 첫째 자리까지.

**timer.js**
- `setInterval` 누적 카운트 금지. 시작 시 `endsAt = Date.now() + ms`를 저장하고, 250ms마다 `endsAt - Date.now()`로 남은 시간을 다시 계산한다(화면 잠금·앱 전환 후에도 정확).
- `pause()`는 남은 ms를 보관, `resume()`은 그 값으로 새 `endsAt`을 만든다. `add(sec)`는 `endsAt`을 늘린다.

**session.js**
- 스텝 진행 상태 머신: `ready → work(시간형만) → rest → 다음 스텝 ready …→ done`.
- 횟수형은 `completeSet()`이 기록을 남기고 바로 `rest`로. 시간형은 `startWork()` → 0초에 자동 기록 → `rest`. `restAfterSec`가 0이면 `rest`를 건너뛴다.
- 상태가 바뀔 때마다 `ht2.active`에 저장(`phaseEndsAt` 포함). `resumeSession()`은 저장된 값으로 복구하며, 휴식 중 앱을 닫았다가 휴식 시간이 이미 지났으면 다음 스텝 `ready`로 복구한다.
- `beep` 이벤트: `rest`와 `work`에서 남은 시간이 3·2·1초가 되는 순간 각각 한 번. 같은 초에 두 번 내지 않는다.
- `swapExercise(alternativeId)`: 현재 스텝과 같은 블록의 남은 같은 종목 스텝을 대체 종목으로 바꾸고, 기록에는 `swappedFrom`에 원래 ID를 남긴다.
- `finish()`: 규격서 4-5 형식의 세션 기록을 `addRecord()`로 저장하고 `clearActive()`. 세션 ID는 `s-YYYYMMDD-HHmm`(한국 시간).

**storage.js**
- 키: `ht2.records`, `ht2.active`, `ht2.settings`. JSON 파싱 실패 시 빈 기본값으로 시작하고 원본은 `ht2.records.broken-{시각}`에 보관한다(데이터 유실 방지).
- `importBackup(file)`: `schemaVersion` 확인, 세션 `id` 기준으로 병합(이미 있는 id는 건너뜀).

**stats.js**
- `weeklyProgress()`: 이번 주(월요일 0시, Asia/Seoul 기준)에 끝낸 세션 수 / `weeklyTarget`. 같은 날 두 번 해도 2회로 센다. `days`는 `[{ date: "2026-12-07", routineId }]`.
- `lastSetOf()`: 해당 종목의 가장 최근 세트(무게·횟수). `swappedFrom`으로 대체된 기록도 대체 종목 기준으로 센다.

---

## 출력 형식

1. JSON 코드 블록 1: `data/exercises.json` 전체.
2. JSON 코드 블록 2: `data/routines.json` 전체.
3. JS 파일마다 `### 파일: js/core/session.js` 제목 + 전체 코드 블록. "생략" 금지.
4. 규칙: JSON 안에 주석·끝 쉼표 금지, 큰따옴표만, 텍스트는 한국어(`nameEn`, `source.title`만 영어).
5. 답변이 잘릴 것 같으면 파일 단위로 끊고 "다음: 파일명"이라고 쓴다. 사용자가 "계속"이라고 하면 이어서 쓴다.
6. 마지막에 Claude에게 넘길 요약:
   - (a) 생성 파일 경로 목록
   - (b) 루틴별 예상 시간 계산표 (루틴 ID, 블록별 초, 합계 분)
   - (c) 데이터 검수 결과: 규격서 4-4의 11개 규칙 각각 통과/조정 내용
   - (d) 분석 자료와 다르게 정한 부분과 이유
   - (e) 임의로 정한 가정, 알려진 한계

## 완료 기준

- 두 JSON이 문법 오류 없이 열리고, Claude의 검사기(규격서 4-4)를 통과한다.
- Day 1~5 예상 시간이 모두 38~42분이다.
- 휴식 중 새로고침 → `resumeSession()`이 같은 스텝·남은 시간으로 복구된다.
- 같은 종목을 다음에 할 때 지난 무게가 자동으로 채워진다.
