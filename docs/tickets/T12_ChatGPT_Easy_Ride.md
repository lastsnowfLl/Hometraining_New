# [티켓 T12-C] ChatGPT · 추가 루틴 "가벼운 유산소" 데이터 + 주간 횟수 제외

발행: Claude(PM) · 2026-12-12 · 브랜치 `rebuild/v2` · `main` 병합·배포 금지
기준: 규격서 v1.5(4-2 "추가 루틴", 5장 weeklyProgress). 첨부 `validate.mjs`, `routine.schema.json`은 v1.5로 바뀐 판.

## 배경

사용자가 체지방 감량을 위해 실내자전거를 **따로 20~30분** 더 타기로 했다. 쉬는 날이나 근력 운동 뒤에 대화할 수 있을 정도의 강도로 탄다. 주 4~5회 근력 목표와 Day 1~5 순서는 그대로 두고, **추가 루틴 하나**를 더한다.

## 1. data/routines.json — 루틴 하나 추가 (Day 1~5는 건드리지 않음)

배열 맨 끝에 아래를 그대로 넣는다. `kind`는 v1.5에 새로 생긴 선택 필드다(Day 1~5에는 넣지 않아도 된다).

```json
{
  "id": "extra_easy_ride",
  "day": 0,
  "kind": "extra",
  "name": "가벼운 유산소",
  "focus": "실내자전거",
  "targetMinutes": 30,
  "blocks": [
    { "type": "warmup", "format": "straight", "items": [
      { "exerciseId": "ex_25_supine_heel_slide", "sets": 1, "restSec": 0, "reps": [8, 8] },
      { "exerciseId": "ex_20_standing_hip_circle", "sets": 1, "restSec": 0, "reps": [8, 8] },
      { "exerciseId": "ex_16_stationary_bike", "sets": 1, "restSec": 0, "durationSec": 180, "label": "가볍게" }
    ]},
    { "type": "main", "format": "straight", "items": [
      { "exerciseId": "ex_16_stationary_bike", "sets": 1, "restSec": 0, "durationSec": 1320, "label": "대화 가능한 강도" }
    ]},
    { "type": "cooldown", "format": "straight", "items": [
      { "exerciseId": "ex_22_supine_hamstring_band_stretch", "sets": 1, "restSec": 0, "durationSec": 45 },
      { "exerciseId": "ex_21_supine_figure4_stretch", "sets": 1, "restSec": 0, "durationSec": 45 }
    ]}
  ]
}
```

- 자전거는 준비 3분 + 본 22분 = 25분. 예상 시간 약 31분(검사기 허용 25~35분). Claude가 이 내용으로 검사기를 돌려 통과를 확인했다.
- `updatedAt`만 오늘 날짜로.

## 2. js/core/stats.js — weeklyProgress

- `routineId`가 `extra_`로 시작하는 기록은 `done`·`rate`·`days`에서 **뺀다**.
- 결과에 `extraDays: [{ date, routineId }]`를 더한다(같은 주, 시간순). 화면이 주간 달력에 작은 표시를 할 때 쓴다.
- 다른 반환값과 동작은 그대로.

## 3. js/core/data.js (필요할 때만)

현재 loadData는 이 루틴을 문제없이 읽는다(Claude가 확인: flattenRoutine 6스텝, estimateMinutes 31.4). `kind`·`day` 값을 검사하는 코드를 넣는다면 `kind`는 `main|extra`, `day`는 main 1~5 / extra 0만 허용.

## 4. 테스트 (docs/handoff/T1-C/test.mjs에 추가)

- extra 기록 1개 + Day 1 기록 1개 → `done` 1, `days` 1개, `extraDays` 1개.
- `extra_easy_ride` 펼치기·예상 시간 25~35분.
- 기존 11번 테스트(`routines.forEach` 시간 38~45분, 첫 스텝 ex_25)는 **kind가 extra가 아닌 루틴만** 시간 범위를 검사하게 고친다.

## 납품

`T12_ChatGPT_Easy_Ride.zip` 하나: `data/routines.json`, `js/core/stats.js`, (바꿨다면) `js/core/data.js`, `docs/handoff/T1-C/test.mjs`. 첨부 validate.mjs 통과, 테스트 FINAL PASS 결과를 보고에 적는다.
