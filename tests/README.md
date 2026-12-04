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
