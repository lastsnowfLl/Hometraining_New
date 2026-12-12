# [티켓 T15-C] ChatGPT · 월간 달력 데이터 `monthCalendar()` (v2.2)

발행: Claude(PM) · 2026-12-12 · 브랜치 `rebuild/v2` · `main` 병합·배포 금지
기준: 규격서 v2.2 5장 `monthCalendar`. 수정 파일: `js/core/stats.js`, `js/core/index.js`(내보내기), `docs/handoff/T1-C/test.mjs`.

## 배경

사용자 요청: 별도 달력 화면에서 날짜별 운동 완료 여부를 본다. 화면은 Gemini가 만들고, 달력에 들어갈 계산은 core가 준다.

## 함수

```
monthCalendar(records, routines, year, month, now = new Date())
```

- `records`: `ht2.records`의 sessions 배열(지금 다른 stats 함수가 받는 형식과 같게).
- 반환 형식은 규격서 v2.2 5장 그대로.
- 날짜 계산은 **한국 시간(+09:00)** 기준. `endedAt`이 UTC로 저장돼 있어도 한국 날짜로 바꿔 넣는다(예: `2026-12-12T16:30:00Z` → 12월 13일).
- `weeks`: 월요일 시작, 6주 이하. 첫 주 앞과 마지막 주 뒤는 앞뒤 달 날짜로 채우고 `inMonth: false`(그 날의 sessions도 채운다).
- `sessions`: 그날 기록, 끝난 시간 순. 각 항목에 기록의 `id`도 넣는다(화면이 기록 화면으로 연결할 때 씀). `setCount` = 그 기록의 sets 개수. `name`·`day`·`kind`는 routines에서 찾는다. 없으면 `name: "이전 루틴"`, `day: null`, `kind: null`.
- `isToday`, `isFuture`: now 기준(한국 날짜).
- `summary`: **inMonth 날짜만** 센다. `total` 기록 수, `strength`·`cardio`·`recovery` 종류별 수, `activeDays` 기록 있는 날 수, `longestStreak` 이 달 안 연속 기록일 최댓값.
- 입력이 비었거나 month가 1~12가 아니면 throw하지 말고 빈 달(sessions 모두 []·summary 0)을 돌려준다(month가 범위를 벗어나면 now의 달).

## 테스트 추가

- 2026년 12월: weeks 첫 날 `2026-11-30`(월), 12월 1일 inMonth true.
- `2026-12-12T16:30:00Z` 기록 → 12월 13일 칸.
- 같은 날 2개 기록 → sessions 2개, summary.total 2, activeDays 1.
- 12/10·11·12 연속 + 12/15 → longestStreak 3.
- 모르는 routineId → name "이전 루틴", total에는 셈, 종류별에는 안 셈.
- 2027년 2월(28일), 2026년 3월(월요일 시작이 아닌 달) 주 수 확인.

## 납품

`T15_ChatGPT_Calendar.zip`: `js/core/stats.js`, `js/core/index.js`, `docs/handoff/T1-C/test.mjs`. validate.mjs 통과, FINAL PASS 결과를 보고.
