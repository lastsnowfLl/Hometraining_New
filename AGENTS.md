# 공통 AI 협업 규칙 (HT2 재제작, 2026-12-12부터)
역할: Claude — 총괄 PM·테크 리드(설계, 규격, 티켓, 통합, 코드 리뷰, GIF 조립, GitHub). Gemini — 운동 키프레임·GIF 화풍, 모바일 UI 화면과 컴포넌트(index.html, css/style.css, js/app.js, js/ui/). ChatGPT — 운동·루틴 JSON 데이터, 핵심 로직(js/core/), 데이터 정합성 검수. 사용자 — 산출물 전달, 실기기 테스트, 최종 승인.
기준 문서 우선순위: 작업 티켓(docs/tickets/) > 규격서(docs/ARCHITECTURE.md) > 디자인 가이드(docs/DESIGN.md) > 참고 자료.
화면과 로직은 규격서 5장 "모듈 연결 규격"의 함수로만 연결한다. 색·글꼴·크기는 css/tokens.css 변수만 쓴다.
데이터는 tools/validate.mjs 검사를 통과해야 통합한다.
동시에 같은 파일을 수정하지 않는다. 개인 건강 기록, 인증 토큰, API 키는 저장소에 넣지 않는다.
main 병합·배포는 사용자 승인 후에만 한다. 자동 AI 호출은 없고 사용자가 파일을 전달하는 반자동 방식이다.
