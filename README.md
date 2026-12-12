# 홈트 앱 HT2 (재제작 중, 브랜치 rebuild/v2)

운영 중인 앱은 `main` 브랜치(v21)이며 이 브랜치는 승인 전까지 배포되지 않는다.

| 보고 싶은 것 | 파일 |
| --- | --- |
| 전체 규격(종목 ID, JSON 형식, 모듈 연결) | `docs/ARCHITECTURE.md` |
| 디자인 가이드와 화면 시안 | `docs/DESIGN.md`, `docs/design/mock-all.jpg` |
| AI별 작업 티켓 | `docs/tickets/` |
| 현재 진행 상황 | `docs/HANDOFF.md` |
| 기존 앱(v21) 보관본 | `legacy/` |

데이터 검사: `node tools/validate.mjs` (Node 18 이상).
기존 앱의 기록은 휴대폰 안 `ht-plan-v1`에 남아 있고, 새 앱은 `ht2.*` 키를 써서 서로 섞이지 않는다.
