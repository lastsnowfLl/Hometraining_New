# [티켓 T4-C v1.1] ChatGPT · 준비·마무리 운동 9종 추가

발행: Claude (PM·테크 리드) · 2026-12-12 · v1.1: 무릎 준비 동작 ex_25 추가, 준비운동 순서(하체·고관절 → 바이크 → 어깨) 확정
첨부: ① 이 티켓 ② `HT2_SPEC_v1.3.md`(규격서 v1.3) ③ `validate.mjs`(검사기 v1.3) ④ 분석 자료 md

## 배경

사용자 확인 결과, 지금 루틴은 준비·마무리가 바이크뿐이라 가동성 준비운동과 스트레칭이 빠져 있다. 규격서 v1.3에서 종목 9개(ex_17~ex_25)를 추가하고, 모든 루틴의 첫 블록과 마지막 블록 규칙을 바꿨다(규격서 3장 매핑표, 4-4 규칙 1·11, 6장 표).
또 사용자 요청으로 자전거 상표 이름을 쓰지 않는다. "실내자전거"라고만 쓴다.

## 할 일 1. data/exercises.json — 9종 추가 (16 → 25종)

| ID | 종목 | category · mode | 핵심 조건 |
| --- | --- | --- | --- |
| ex_17_band_pull_apart | 밴드 풀어파트 | warmup · reps | 세라밴드를 양 손목에 감아 가슴 앞에서 좌우로 벌린다. 손가락으로 쥐지 않는다. 어깨 높이 아래 |
| ex_18_band_external_rotation | 밴드 어깨 외회전 | warmup · reps, 좌우 | 팔꿈치를 옆구리에 붙이고 손목에 감은 밴드를 바깥으로 돌린다. 통증 없는 범위 |
| ex_19_seated_thoracic_rotation | 벤치에 앉아 등 돌리기 | warmup · reps, 좌우 | 평벤치에 앉아 발바닥 전체 바닥, 팔은 가슴 앞에 교차, 허리 아닌 등 위쪽을 돌린다 |
| ex_20_standing_hip_circle | 벽 짚고 고관절 원 그리기 | warmup · reps, 좌우 | 손바닥으로 벽을 짚고, 지지하는 다리는 무릎 곧게·발바닥 전체. 오른쪽 무릎 통증 시 지지 다리 무릎을 살짝만 굽히고 범위 축소 |
| ex_21_supine_figure4_stretch | 누워서 4자 둔근 스트레칭 | cooldown · time, 좌우 | 누워서 발목을 반대 무릎 위에 올린다. 오른무릎 안쪽이 당기면 범위를 줄이거나 발을 벽에 대고 한다 |
| ex_22_supine_hamstring_band_stretch | 누워서 밴드 햄스트링 스트레칭 | cooldown · time, 좌우 | 저항밴드를 발바닥 중앙에 걸고 밴드 끝을 손목에 감는다. 발목 중립, 발가락을 몸 쪽으로 꺾지 않는다 |
| ex_23_wall_chest_stretch | 벽 가슴 스트레칭 | cooldown · time, 좌우 | 손바닥과 아래팔을 어깨 높이 아래에서 벽에 대고 몸을 반대로 돌린다. 어깨 앞 통증이면 손 위치를 낮춘다 |
| ex_24_massage_ball_upper_back | 벽에 기대 마사지볼 등 풀기 | cooldown · time | 서서 등 위쪽(견갑골 사이)과 벽 사이에 마사지볼을 두고 무릎을 살짝 굽혀 위아래로 굴린다. 손 부담 없음, 척추 위는 피한다 |
| ex_25_supine_heel_slide | 누워서 발뒤꿈치 미끄러뜨리기 | warmup · reps, 좌우 | 누워서 발뒤꿈치를 바닥에 댄 채 엉덩이 쪽으로 천천히 끌어 무릎을 굽혔다 편다. 통증 없는 범위까지만, 체중이 실리지 않는 무릎 데우기. knee는 moderate + rightKnee 대처법 |

- pattern: ex_17~ex_20, ex_25는 `mobility`, ex_21~ex_23은 `stretch`, ex_24는 `release`.
- load: 모두 `band` 또는 `bodyweight`, suggestedKg는 null.
- defaults 시작값: 준비 동작은 sets 1, reps [8, 15], restSec 0~10. 스트레칭은 sets 1, durationSec 30(좌우), restSec 0. ex_24는 60초.
- tempo: 준비 동작은 activeSec 1~2, peakHoldSec 0.5~1, returnSec 1~2. 스트레칭은 들어가는 동작 2초, 유지 4초 등 한 바퀴 4~8초(GIF는 천천히 들어갔다 나오는 루프).
- safety·painModifications는 위 "핵심 조건"을 근거로 종목별 문구. 같은 문구 복사 금지(T2-C와 같은 기준).
- source.url은 확인된 출처가 없으면 null.

## 할 일 2. data/routines.json — 5개 루틴의 준비·마무리 블록

규격서 v1.3 6장 표대로 바꾼다.

- 첫 블록(warmup) 순서: **ex_25 → ex_20 → 바이크(ex_16) 2~3분**, 상체 날(Day 1·4)은 그 뒤에 ex_17·ex_18·ex_19 중 1~2종. straight 형식, 4분 이상. 무릎·고관절을 먼저 움직이고 페달을 밟는다.
- 마지막 블록(cooldown): ex_21~ex_24 중 2종 이상, 3분 이상. 바이크만으로 끝내지 않는다.
- 38~42분은 그대로. 넘치면 피니셔·인터벌 라운드부터 줄인다.

## 할 일 3. 상표 이름 정리

`data/exercises.json`의 ex_16 `name`과 `media.alt`의 "실내자전거(큐브바이크2)" → "실내자전거". 다른 필드에도 상표 이름이 있으면 모두 지운다(검사기가 "큐브바이크·큐바이크·엑사이더"를 잡는다).

## 할 일 4. 테스트

`handoff/test.mjs`에 16종 고정으로 된 부분이 있으면 24종 기준으로 고치고, 준비·마무리 블록 규칙 확인 1개를 추가한다.

## 확인 방법과 출력 형식

- 첨부한 `validate.mjs`(v1.3)를 `tools/validate.mjs`에 두고 `node tools/validate.mjs` → "통과". 지금 저장소 데이터는 이 검사기에서 30건이 걸린다(정상: 이번 티켓으로 고칠 부분).
- 자체 테스트 FINAL PASS.
- 출력: `data/exercises.json`, `data/routines.json`, `handoff/test.mjs`를 zip 하나로. 요약에 검사기 출력 전문과 루틴별 준비·마무리 구성.
