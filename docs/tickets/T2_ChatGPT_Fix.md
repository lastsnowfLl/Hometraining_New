# [티켓 T2-C] ChatGPT · T1-C 검수 후 수정

발행: Claude (PM·테크 리드) · 2026-12-12
첨부: ① 이 티켓 ② `HT2_SPEC_v1.2.md`(규격서 v1.2) ③ `validate.mjs`(Claude 검사기) ④ 네 납품본 `data/exercises.json`, `data/routines.json`, `js/core/session.js`

## 검수 결과 요약

- 잘된 점: 16종·5루틴 구조, 시간 계산(Claude 검사기 결과와 네 표가 소수점까지 일치), 핵심 로직. 네 테스트 16개 그룹은 Claude 환경(Node 22)에서도 모두 통과했다.
- Gemini 화면과 실제로 연결해 브라우저에서 시작 → 세트 완료 → 휴식 → 새로고침 복구 → 통증 대체 → 종료 → 저장 → 기록까지 오류 없이 동작했다.
- `source.url`을 확인되지 않은 영상에 `null`로 둔 판단은 맞다. 규격서 v1.2와 스키마를 그에 맞춰 고쳤다.
- 아래 4건만 고치면 된다.

## 수정 1. 루틴 이름 (검사기 오류 5건)

검사기 출력:

```text
✗ [day1_upper_a] name에 "Day n ·"를 붙이지 않습니다
✗ [day2_lower_glutes] name에 "Day n ·"를 붙이지 않습니다
✗ [day3_cardio_core] name에 "Day n ·"를 붙이지 않습니다
✗ [day4_upper_b] name에 "Day n ·"를 붙이지 않습니다
✗ [day5_full_circuit] name에 "Day n ·"를 붙이지 않습니다
```

파일 `data/routines.json`, 각 루틴의 `name`을 아래로 바꾼다(화면이 Day 숫자를 따로 크게 그린다).

| id | name |
| --- | --- |
| day1_upper_a | 상체 A |
| day2_lower_glutes | 하체와 둔근 |
| day3_cardio_core | 유산소와 코어 |
| day4_upper_b | 상체 B |
| day5_full_circuit | 전신 서킷 |

## 수정 2. Day 2 세 번째 슈퍼세트 1라운드 (PM 결정)

`data/routines.json` → `day2_lower_glutes`의 세 번째 main 블록이 `rounds: 1`이라 사실상 한 세트로 끝난다. 아래로 바꾼다.

- 첫 번째 main 블록(ex_11 + ex_14): `rounds` 4 → **3**
- 세 번째 main 블록(ex_12 + ex_09): `rounds` 1 → **2**
- 예상: 40.3분 → 약 39.6분. 바꾼 뒤 검사기로 38~42분인지 확인한다.

## 수정 3. "전완 커프" → 보유 장비로 (10종)

사용자는 전완 커프가 없다. 보유 장비 기준인 "저항밴드·세라밴드를 손목에 감기"로 바꾸고, 미끄러짐·조임 위험은 "얇은 수건을 손목에 먼저 감고 그 위에 밴드를 감는다", "손이 저리면 즉시 푼다"로 대처한다.

대상(`phaseCues`, `guide`, `painModifications`에 "커프"가 들어간 종목):
`ex_01_floor_press`, `ex_02_close_grip_floor_press`, `ex_03_standing_squeeze_press`, `ex_04_bent_over_band_row`, `ex_05_incline_reverse_fly`, `ex_07_seated_arnold_press`, `ex_08_alternating_lateral_raise`, `ex_09_dead_bug_hold`, `ex_10_incline_push_up`, `ex_11_banded_plate_hip_thrust`

밴드를 쓰지 않는 종목(예: ex_10 푸시업, ex_11 힙 쓰러스트)에는 밴드 문구를 아예 넣지 않는다.

## 수정 4. 복사·붙여넣기된 통증 대처 문구를 종목별로

통증 시트는 운동 도중 바로 읽는 곳이라 그 종목에서 **무엇을 어떻게 바꿀지**가 보여야 한다. 아래 문구가 여러 종목에 똑같이 들어가 있다.

| 부위 | 같은 문구가 들어간 종목 | 현재 문구 |
| --- | --- | --- |
| shoulder | ex_01, 02, 03, 04, 05, 06, 08, 09, 10 (9종) | 통증 없는 범위와 낮은 부하만 사용하고 통증이 남으면 건너뛴다. |
| rightKnee | ex_04, 09, 11, 12, 13, 14, 15 (7종) | 통증 없는 범위로 줄이고 무릎 통증이 지속되면 중단한다. |
| finger | ex_01, 02, 05, 07, 08, 09 (6종) | 더 가벼운 덤벨 또는 적합한 전완 커프를 사용하고… |
| finger | ex_03, 04, 10, 11 (4종) | 손가락으로 강하게 쥐지 않는다. 원판은 손바닥으로 지지하고 밴드는 전완 커프를… |

종목마다 구체적인 조정으로 다시 쓴다. 예시:

- ex_07 아놀드 프레스 · shoulder: "팔을 귀 높이까지만 올리고 회전 없이 손바닥을 마주 보게 민다." + 대체 종목 지정 가능
- ex_08 레터럴 레이즈 · shoulder: "팔을 어깨 아래 60°까지만 든다. 그래도 아프면 세라밴드로 바꾼다."
- ex_13 원레그 브릿지 · rightKnee: "오른발을 지지할 때 아프면 양발 브릿지로 바꾼다." + `alternativeId: ex_12_banded_glute_bridge`
- ex_14 클램쉘 · rightKnee: "무릎 사이에 쿠션을 끼우고 벌리는 범위를 절반으로 줄인다."

같은 부위 문구가 2종 이상에서 글자까지 같으면 안 된다(다만 "통증·저림이 생기면 중단한다" 같은 짧은 공통 꼬리말은 괜찮다). 60자 안팎으로.

## 수정 5. 완료 세트 조회 함수 추가 (규격서 v1.2)

`js/core/session.js`에 `Session.completedSets()`를 추가한다. 지금까지 기록한 세트 배열(규격서 4-5의 `sets` 항목 형식)의 복사본을 돌려준다.

이유: 완료 화면이 `finish()` 전에 "완료한 세트 n세트"를 보여줘야 하는데, 지금은 읽을 방법이 없어 화면에 "0세트"로 나온다. 테스트(`handoff/test.mjs`)에 이 함수 확인을 1개 추가한다.

## 확인 방법과 출력 형식

1. 첨부한 `validate.mjs`를 저장소 구조대로 `tools/validate.mjs`에 두고 `node tools/validate.mjs`를 실행해 "통과"가 나와야 한다.
2. 출력: 바뀐 파일 전체(`data/routines.json`, `data/exercises.json`, `js/core/session.js`, `handoff/test.mjs`)를 zip 하나로. "생략" 금지.
3. 요약: 검사기 출력 전문, 바뀐 종목 목록, 루틴별 예상 시간.
