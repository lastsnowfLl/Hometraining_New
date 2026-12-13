# [티켓 T21-C] ChatGPT · UI v3용 core 함수와 테스트 (작업보드 홈트-14)

발행: Claude · 2026-12-13 · 브랜치 `feat/ui-v3` · **main 병합·배포 금지**
먼저 읽기: `docs/tickets/T21_UI_v3_검수와방향.md`(공통 방향), `docs/ARCHITECTURE.md` 5장(모듈 규격).
선행: 홈트-12(Claude 오류 수정)가 `feat/ui-v3`에 들어간 뒤 시작. 작업보드 E열 링크의 커밋을 기준으로 한다.

## 수정 파일 (이 밖은 고치지 말 것)
- `js/core/session.js`, `js/core/stats.js`, `js/core/index.js`(내보내기 줄만)
- `docs/handoff/T1-C/test.mjs`
- `index.html`, `js/ui/*`, `css/*`, `sw.js`는 절대 건드리지 않는다.

## 할 일 — 모두 **순수 함수 + 테스트**, 저장 형식(`ht2.*`)은 바꾸지 않음

### 1) `restInfo(step, next)` — session.js에서 export, `current()` 결과에도 `restInfo` 필드로 추가
휴식 종류를 시간 길이가 아니라 순서로 정한다. `step`, `next`는 `flattenRoutine`이 만든 단계(필드: blockIndex, blockFormat, setIndex(=바퀴), setTotal, exerciseId).
```
반환: { kind, round, totalRounds }
kind: "switch"  같은 블록·같은 바퀴의 다음 동작(슈퍼세트/서킷 안에서 짝 동작으로)
      "round"   같은 블록에서 다음 바퀴로(슈퍼세트·서킷) 또는 straight 블록의 같은 종목 다음 세트
      "block"   다음 단계가 다른 블록이거나, straight 블록에서 다른 종목으로
      "end"     next가 null
round = next의 바퀴(setIndex), totalRounds = next의 setTotal
```
`current()`가 rest 상태일 때만 의미 있음(다른 상태에서는 `restInfo: null`).

### 2) `nextPreview(next, exercisesById)` — session.js export, `current()`에 `nextPreview` 필드
```
반환: null | { exerciseId, name, shortName, gifUrl, posterUrl,
              mode, reps:[min,max]|null, durationSec|null, perSide,
              weightKg|null, weightLabel: "한 손"|"무게"|null }
weightLabel: 장비에 dumbbell 있고 weightKg 있으면 "한 손", barbell-plate·weight-ball이면 "무게", 그 밖(밴드·맨몸)은 null(무게 표시 안 함)
```

### 3) `doneSummary(sets, steps)` — stats.js export
완료 화면의 준비·본 운동·마무리 수를 **실제 끝낸 세트**로 센다(건너뛴 단계는 세지 않음).
```
입력: sets = session.completedSets(), steps = 세션 단계 배열
반환: { warmup, main, cooldown, exercises: [{ exerciseId, sets }] }
main = blockType "main" + "finisher". 대체된 종목(swappedFrom)은 바뀐 종목으로 센다.
```
세션 단계 배열을 화면이 얻을 수 있게 세션 객체에 읽기 전용 `steps()`(사본 반환)를 추가한다.

### 4) `sameWeightSeries(records, exerciseId)` — stats.js export
덤벨이 5·7·10kg뿐이라 최고 무게가 그대로인 기간의 변화를 보여 주기 위함.
```
반환: { weights: [kg...](그 무게로 한 날이 많은 순), defaultWeight: 가장 최근에 쓴 무게|null,
        byWeight: { "7": [{ date:"YYYY-MM-DD", maxReps }...오래된 날 먼저] } }
weightKg 없는 세트·reps 없는 세트는 제외. 날짜는 한국 시간(기존 dateKey) 기준.
```

### 5) `weekStrip(records, now)` — stats.js export (홈 주간 줄)
```
반환: 월~일 7칸 [{ date:"YYYY-MM-DD", dayOfMonth, isToday, routineIds:[...] }]
routineIds = 그날(한국 시간, endedAt 기준) 끝낸 기록의 루틴 ID들(끝난 순서)
```

### 6) `isPaused()` — 세션 객체에 읽기 전용으로 (홈트-12에서 Claude가 이미 넣었으면 그대로 두고 테스트만 추가)

## 테스트 (test.mjs에 그룹 추가, 기존 33그룹은 그대로 통과)
- restInfo: 1일차 첫 슈퍼세트 1바퀴 첫 동작→"switch", 둘째 동작→"round"(round 2), 마지막 바퀴 둘째→"block", 마지막 단계→"end". straight 블록 같은 종목→"round", 다른 종목→"block".
- nextPreview: 덤벨 종목 "한 손", 원판/요가볼 "무게", 밴드·맨몸 null.
- doneSummary: 준비 2세트만 하고 나머지 건너뛴 경우 warmup=2, main=0. 대체 종목 반영.
- sameWeightSeries: 7kg 두 날(10·12회), 5kg 한 날 → weights[0]=7, byWeight["7"] 오래된 날 먼저.
- weekStrip: 한국 시간 월요일 06:00 끝낸 기록이 월요일 칸에(UTC로 전날이 되지 않음).
- 실행: `node tools/validate.mjs` → "통과", `node docs/handoff/T1-C/test.mjs "$PWD"` → `FINAL PASS GROUPS 34` 이상.

## 납품
- `홈트-14_GPT_coreAPI.zip`: 고친 파일 전체(저장소 경로 그대로) + `test_결과.txt`(위 두 명령 출력) + `ARCHITECTURE_5장_추가안.md`(새 함수 계약 한 줄씩, Claude가 규격서에 옮김).
- 저장: 구글 드라이브 AI팀 › 02_결과물 › 홈트 (한 번만). 작업보드 홈트-14 D열 '완료(검수 대기)', F열 결과 링크.
