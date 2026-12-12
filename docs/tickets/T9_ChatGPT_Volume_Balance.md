# [티켓 T9-C] ChatGPT · 부위별 세트 균형 조정 (운동 맞바꾸기 2건)

발행: Claude (PM·테크 리드) · 2026-12-12
첨부: 이 티켓 (기준 파일은 네가 T8-C v1.1로 납품한 `data/routines.json`)

## 배경

T8-C 통합 후 주 5회 주동근 세트가 대퇴사두 3, 이두 3으로 낮다. 사용자 승인으로 운동 2개를 맞바꾼다. 새 종목·그림은 없다.

## 할 일 (`data/routines.json`만)

| Day | 블록 | 바꾸기 전 | 바꾼 뒤 |
| --- | --- | --- | --- |
| 5 | 서킷 B (main, 3라운드) | ex_12 + ex_07 + **ex_30_band_pallof_press** | ex_12 + ex_07 + **ex_27_band_terminal_knee_extension 좌우 12~15** |
| 1 | 세 번째 main 슈퍼세트 (3라운드) | ex_10 + **ex_09_dead_bug_hold** | ex_10 + **ex_29_band_curl 12~15** |

- 다른 블록·라운드·휴식은 그대로. 바꾼 뒤에도 38~42분인지 검사기로 확인하고, 넘치면 해당 Day 피니셔 라운드만 줄인다.
- 예상 결과(주 5회 주동근): 대퇴사두 3 → 6, 이두 3 → 6, 코어 12 → 9.

## 확인과 출력

- `node tools/validate.mjs` → "통과" (ex_09·ex_30은 다른 루틴에서 계속 쓰이므로 "어느 루틴에도 쓰이지 않습니다" 오류가 나지 않아야 한다).
- `handoff/test.mjs` FINAL PASS.
- 출력: `data/routines.json` 한 파일만. 요약에 검사기 출력 전문과 바뀐 근육별 세트 수.
