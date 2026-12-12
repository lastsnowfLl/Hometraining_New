# [티켓 T12-C] ChatGPT · 주 7일 순환(v2.0) — 새 종목 8개, 루틴 7개, 주간 진행 로직

발행: Claude(PM) · 2026-12-12 · 브랜치 `rebuild/v2` · `main` 병합·배포 금지
기준: 규격서 **v2.0** (3장 39종, 4-2 루틴 `kind`·순환, 4-4 규칙 11, 4-5 settings, 5장 weeklyProgress, 6장 7일 배치).
첨부: `validate.mjs`, `exercise.schema.json`, `routine.schema.json`(모두 v2.0), `routines_v2_draft.json`(Claude 초안).

> 이전에 받은 v1.5 "가벼운 유산소"(T12 첫 판)는 **폐기**한다. 작업하지 않는다.

## 배경 (사용자 결정)

- 근력 5일(상체 3 · 하체 2 번갈아), 유산소 1일(인터벌 + 가볍게 + 코어 10분), 스트레칭 1일(30~40분).
- 요일 고정이 아니라 **순서대로 순환**: 상체 A → 하체 A → 유산소와 코어 → 상체 B → 하체 B → 상체 C → 스트레칭과 회복.
- 근력·유산소 날 55~65분, 스트레칭 날 30~40분. 근력 날 끝 바이크 피니셔 없음.
- 우선 부위: 가슴·어깨, 등, 팔(이두·삼두), 둔근·복근. 덤벨 무게는 대부분 충분하다고 함.
- 몸 제약은 그대로(어깨 대부분 호전·손가락·오른무릎·발가락). 사용자가 "조금 나아짐"이라 했지만 부위를 말하지 않았으므로 **기준을 낮추지 않는다**.

## 1. data/exercises.json — 새 종목 8개 추가 (기존 31종은 그대로)

모든 필드는 기존 종목과 같은 형식. `source.url`은 확인 못 하면 `null`. `media`는 `assets/gifs/{id}.gif/.jpg`, `loopDurationSec` = tempo 합.

| id | name | 핵심 값 |
| --- | --- | --- |
| ex_32_incline_db_press | 인클라인 덤벨 프레스 | strength · push-horizontal · 가슴 / 어깨·삼두 · incline-bench, dumbbell · reps [8,12] · dumbbell-pair 7 · finger low · knee none · shoulder caution(벤치 30°, 팔꿈치 45°, 잠그지 않음) · 어깨 대체 ex_01 · 카메라 측면 45° |
| ex_33_chest_supported_db_row | 인클라인 벤치 엎드려 덤벨 로우 | strength · pull-horizontal · 등 / 후면 어깨·이두 · incline-bench, dumbbell · reps [10,12] · dumbbell-pair 7 · finger low(손가락 통증 시 ex_04 밴드 로우) · knee none · 발바닥 전체 지지 · shoulder none · 카메라 측면 |
| ex_34_lying_db_triceps_extension | 누워서 덤벨 트라이셉스 익스텐션 | strength · push-vertical · 삼두 / 없음 · flat-bench(또는 mat), dumbbell · reps [10,12] · dumbbell-pair 5 · 중립 그립 · finger low(대체 ex_02) · shoulder caution(팔꿈치 천장 고정, 머리 뒤로 넘기지 않음, 대체 ex_02) · 카메라 측면 |
| ex_35_seated_db_hammer_curl | 앉아서 덤벨 해머 컬 | strength · curl · 이두 / 없음 · flat-bench, dumbbell · reps [10,12] · dumbbell-pair 7 · finger low(가볍게 쥠, 대체 ex_29) · shoulder none · 카메라 정면 45° |
| ex_36_db_romanian_deadlift | 덤벨 루마니안 데드리프트 | strength · hinge · 햄스트링·둔근 / 등·코어 · dumbbell · reps [10,12] · dumbbell-pair 10 · finger **medium**(대체 ex_26) · knee **shallow**(15~20°, rightKnee 대체 ex_12) · 허리 중립, 정강이 중간까지만 · 카메라 측면 |
| ex_37_side_plank | 사이드 플랭크 | strength · core · 코어 / 둔근 · mat · **time**, perSide, defaults durationSec 30 · bodyweight · 팔꿈치와 발 옆면 지지(무릎·발끝 아님) · shoulder caution(대체 ex_30) · knee none · 카메라 정면 |
| ex_38_supine_spinal_twist | 누워서 척추 비틀기 | **cooldown** · stretch · 등·코어 · mat · time, perSide, 45 · knee moderate(무릎 90° 이하, rightKnee: 다리 펴고 한쪽만 넘김, 대체 ex_21) · 키프레임 start·peak 2장 |
| ex_39_massage_ball_glute | 누워서 마사지볼 둔근 풀기 | **cooldown** · release · 둔근 · massage-ball, mat · time, perSide, 60 · knee moderate(누워서 무릎 세움, 대체 ex_21) · finger none(손으로 짚지 않음) · 키프레임 start·peak 2장 |

