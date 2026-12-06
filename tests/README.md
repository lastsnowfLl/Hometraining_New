# E2E 테스트 (라이브러리 업그레이드)

구버전(main)으로 실제 기록을 만든 뒤 **같은 주소**에서 새 버전으로 바꿔 데이터 보존·SW 업데이트·라이브러리·오프라인·롤백을 확인합니다.

```bash
export WORK=/tmp/ht-e2e
git worktree add --detach $WORK/old origin/main      # 구버전
mkdir -p $WORK/srv && ln -sfn $WORK/old $WORK/srv/app
node tests/static-server.js $WORK/srv &               # http://127.0.0.1:8765 (Cache-Control: no-cache)
node tests/e2e-lyfta.test.js                          # Playwright(Chromium) 필요
```

캡처는 `$WORK/shots/`에 저장됩니다. 테스트 데이터는 가상의 값입니다.

- 테스트 서버 플래그: `$WORK/srv/FAIL_INDEX`(index.html 500), `$WORK/srv/REDIRECT_INDEX`(index.html → robots.txt 302) — 테스트가 직접 만들고 지움.
- 자정 경과(R01-B)는 Playwright `page.clock` 가상 시계, 이미지 지연/실패(R11)는 서비스워커를 끈 컨텍스트에서 `route`로 재현.
- 캡처는 `shot()`이 이미지 로드·decode 완료를 기다린 뒤 저장(로딩 상태 캡처 1장 제외).
- manifest 승인 조건(R15)은 `route`로 `assets/exercises/manifest.json`을 바꿔(검수 대기·재제작·미등록·503·Claude 승인만·임시·final_review approved) 오늘 탭 표시 여부를 검사. HT-024부터 오늘 탭은 ChatGPT 최종 승인 이미지만 표시(`FINAL_OK`, 앱 `imgFinal`과 같은 규칙).
- 이미지 규격은 테스트 안에서 `python3 tools/make-thumbs.py --check`를 실행해 함께 확인(교체·보정 6종은 흰 외곽·여백 경고 없음).
- 실패 증거(R18): R08 즐겨찾기 클릭 타임아웃 시 `$WORK/r08-diag-*.json`·`r08-fail-*.png`, 실패·예외 시 `$WORK/fail/`에 열린 페이지 캡처와 Playwright trace(`*-trace.zip`, `npx playwright show-trace`로 열기). 통과하면 trace는 저장하지 않음.
