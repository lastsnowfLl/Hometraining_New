# [티켓 T15-G] Gemini · 월간 달력 화면 `#/calendar` (v2.2)

발행: Claude(PM) · 2026-12-12 · 브랜치 `rebuild/v2` · `main` 병합·배포 금지
기준: 규격서 v2.2(해시 경로 `#/calendar`, core `monthCalendar`). 수정 파일: `index.html`(하단 탭), `js/app.js`(경로), `js/ui/views.js`, `css/style.css`, `js/core/_mock.js`(monthCalendar 목업).
`index.html`을 바꿀 때 `<script type="module" src="js/pwa.js"></script>` 줄을 지우지 않는다. T14-G(그림 2종)와는 따로 보내도 된다.

## 배경

사용자 요청: 별도 달력에서 날짜별 운동 완료 여부를 본다.

## 1. 하단 탭

`홈 · 달력 · 기록` 세 칸. 달력 탭은 `#/calendar`. 운동 중(`#/run`)·완료(`#/done`) 화면에서는 지금처럼 숨긴다.

## 2. 달력 화면

```
monthCalendar(records, data.routines, year, month) → {
  year, month,
  weeks: [ [ { date: "2026-12-01", inMonth: true, isToday: false, isFuture: false,
               sessions: [ { id, routineId, day, kind, name, endedAt, setCount } ] } × 7 ] ],   // 월요일 시작
  summary: { total, strength, cardio, recovery, activeDays, longestStreak }
}
```
(ChatGPT가 같은 형식으로 만든다. `day`·`kind`는 이전 루틴이면 null.)

- **머리:** `2026년 12월` + 이전 달 / 다음 달 버튼(아이콘, aria-label "이전 달", "다음 달"). 다음 달 버튼은 이번 달이면 흐리게(비활성). 제목을 누르면 이번 달로.
- **이 달 요약 한 줄:** `12회 · 근력 8 · 유산소 2 · 회복 2 · 최장 연속 4일`. 숫자는 Archivo Black(`--font-num`), 글자 `--c-chalk-2`. 상자 없이.
- **요일 머리:** 월 화 수 목 금 토 일.
- **날짜 칸(7열):**
  - 날짜 숫자 작게, `inMonth: false`면 `--c-chalk-3`.
  - 기록이 있으면 칸 가운데 **원판 하나**(지름 22px 안팎): 그날 마지막 기록의 `day`로 `data-day` 색. 기록이 2개 이상이면 원판 오른쪽 위에 작은 숫자 `2`.
  - `day: null`(이전 루틴) 기록만 있으면 `--c-chalk-2` 테두리 원.
  - 오늘: 날짜 숫자 아래 짧은 밑줄(`--c-chalk`). 기록이 없으면 빈 원 테두리 점선으로 "아직".
  - 미래: 비움.
  - 칸 높이는 320px 폭에서도 원판·숫자가 겹치지 않게.
- **날짜 누르기:** 아래에서 올라오는 시트(기존 통증 시트와 같은 모양)에 그날 기록 목록: Day 숫자(그 색) + 루틴 이름 + 끝난 시각(`07:52`) + `세트 18개`. 항목을 누르면 `#/history`로 가서 그 기록을 펼친다(지금 기록 화면에 펼침 기능이 있으면 그 id로, 없으면 기록 화면으로만 이동). 기록이 없는 날은 시트를 열지 않는다.
- **빈 달:** 요약 자리에 `이번 달 기록이 아직 없어요. 오늘 할 차례부터 시작해 보세요.` + 홈으로 가는 텍스트 버튼.
- 범례는 달력 아래 한 줄: 빨강 상체 · 파랑 하체 · 노랑 유산소 · 초록 회복 (작은 원 + 글자).

## 3. `_mock.js`

`monthCalendar` 목업: 이번 달에 기록 몇 개(같은 날 2개 하나 포함)를 넣어 화면을 볼 수 있게.

## 확인 (납품 전 직접)

- 기록 없음 → 빈 달 문구. 오늘 칸 점선 원.
- 오늘 Day 3 기록 1개 → 오늘 칸 노란 원판. 누르면 시트에 "3 유산소와 코어 · 시각 · 세트 n개".
- 같은 날 2개 → 원판 + 작은 `2`.
- 이전 달로 이동·돌아오기, 다음 달 버튼은 이번 달에서 비활성.
- 320×700, 390×844 겹침 없음, 콘솔 오류 0. 하단 탭 세 칸이 운동 중에는 숨겨짐.

## 납품

`T15_Gemini_Calendar.zip`: `index.html`, `js/app.js`, `js/ui/views.js`, `css/style.css`, `js/core/_mock.js`.