- ex_34의 pattern은 허용 값에 삼두 전용 값이 없어 `push-vertical`로 둔다. ex_34·ex_35의 `muscles.secondary`는 빈 배열 `[]`.
- 근력 6종(ex_32~ex_37)은 `progression`(120자 이내)을 넣는다. 예: 덤벨 5→7→10kg, 사이드 플랭크 30→45초.
- 템포: 근력 0.5/1/0.5/2(ex_36은 0.5/1.5/0.5/2), 시간형은 기존 스트레칭과 같은 방식.

## 2. data/routines.json — 7개로 교체

- 첨부 `routines_v2_draft.json`을 기준으로 쓴다(규격서 6장 표와 같음). Claude가 위 8종을 기존 종목 값으로 임시 채워 검사기를 돌려 **통과**했다(61.1/60.1/61.5/61.6/58.3/58.5/35.1분).
- 새 종목의 실제 템포·좌우 값으로 다시 계산했을 때 범위(근력·유산소 55~65, 스트레칭 30~40)를 벗어나면 **본 운동 마지막 블록 라운드**만 조정하고 보고한다.
- 각 루틴에 `kind` 필수(strength / cardio / recovery), `targetMinutes` 60 또는 35, `day` 1~7.

## 3. js/core

- `data.js`: 종목 ID 목록 39개, 루틴 ID 7개, `kind`·`day`(1~7) 검사.
- `stats.js` `weeklyProgress`: 새 형태 `weeklyProgress(records, now)` → `{ done, target: 7, rate: done/7, days }`. **호환:** 두 번째 인자가 숫자(옛 화면 코드의 weeklyTarget)면 무시하고 세 번째 인자를 now로 쓴다.
- `storage.js`: settings에서 `weeklyTarget` 검사·저장을 없앤다. 옛 값이 남아 있어도 오류 없이 무시.
- 그 밖의 함수(flattenRoutine, estimateMinutes, session…)는 그대로. 22분짜리 시간형 스텝이 정상 진행되는지 테스트만 추가.

## 4. 테스트 (docs/handoff/T1-C/test.mjs)

- 루틴 7개, 종목 39개 로드.
- 시간 범위: strength·cardio 55~65, recovery 30~40(기존 38~45 조건 교체).
- weeklyProgress: 기록 3개 → done 3, target 7, rate 3/7. 옛 호출 `(records, 4)`도 같은 결과.
- 22분(1320초) 시간형 스텝이 타이머로 끝까지 진행.

## 납품

`T12_ChatGPT_Weekly7.zip`: `data/exercises.json`, `data/routines.json`, `js/core/data.js`, `js/core/stats.js`, `js/core/storage.js`, `docs/handoff/T1-C/test.mjs`. 첨부 validate.mjs 통과 결과와 7개 루틴 예상 시간, 테스트 FINAL PASS를 보고에 적는다.
