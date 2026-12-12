# [티켓 T20-C v1.0] ChatGPT · 소도구·SNPE 종목 10개 추가 + 7일 루틴에 넣기

발행: Claude (PM·테크 리드) · 2026-12-13 · 브랜치 `feat/props-snpe` · **main 병합·배포 금지**
첨부: ① 이 티켓 ② `ARCHITECTURE.md`(v2.5, 7장이 이번 작업) ③ `validate.mjs`(v2.5) ④ 현재 `data/exercises.json`, `data/routines.json`, `js/core/data.js`, `test.mjs`

**수정 파일(이 밖은 건드리지 말 것):** `data/exercises.json`, `data/routines.json`, `js/core/data.js`

## 배경 (사용자 말 그대로)

"요가 블럭 240g, 420g, 스트레칭 밴드, 요가스트랩를 활용한 운동하고 snpe 자세교정벨트를 활용한 snpe 운동도 추가로 하고 싶어. 루틴에 포함 시켜줘."
사용자 선택: **매일 짧게 + 7일차 확대** — 근력·유산소 날마다 끝에 SNPE·자세 블록(약 5분), 스트레칭과 회복 날은 새 종목 중심으로.

## 할 일 1. 종목 10개 추가 (39 → 49종)

규격서 7장 표의 ID·이름·장비·주의를 그대로 쓴다. 모든 필드(4-1)를 채우고 `shortName`(8자 이내)도 넣는다. `source.url`은 확인된 출처가 없으면 `null`.

| ID | category · mode · perSide | pattern | 주동근 | safety (finger/knee/shoulder) | 핵심 조건 |
| --- | --- | --- | --- | --- | --- |
| ex_40_block_pelvic_tilt | strength · reps 12~15 · 아니오 | core | core, glutes | none / moderate / none | 누워 무릎 90°, 블럭 240g을 무릎 사이에 끼우고 조이며 허리를 바닥에 눌러 골반을 만다. 3초 버티기 |
| ex_41_block_supported_bridge | cooldown · time 60초 · 아니오 | release | glutes, core | none / moderate / none | 브릿지로 골반을 든 뒤 천골 아래에 블럭 420g(가장 낮은 면)을 넣고 힘을 빼고 쉰다 |
| ex_42_block_chest_opener | cooldown · time 60초 · 아니오 | stretch | chest, shoulders | none / none / caution | 블럭 240g을 날개뼈 아래(세로), 420g을 머리 아래. 팔은 어깨 높이 아래로 벌려 손등을 바닥에 둔다 |
| ex_43_strap_supine_leg_open | cooldown · time 45초 · 예 | stretch | hamstrings, glutes | none / none / none | 누워 스트랩을 한쪽 발바닥에 걸고 끝 고리를 같은 쪽 팔뚝에 감는다. 편 다리를 옆으로 천천히 벌린다. 반대쪽 골반은 바닥에 |
| ex_44_strap_behind_back_chest_open | warmup 또는 strength · reps 10~12 · 아니오 | mobility | rear-delts, back | none / none / caution | 등 뒤에서 스트랩 양 끝 고리를 손목에 걸고, 팔을 아래로 뻗은 채 날개뼈를 모으며 가슴을 연다. 팔을 어깨 위로 올리지 않음 |
| ex_45_band_seated_no_money | warmup · reps 12~15 · 아니오 | mobility | rear-delts, shoulders | none / none / caution | 벤치에 앉아 스트레칭 밴드를 양 손목에 감고, 팔꿈치를 옆구리에 붙인 채 손을 바깥으로 벌린다 |
| ex_46_snpe_belt_bridge | strength · reps 12~15 · 아니오 | bridge | glutes, core | none / moderate / none | SNPE 벨트를 허벅지에 감고 누워 무릎 90°, 무릎을 모은 채 골반을 들어 2초 버틴다 |
| ex_47_snpe_prone_leg_lift | strength · reps 10~12 · 아니오 | hip-extension | glutes, hamstrings | none / moderate / none | 벨트를 허벅지·발목에 감고 엎드려 무릎을 90° 이하로 굽힌 채 다리를 위로 든다. 이마는 손등 위, 발등이 바닥(발끝 지지 아님) |
| ex_48_snpe_chair_pose | strength · time 30초 · 아니오 | hinge | quads, glutes | none / **shallow** / caution | 벨트를 허벅지에 감고 서서 스트랩을 등 뒤 손목에 걸어 가슴을 연 채 무릎 45° 이하로만 앉듯 버틴다. 목은 통증 없는 범위만 살짝 뒤로 |
| ex_49_snpe_wall_posture_hold | strength · time 45초 · 아니오 | core | core, back | none / none / none | 골반 벨트를 차고 벽에 뒤통수·날개뼈·엉덩이를 대고 턱을 당긴 채 숨쉬기. 발바닥 전체 |

- 장비 값: `yoga-block`, `yoga-strap`, `stretch-band`, `snpe-belt`(+ `mat`, `flat-bench` 등 기존 값). 무게: `load.type` 블럭·스트랩·SNPE `none`, 스트레칭 밴드 `band`, `suggestedKg` 모두 `null`.
- 모든 종목에 `painModifications` 규칙 5대로. knee가 moderate·shallow면 rightKnee 대처법(예: ex_47 "굽힘을 줄이고 무릎을 편 채 다리만 낮게 든다", 대체 ex_46), shoulder caution이면 shoulder 대처법.
- **금지:** '깍지', '무릎 꿇' 같은 말(검사기가 반려), 손으로 세게 쥐는 표현. 끈·밴드는 "손목에 걸기/팔뚝에 감기".
- 안전 문구는 일반적인 주의 수준("통증이 있으면 범위를 줄이거나 멈춘다")으로 쓴다.

## 할 일 2. 루틴에 넣기

규격서 7장 배치표를 따른다. 근력·유산소 날 55~65분, 스트레칭 날 30~40분(검사기 기준). 넘치면 그 날 본 운동 마지막 근력 블록의 라운드를 1 줄인다. 블록 `label`이 있다면 '자세' 또는 'SNPE'.
- 상체(1·4·6): 본 운동 끝 슈퍼세트 2바퀴 ex_49 + ex_44, 마무리에 ex_42 추가.
- 하체(2·5): 본 운동 끝 슈퍼세트 2바퀴 ex_46 + ex_47, 마무리에 ex_43 추가.
- Day 3: 코어 블록 뒤 슈퍼세트 2바퀴 ex_48 + ex_40.
- Day 7: ex_40~ex_47 중 5종 이상(ex_41, ex_43, ex_45는 Day 7에서도 쓰기). 마무리에 ex_41 또는 ex_42 가능.
- 10종 모두 어느 루틴에든 들어가야 한다.

## 할 일 3. js/core/data.js

`ids` 목록 끝에 10개 이름(`block_pelvic_tilt` … `snpe_wall_posture_hold`)을 순서대로, `allowed.equipment`에 4개 값을 더한다. 이걸 안 하면 앱이 새 종목에서 "데이터 오류"로 멈춘다.

## 확인 (납품 전 직접)

```
node tools/validate.mjs            → "통과" (각 루틴 예상 시간 표를 결과에 붙여 줘)
node docs/handoff/T1-C/test.mjs "$PWD"   → FINAL PASS
```

## 납품

`T20-C_결과.zip` 안에 `data/exercises.json`, `data/routines.json`, `js/core/data.js`, 검사 결과 텍스트. 작업보드에 적을 한 줄 요약도.
