> **폐기(2026-12-12):** 사용자 요청으로 Claude가 직접 구현했다(HANDOFF v2.4 항목). 이 티켓은 작업하지 않는다.

# [티켓 T19-C] ChatGPT · 방금 세트 되돌리기 `undoLastSet()` (v2.4)

발행: Claude(PM) · 2026-12-12 · 브랜치 `rebuild/v2` · `main` 병합·배포 금지
수정 파일: `js/core/session.js`, `docs/handoff/T1-C/test.mjs`.

## 배경

사용자: "운동을 시작했는데 잘못 눌렀을 경우 취소하기는?" 지금은 (1) 방금 누른 `세트 완료`를 되돌릴 수 없고, (2) 메뉴의 `운동 종료`는 지금까지 세트를 기록으로 저장한다. (2)의 "기록 없이 취소"는 기존 `Session.abandon()`으로 화면이 처리한다. 이 티켓은 (1)만.

## 함수 (Session 객체에 추가)

- `canUndo()` → boolean. 되돌릴 세트가 있고 아래 조건을 만족하면 true.
- `undoLastSet()` → 되돌린 세트 객체 복사본 | null.
  - 대상: `a.sets`의 마지막 세트. 그 세트를 만든 스텝은 **현재 스텝(phase `rest`)** 이거나 **바로 앞 스텝(현재 phase `ready`, 휴식 없이 넘어온 경우)** 이어야 한다. 그 외(이미 다른 세트를 진행 중·`work` 중·`done`)는 null.
  - 동작: 타이머 정지 → 마지막 세트 제거 → `stepIndex`를 그 세트의 스텝으로 → phase `ready` → 저장·`change` 알림. 시간형 스텝이면 다시 `시작`을 눌러야 하게 둔다(자동 시작 안 함).
  - 같은 스텝의 `weightKg`·`reps` 입력값은 되돌린 세트 값으로 채워 둔다(사용자가 바로 고쳐 다시 완료할 수 있게). 스텝 객체에 화면이 쓰는 기본값 필드가 있다면 그것을 갱신.
  - 일시정지 중에도 동작(일시정지 해제는 하지 않음).
- 세트를 스텝과 확실히 짝짓기 위해 `a.sets`에 `stepIndex`를 함께 저장해도 된다(기록 저장 시에는 빼거나 남겨도 됨 — 기록 형식 4-5와 충돌하지 않게 **저장되는 기록에서는 빼라**).

## 테스트

- 반복형 세트 완료 → 휴식 중 `canUndo()` true → `undoLastSet()` → phase ready, 같은 스텝, sets 길이 −1.
- 휴식 0초 스텝 완료 후 다음 스텝 ready에서 되돌리기 → 앞 스텝으로 돌아감.
- 다음 시간형 스텝을 `work`로 시작한 뒤에는 `canUndo()` false.
- 되돌린 뒤 새로고침(resumeSession) → 같은 상태.
- `abandon()` 뒤 `getActive()` null, `ht2.records` 그대로.

## 납품

`T19_ChatGPT_Undo.zip`: `js/core/session.js`, `docs/handoff/T1-C/test.mjs`. validate.mjs·FINAL PASS 보고.
