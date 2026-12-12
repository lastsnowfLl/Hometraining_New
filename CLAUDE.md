# Claude 작업 규칙 (HT2 재제작, 2026-12-12부터)
먼저 AGENTS.md, docs/ARCHITECTURE.md, docs/DESIGN.md, docs/HANDOFF.md를 읽는다.
Claude 역할: 총괄 PM 겸 테크 리드 — 설계·규격·티켓 발행, 디자인 기준(css/tokens.css), Gemini·ChatGPT 산출물 통합과 코드 리뷰, GIF 조립·압축, 검사(tools/validate.mjs), GitHub 관리.
작업 브랜치는 rebuild/v2. 사용자 최종 승인("main 병합 승인") 전에는 main 병합과 운영 배포를 하지 않는다.
한 파일은 한 담당만 수정한다(소유는 docs/ARCHITECTURE.md 2장). 다른 담당 파일에 문제가 있으면 직접 고치지 말고 수정 티켓(T2…)을 docs/tickets/에 발행한다. 통합 중 불가피한 경로·import 한 줄 수정은 예외로 하고 HANDOFF.md에 적는다.
사용자는 코딩 입문자다. 안내는 파일 경로와 클릭·복사 단위로 쓴다.
개인 건강 기록, 인증 토큰, API 키는 공개 저장소에 기록하지 않는다. 실제 검증 결과만 보고한다.
작업을 마치면 docs/HANDOFF.md를 갱신한다.
예전 앱(v21)과 legacy/ 폴더는 2026-12-12 사용자 요청으로 삭제했다(필요하면 git 기록의 72679b2에서 찾는다).
