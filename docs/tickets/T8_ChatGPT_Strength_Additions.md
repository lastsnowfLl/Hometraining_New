# [티켓 T8-C v1.1] ChatGPT · 근력 보강 6종 추가 + 루틴 조정 + 진행 단계

발행: Claude (PM·테크 리드) · 2026-12-12 · v1.1: 사용자가 암 슬링(복근 스트랩)을 보유 → ex_31을 암 슬링 행잉 니 레이즈로 변경
첨부: ① 이 티켓 ② `HT2_SPEC_v1.4.md` ③ `validate.mjs`(v1.4) ④ 네가 T4-C로 납품한 `data/exercises.json`, `data/routines.json`, `handoff/test.mjs`, `js/core/data.js`

## 배경 (사용자 결정)

PM 검토 결과 주간 세트가 허벅지 앞 0, 햄스트링 6, 이두 0으로 부족하고, 위에서 당기는 등 운동이 없으며, 코어가 데드버그 하나로 반복된다. 사용자가 보강안 전부와 행잉 레그레이즈 추가를 결정했다. 사용자가 팔꿈치를 거는 **암 슬링(복근 스트랩)**을 갖고 있어 손가락에 체중이 실리지 않으므로, 무릎을 굽혀 올리는 **암 슬링 행잉 니 레이즈**로 넣는다. 장비 허용 값에 `ab-straps`가 추가됐다.

## 할 일 1. 종목 6개 추가 (25 → 31종)

| ID | 종목 | category · mode | pattern | 핵심 조건 |
| --- | --- | --- | --- | --- |
| ex_26_band_good_morning | 밴드 굿모닝 | strength · reps | hinge | 밴드를 발바닥 중앙으로 밟고 반대쪽 고리를 목 뒤가 아닌 어깨(승모근 위)에 건다. 손은 밴드 위에 얹기만. 무릎 15~20°, 허리 중립, 엉덩이를 뒤로 빼며 숙인다. 주동근 hamstrings, glutes |
| ex_27_band_terminal_knee_extension | 밴드 무릎 끝 펴기(TKE) | strength · reps, 좌우 | knee-extension | 밴드를 벤치 다리에 묶고 반대쪽을 무릎 바로 뒤에 건다. 무릎을 약 30° 굽혔다가 끝까지 펴며 허벅지 앞을 조인다. 발바닥 전체 지지, 체중 이동 작게. 주동근 quads. knee moderate가 아니라 shallow, rightKnee 대처법 필수 |
| ex_28_seated_band_lat_pulldown | 앉아서 밴드 랫 풀다운 | strength · reps | pull-vertical | 풀업바에 밴드를 걸고(고정점으로만, 매달리지 않음) 아래 평벤치에 앉는다. 밴드를 손목에 감고 팔꿈치를 옆구리로 끌어내린다. 주동근 back, 보조 biceps. shoulder caution |
| ex_29_band_curl | 밴드 컬 | strength · reps | curl | 밴드를 발바닥 중앙으로 밟고 손목에 감아 팔꿈치를 굽힌다. 손가락으로 쥐지 않는다. 주동근 biceps |
| ex_30_band_pallof_press | 밴드 팔로프 프레스 | strength · reps, 좌우 | anti-rotation | 밴드를 가슴 높이(풀업바 기둥 등)에 고정하고 옆으로 서서, 손목에 감은 밴드를 가슴 앞에서 앞으로 밀어 2초 버틴다. 몸이 돌아가지 않게. 주동근 core |
| ex_31_strap_hanging_knee_raise | 암 슬링 행잉 니 레이즈 | strength · reps | core | 풀업바의 암 슬링에 팔꿈치(위팔)를 걸고 매달린다. 손은 슬링 끈에 얹기만. 무릎을 굽혀 골반을 살짝 말아 올리고 3초 동안 내린다. 몸을 흔들지 않는다. **슬링에 팔을 넣고 뺄 때 뛰어오르거나 뛰어내리지 않고, 낮고 단단한 받침대에 발바닥 전체로 올라서서 천천히 오르내린다.** 처음 2주는 무릎을 배꼽 높이까지만. equipment `pullup-bar`, `ab-straps`. safety finger none, shoulder caution, knee none. 어깨 통증 대처법 + `alternativeId: ex_09_dead_bug_hold`. 주동근 core |

- load: 모두 band 또는 bodyweight, suggestedKg null.
- tempo·phaseCues·safety·painModifications·guide는 기존 종목과 같은 기준(같은 문구 복사 금지). source.url은 확인된 출처가 없으면 null.

## 할 일 2. 루틴 조정 (규격서 v1.4 6장)

| Day | 블록 | 바꾸기 전 | 바꾼 뒤 |
| --- | --- | --- | --- |
| 2 | SS3 | ex_12 + ex_09 | ex_26 12~15 + ex_27 좌우 15, 3라운드 · 45초 |
| 3 | 코어 서킷 | ex_09 + ex_06 + ex_14 | ex_31 8~12 + ex_06 12 + ex_30 좌우 10, 3라운드 · 45초 |
| 4 | SS1 | ex_03 + ex_06 | ex_03 + ex_28 12~15 |
| 4 | SS3 | ex_04 + ex_10 | ex_29 12~15 + ex_10 10~15 |
| 5 | 서킷 B | ex_12 + ex_07 + ex_09 | ex_12 + ex_07 + ex_30 좌우 8 |

38~42분을 맞추기 위한 라운드 조정은 네 판단으로 하고 보고서에 적는다.

## 할 일 3. 진행 단계 `progression` (선택 필드, v1.4)

- 모든 근력 종목에 한 줄(120자 이내)로 "언제 무엇을 올리는지"를 넣는다. 예: 덤벨 종목 "최대 횟수를 2번 연속 채우면 다음 덤벨(5→7→10kg). 10kg 이후는 내리는 시간 4초".
- **ex_11 필수:** "원판 20kg로 12회를 2번 연속 하면 EZ바에 원판을 끼워 골반에 얹는다(수건 덧대기, 손은 균형만)" 취지. 검사기가 "EZ"를 확인한다.

## 할 일 4. 오타·코드

- ex_03 이름 "스탠딩 체스트 스퀀즈 프레스" → "스탠딩 체스트 스퀴즈 프레스" (모든 필드).
- `js/core/data.js`의 종목 ID 목록·pattern 허용 목록을 31종·v1.4 값으로. 동작은 바꾸지 않는다.
- `handoff/test.mjs`를 31종 기준으로, 새 종목 6개가 루틴에 쓰이는지 확인 1개 추가.

## 확인 방법과 출력

- `node tools/validate.mjs`(v1.4) → "통과". 지금 저장소 데이터는 14건이 걸린다(정상).
- 자체 테스트 FINAL PASS.
- 출력: `data/exercises.json`, `data/routines.json`, `js/core/data.js`, `handoff/test.mjs`를 zip 하나로. 요약에 검사기 출력 전문, 루틴별 시간, 근육별 주간 세트 수(주 5회 기준) 표.
