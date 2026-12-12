# [티켓 T16-C] ChatGPT · 남아 있는 진행 중 운동(ht2.active) 처리 — 긴급

발행: Claude(PM) · 2026-12-12 · 브랜치 `rebuild/v2` · `main` 병합·배포 금지
수정 파일: `js/core/storage.js`, `js/core/session.js`, `js/core/index.js`(내보내기 추가 시), `docs/handoff/T1-C/test.mjs`.

## 증상 (사용자 미리보기에서 "시작이 안 돼")

1. **옛 버전의 진행 중 운동이 남아 있으면 홈이 빈 화면이 된다.** 예: `routineId: "day5_full_circuit"`(v2.0에서 없어진 루틴), `steps: []`, `stepIndex: 3`인 `ht2.active` → `getActive()` 검사를 통과 → `resumeSession()`이 `build()` → 화면에서 `Cannot read properties of null (reading 'durationSec')`.
2. **진행 중 운동이 있으면 다른 루틴 시작이 조용히 실패한다.** `startSession()`이 `"진행 중인 운동을 먼저 종료하세요"`를 throw → 화면은 아무 반응 없음(화면 쪽은 T16-G에서 처리).

## 할 일

1. `getActive()`가 아래를 만족하지 않는 값은 **무효로 보고 저장소에서 지우고 null**을 돌려준다(`loadData` 없이 판단 가능한 것): `steps.length > 0`, `0 <= stepIndex < steps.length`(phase가 done이면 `<= steps.length`), 각 step에 `exerciseId` 문자열.
2. `resumeSession()`: `routines`에 `routineId`가 없거나, step의 `exerciseId`가 `exercisesById`에 없으면 → `ht2.active`를 지우고 `null`을 돌려준다(throw 금지).
3. 새 공개 함수 `discardActive()`: `ht2.active`를 지우고 live 세션을 떼어 낸다(기록은 남기지 않음). 화면이 "버리고 새로 시작"에 쓴다. `index.js`로 내보낸다.
4. `startSession()`은 지금처럼 진행 중이면 throw(화면이 먼저 확인한다). 오류 메시지는 그대로.

## 테스트 추가

- 옛 루틴 id + 빈 steps active → `getActive()` null, 저장소에서 지워짐, `resumeSession()` null.
- 없는 exerciseId가 든 active → `resumeSession()` null, 지워짐.
- 정상 active → 그대로 복구.
- `discardActive()` 뒤 `startSession()` 성공.

## 납품

`T16_ChatGPT_Stale_Active.zip`: `js/core/storage.js`, `js/core/session.js`, `js/core/index.js`, `docs/handoff/T1-C/test.mjs`. validate.mjs·FINAL PASS 보고.
