# [티켓 T13-C] ChatGPT · 실내자전거를 유산소 날에만 (v2.1)

발행: Claude(PM) · 2026-12-12 · 브랜치 `rebuild/v2` · `main` 병합·배포 금지
수정 파일: `data/routines.json` 하나. 첨부: `routines_v2.1_draft.json`(Claude 초안), `validate.mjs`(v2.1).

## 배경

사용자 요청: 실내자전거는 유산소 날(Day 3)에만 탄다. 다른 6개 루틴의 준비운동에서 실내자전거(ex_16)를 뺀다.

## 바꿀 내용 — 각 루틴의 첫 블록(warmup)만

| 루틴 | 새 준비운동 (모두 sets 1, restSec 0) |
| --- | --- |
| day1_upper_a, day4_upper_b, day6_upper_c | ex_25 [8,8] → ex_20 [8,8] → ex_19 [8,8] → ex_17 [15,15] → ex_18 [12,12] |
| day2_lower_a, day5_lower_b | ex_25 [10,10] → ex_20 [10,10] → ex_12 [12,12] → ex_27 [10,10] |
| day7_stretch | ex_25 [10,10] → ex_20 [10,10] → ex_19 [10,10] → ex_18 [12,12] |
| day3_cardio_core | **그대로**(실내자전거 준비 5분 유지) |

- 본 운동·마무리·라운드는 바꾸지 않는다. `updatedAt`만 오늘 날짜.
- 첨부 초안이 위 내용 그대로다. Claude가 검사기를 돌려 통과(58.9/59.0/61.5/59.7/57.3/56.3/31.1분). 첨부 초안을 그대로 써도 된다.
- 검사기 v2.1 새 규칙: cardio가 아닌 루틴에 ex_16이 있으면 오류.

## 납품

`data/routines.json` 한 파일(zip 불필요). validate.mjs 통과와 기존 테스트(test.mjs) FINAL PASS를 보고에 적는다.
