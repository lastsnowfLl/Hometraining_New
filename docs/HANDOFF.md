# 진행 상황 (HANDOFF)

## 2026-12-12 — rebuild/v2 뼈대 생성 (Claude)

- `main`(v21) 기준으로 `rebuild/v2` 브랜치 생성. 기존 앱은 `legacy/`로 이동(아이콘은 `assets/icons/`로 옮겨 재사용, legacy에도 사본).
- 규격서 v1.1 `docs/ARCHITECTURE.md`, 디자인 가이드 `docs/DESIGN.md`, 디자인 토큰 `css/tokens.css`, 숫자 글꼴 `assets/fonts/` 추가.
- 화면 시안 `docs/design/mock-*.jpg`(홈·실행·휴식), GIF 파일럿 참고 이미지 `docs/design/references/` 추가.
- 티켓 v1.1: `docs/tickets/T1_Gemini_UI_GIF.md`, `docs/tickets/T1_ChatGPT_Data_Logic.md`.
- JSON 스키마 `data/schema/`, 샘플 `data/samples/`, 검사기 `tools/validate.mjs`(샘플 통과, 오류 파일로 반려 동작 확인).

## 대기 중

| 담당 | 작업 | 상태 |
| --- | --- | --- |
| Gemini | T1-G A: GIF 파일럿 3종 키프레임 | 대기 |
| Gemini | T1-G B: UI 코드 | 파일럿 확인 후 |
| ChatGPT | T1-C: JSON 데이터 + js/core | 대기 |
| Claude | 산출물 검사·통합, GIF 조립(tools/make_gif.py), sw.js·manifest | 산출물 도착 후 |

## 다음에 확인할 것

- 기존 앱의 기록(`ht-plan-v1`)과 인바디 기능을 새 앱으로 가져올지 사용자 결정 필요(2단계 후보).
