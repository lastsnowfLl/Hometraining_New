# [티켓 T16-G] Gemini · 진행 중 운동이 있을 때 "시작" 처리 — 긴급

발행: Claude(PM) · 2026-12-12 · 브랜치 `rebuild/v2` · `main` 병합·배포 금지
수정 파일: `js/app.js`, (필요하면) `js/ui/views.js`, `css/style.css`. **index.html은 건드리지 않는다.**

## 증상 (사용자 미리보기에서 "시작이 안 돼")

진행 중 운동(`ht2.active`)이 남아 있으면 `core.startSession()`이 `"진행 중인 운동을 먼저 종료하세요"`를 throw한다. `handleStartRoutine`이 이 오류를 잡지 않아 **버튼을 눌러도 아무 일도 안 일어난다**(콘솔에만 오류).

## 할 일

`handleStartRoutine(routineId)`:

1. `core.getActive()`가 있으면 아래에서 올라오는 시트(통증 시트와 같은 모양)로 묻는다:
   - 제목: `진행 중인 운동이 있어요`
   - 본문: `{진행 중 루틴 이름} · {완료 세트 수}세트 완료`
   - 버튼 2개: `이어서 하기`(기본, 진행 중 루틴으로 `#/run`) / `버리고 {새 루틴 이름} 시작`(텍스트 버튼, `--c-warn` 글자)
   - 같은 루틴의 시작 버튼을 눌렀으면 묻지 말고 바로 이어서 하기.
2. `버리고 … 시작`: `core.discardActive()`(ChatGPT T16-C에서 추가) → `startSession(routineId)`. `discardActive`가 아직 없으면(옛 core) `const s = await core.resumeSession(); s?.abandon?.()`로 대신한다.
3. `startSession`·`resumeSession` 호출은 모두 `try/catch`. 실패하면 화면 아래 짧은 안내(3초): `운동을 시작하지 못했어요. 다시 눌러 주세요.` 콘솔에 오류는 남겨도 된다.
4. 앱 시작 때 `resumeSession()`이 `null`을 돌려주면 이어하기 배너를 그리지 않는다(지금 옛 데이터에서 홈이 빈 화면이 되는 문제 — core 수정과 함께 해결).
5. `loadCoreModule`은 지금처럼 실제 core만 불러온다(`_mock.js`로 바꾸지 않는다). `index.html`의 CSP·robots·pwa.js 줄 유지.

## 확인

- 상체 A 시작 → 홈으로 → 하체 A 시작 → 시트 → `버리고 하체 A 시작` → 하체 A 첫 동작 화면.
- 같은 상황에서 `이어서 하기` → 상체 A 진행 화면, 남은 시간·세트 그대로.
- 상체 A 진행 중 → 홈 → 상체 A 시작 → 바로 이어서 하기.
- 오류 0, 320×700에서 시트 버튼이 잘리지 않음.

## 납품

`T16_Gemini_Start_Guard.zip`: 바꾼 파일만.
