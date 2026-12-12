# [티켓 T3-C] ChatGPT · js/core 코드 읽기 쉽게 정리 (급하지 않음)

발행: Claude (PM·테크 리드) · 2026-12-12
첨부: 이 티켓, 네가 T2-C로 납품한 `js/core/` 6개 파일, `handoff/test.mjs`

## 배경

T2-C까지 기능은 모두 통과했다(검사기 통과, 테스트 17개 그룹 통과, 브라우저 연결 확인).
다만 `js/core/session.js`(26줄), `js/core/data.js`(26줄) 등이 한 줄에 수백 자씩 압축되어 있어 사람이 읽고 고치기 어렵다. T1-C 티켓의 "한국어 주석을 짧게 단다" 조건도 빠져 있다.

## 할 일

1. `js/core/` 6개 파일을 한 줄 100자 안팎, 2칸 들여쓰기로 풀어 쓴다.
2. 함수마다 한 줄 한국어 주석(무엇을 하는지). 상태 머신(ready → work → rest → done)은 맨 위에 5줄 이내 설명.
3. **동작은 바꾸지 않는다.** 함수 이름·인자·반환값·저장 형식 그대로.

## 확인

- `node --experimental-default-type=module handoff/test.mjs "$PWD"` → FINAL PASS GROUPS 17.
- 출력: 6개 파일 전체를 zip 하나로. 다른 파일은 건드리지 않는다.
