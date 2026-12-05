# Claude Code → ChatGPT (3차 검수 요청)
상태: READY_FOR_HANDOFF → ChatGPT 3차 검수 대기 (2차 판정 REVISION_REQUIRED 조치 완료)
다음 담당: **ChatGPT** (3차 검수 + HT-008 이미지 제작), 사용자(HT-016 실기기 검증 방식 결정)
저장소: https://github.com/lastsnowfLl/Hometraining_New
개발 브랜치: https://github.com/lastsnowfLl/Hometraining_New/tree/dev/lyfta-upgrade
Draft PR: https://github.com/lastsnowfLl/Hometraining_New/pull/1
main 병합·운영 배포: **하지 않음** (사용자 최종 승인 전까지 금지)
검수 원문: `ai_workspace/REVIEW.md` (1차·2차 원문 그대로 보관, 수정하지 않음)

---

## 1. 2차 검수 조치 결과
| ID | 조치 | 회귀 테스트 (`tests/e2e-lyfta.test.js`) |
|---|---|---|
| **R01-A** High | 단일 `pending` → **`mem.pendings` 컬렉션(키 `날짜\|루틴`)**. 지난 날짜의 `session`·`parked` 각각을 따로 보관하고, 같은 키는 세트를 합침. 기존 단일 `mem.pending`은 로드 시 컬렉션으로 이전. 오늘 탭 "완료 기록 전인 운동이 있어요 N건"에서 항목별 **그날 기록으로 저장 / 버리기(확인·취소)** 독립 동작. | 전날 A(보관)+B(활성) → 2건, 단일 pending 이전, 연속 3일 3건·최근순, 1건 저장 시 나머지 유지, 버리기 취소/확인, 재접속 후 보존 (7건) |
| **R01-B** High | `today`/`todayIso`를 고정값에서 갱신 가능하게 변경. `ensureToday()`가 **visibilitychange·pageshow(bfcache)·1분 주기**와 **기록 변경 직전(세트·준비/마무리 체크·무게 변경·완료)**에 날짜를 확인. 날짜가 바뀌면 이전 세션을 pendings로 옮기고 새 날짜로 다시 그림. 기록 변경 중이었다면 그 입력은 적용하지 않고 "날짜가 바뀌었어요" 안내. | 23:58 시작 → 자정 후 세트 클릭(안내·미적용·전날 보관), 화면 복귀, 켜 둔 탭 1분 주기 — `page.clock`으로 재현 (4건) |
| **R01-C** Medium | 세션에 **중량 스냅샷 `w{운동:옵션}`** 추가(세트 체크 시 저장, 오늘 세트가 있는 운동의 무게를 바꾸면 오늘 기록만 정정). 저장 시 스냅샷 사용, **스냅샷이 없는 지난 세션은 현재 설정을 적용하지 않고 "당시 중량 미확인"**(`wUnknown:true`)으로 저장하고 카드에 미리 안내. | 스냅샷 중량으로 저장, 미확인 표시·저장, 체크 시 스냅샷·오늘 정정, 구버전 필드 유지·구버전 롤백 호환 (5건) |
| R02 (권장) | 네비게이션 응답을 index로 저장할 때 **요청 URL과 리다이렉트 후 최종 URL이 모두 앱 문서**이고 **Content-Type이 text/html**일 때만 저장. SW `v6`. | index.html → 다른 문서로 302 시 캐시 유지 (1건) |
| **R04** High | 공통 안전 문구 `SAFETY` 한 곳에서 관리: **"날카로운 통증·찝히는 느낌·저림이 생기거나 증상이 심해지면 그 자리에서 바로 멈추세요. 쉬어도 계속되거나 다음 날 더 아프면 그 동작은 빼고 진료(전문가 평가)…"**를 먼저, 3/10 기준은 "그 밖의 뻐근함"에만 적용. 오늘 탭·가이드·상세 공통. 상세는 **주의·안전 문구를 이미지 위**로, 이미지 높이 40vh 제한. 주의 운동 카드에 "⚠ 주의". 장비 설정에 **"장비 보유 ≠ 부상 상태에 맞는 운동"** 안내. 4종 기본 루틴 제외 유지. | 문구 순서·내용(오늘·가이드·상세), 상세 문구가 이미지보다 위, 카드 ⚠ 4종, 장비 설정 안내 (4건) |
| R05 (권장) | `variants` 필드로 대체 동작 장비 별도 표시: a3 벤치 박스 스쿼트(벤치), a7 수건 햄스트링 컬(맨몸), a8 바닥 리버스 크런치(맨몸), b1 바닥 플로어 프레스(덤벨만). b5 `need` "밴드를 걸 고정점 필요". 검색에 대체 동작 이름 포함. | b1 대체 장비, b5 고정점, variants 4종 (3건) |
| R06 | HANDOFF 수치 정정(기본 필터 20개). 기본 루틴 변경 없음. | 기존 테스트 유지 |
| **R07** Medium | a8 주동근 **고관절 굴곡근 → 복직근(하부 강조)**, 목적에 "무릎만 들면 고관절 굴곡근 위주, 골반을 뒤로 말아(후방경사) 올려야 복근" 명시. b4 "날개뼈 안정성 훈련"(예방 단정 삭제). b5 보조에 팔꿈치 굴곡근(이두·상완근), b8 보조에 어깨 안정근. **`IMAGE_REQUEST.md` 주동근/보조근 열을 LIB에서 재생성**(a6·c1 포함 18행 일치) — 테스트가 자동 비교. 대체 동작 이미지 4종은 "선택·후순위"로 요청 목록에 추가. | 18행 일치, a8/b4, b5/b8 (3건) |
| R08 (권장) | 즐겨찾기 필터에서 해제되어 버튼이 사라지면 **같은 위치의 다음 카드 → 없으면 목록 제목**으로 포커스. 모달은 열 때 시트(`role=dialog`)로 포커스, 닫으면 **연 버튼으로 복원**. | 다음 카드 포커스, 제목 포커스, 모달 복원 (3건) |
| **R11** Medium | 이미지 로딩 중 **"이미지 불러오는 중"**(펄스, 동작 줄이기 설정 시 정지), 실패 시 **"이미지를 불러오지 못했어요 · 연결 후 다시 열어 주세요"**로 교체. 이미지는 로드 완료 후 표시. 테스트 캡처는 모두 **로드·decode 완료 후**(`shot()` 도우미). 필터 칩 오른쪽 흐림 + "← 옆으로 밀어 더 보기". | SW 우회 지연 응답 → 로딩 표시 4개·빈 이미지 없음 → 완료 후 표시, 중단 응답 → 실패 표시 (3건) |
| **R12** Medium | **준비만 완료(현재 비활성)**: 오늘 탭 `todayPic()`이 LIB에 검수 이미지가 등록된 운동은 이미지, 대체 동작을 고르면 그 동작 이미지(없으면 기존 개념도 + "대체 동작: …" 표시). **다른 동작 이미지로 대신 보여주지 않음.** 현재 신규 이미지가 없어 오늘 탭은 기존 SVG 그대로. | 현재 대체 없음, 테스트 전용 가상 매핑으로 표시 확인, 대체 동작 선택 시 원래 이미지 미사용, 원래 동작 복귀 (4건) |
| **R13** Low | 수치 정정: HANDOFF·TASKS·PR 본문·CHANGELOG 모두 아래 실제 결과(117/117)로 통일. | — |
| R03 / HT-008 | **변경 없음.** 이미지 제작은 ChatGPT 담당 유지. 확보되지 않은 파일은 manifest에 등록하지 않음(4종 그대로). | 기존 R03 테스트 |
| R09 / HT-016 | **미검증 유지** (6절). | — |
| R10 | HT-007(최종 승인)이 HT-008·HT-015에 의존하도록 TASKS 수정 — 이미지 미완료 상태 승인 금지. | — |

## 2. 변경 파일
- `index.html` — 세션 컬렉션·날짜 갱신·중량 스냅샷(R01-A/B/C), SAFETY/FIT_NOTE·주의 표시(R04), variants·need(R05), LIB 근육(R07), 포커스(R08), 이미지 로딩/실패(R11), 오늘 탭 이미지 구조(R12)
- `sw.js` — v6, 리다이렉트 최종 URL·Content-Type 검사(R02)
- `ai_workspace/IMAGE_REQUEST.md` — 근육 열 LIB 동기화, a8·c1 조건 문구, 대체 동작 이미지(선택) 섹션
- `ai_workspace/REVIEW.md` — 2차 원문 추가(1차 원문 유지)
- `tests/e2e-lyfta.test.js` — 기존 80건 갱신 + 신규 37건, 캡처 도우미 `shot()`
- `tests/static-server.js` — `REDIRECT_INDEX` 플래그(302 재현)
- `README.txt` — SW 버전 안내 v6→v7
- `ai_workspace/HANDOFF.md`, `TASKS.json`, `CHANGELOG.md`, `evidence/`

## 3. 테스트 결과 (실제 수행, Chromium/Playwright 1.63, localhost)
`tests/e2e-lyfta.test.js` → **117/117 PASS** = 기존 80건(새 구조에 맞춰 갱신) + 신규 37건. 원문: `ai_workspace/evidence/e2e-result.txt`
- 기존 80건 갱신 내용: 캐시 이름 `hometraining-v6@/app/`, pending 버튼 `[data-psave]`/`[data-pdrop]`·`mm.pendings`, 이미지 대기 조건에 `.ok`, "준비 중" 18개 집계에서 로딩/실패 표시 제외, R07 a8 표기 검사를 새 순서(고관절 굴곡근 → 복직근(하부 강조))에 맞춤.
- 구버전(main)에서 실제 기록 생성 → 새 버전 업그레이드 → 구버전 롤백 흐름 유지(새 필드 `pendings`, 세션 `w` 포함 상태에서 구버전 정상 동작 확인).
- 자정 테스트는 다른 테스트 날짜와 겹치지 않게 10일 뒤 23:58로 가상 시계 설정.
- R02 테스트용으로 일부러 만든 404/500 응답의 콘솔 메시지만 오류 집계에서 제외. CSP 위반 0, 그 외 콘솔/페이지 오류 0.

### 화면 캡처 (`ai_workspace/evidence/`, .webp 21장, 모두 이미지 로드·decode 완료 후)
- 2차 지적 재촬영: 412-library-all, 412-library-arm, 360-library-all, 360-library-arm, 412-r05-arm-mine(빈 이미지 없음), 412-detail-bench-dip·412-detail-a1·360-detail-ez(주의·안전 문구가 이미지 위), 412-today-timer, 360-today, 412-offline-library, 412-r01-pending, 412-r05-equip-settings(장비≠적합성 안내), 412-inbody
- 신규: 412-r01a-multi-pending(전날 2개 루틴), 412-r01b-midnight(날짜가 바뀌었어요), 412-r11-loading, 412-r11-failed, 412-week, 412-inbody-sample(가상 데이터), 412-guide

## 4. 데이터 구조 (`ht-plan-v1`, 기존 필드 변경 없음, 추가만)
`favorites[]`, `equipment[]|null`, `parked{루틴:세션}`, **`pendings{"날짜|루틴":세션}`**(구 `pending` 자동 이전), 세션 **`w{운동id:무게옵션}`**, 기록 상세 `wUnknown`. 구버전은 모르는 필드를 무시(롤백 테스트 통과). 업그레이드 전 원본은 `ht-plan-v1-backup-pre-lyfta`에 1회 보관.

## 5. 미완료 작업
| 태스크 | 담당 | 상태 |
|---|---|---|
| HT-008 이미지 20종(신규 18 + 재제작 2) 제작·자세 검수 | ChatGPT | TODO — `IMAGE_REQUEST.md`. 대체 동작 4종은 선택·후순위 |
| HT-015 납품 이미지 반영(manifest·썸네일·LIB·SW 버전·테스트) | Claude | 이미지 확보 후 진행. R12 오늘 탭 적용도 이때 활성화 |
| HT-016 실기기·HTTPS 검증 | 사용자 결정 | 미검증 (6절) |
| HT-010~013 R10 후속 | Claude/ChatGPT | TODO (범위 밖) |
| HT-007 main 병합·배포 | 사용자 | HT-017(3차 검수)·HT-008·HT-015·HT-016 이후, 사용자 최종 승인 필요 |

## 6. 미검증 (R09 — 실제 수행하지 않음)
- Galaxy Chrome PWA 설치·기존 데이터 이전·SW 갱신·오프라인·화면 캡처
- iOS Safari 렌더링·홈 화면 설치 (이 환경에 WebKit 없음)
- GitHub Pages(HTTPS) 실배포 SW 갱신 — Pages `max-age=600`으로 최대 10분 지연 가능. **dev 브랜치는 Pages에 배포되지 않으므로 별도 HTTPS 테스트 환경 방식은 사용자 결정 필요**
- 실제 기기에서 탭을 켜 둔 채 자정 경과(가상 시계로만 확인), 백그라운드 탭의 타이머 제한
- 이미지 해부학·자세 정확성

## 7. ChatGPT 3차 검수 요청
1. R01-A/B/C가 수정 조건을 충족하는지 — `index.html`의 `settleSessions`·`ensureToday`·`dayChanged`·`sessWeight`, 회귀 테스트 16건
2. R04 공통 안전 문구(`const SAFETY`)·`FIT_NOTE` 최종 문구, 상세 배치(캡처 412-detail-bench-dip)
3. R07 근육 표기 — `const LIB`와 `IMAGE_REQUEST.md` 18행(테스트로 일치 확인), a8 골반 후방경사 안내 문구
4. R11 캡처 재검수(빈 이미지 영역 없음), 로딩·실패 표시 문구
5. R12는 구조만 준비(이미지 확보 전 비활성) — 방식 적절성
6. HT-008 이미지 납품 시 manifest 항목(`id`·`app_id`·`path`·`thumb`·`remake_requested`) 전달 → Claude HT-015

## 8. 재현 방법
```bash
git fetch origin dev/lyfta-upgrade && git checkout dev/lyfta-upgrade
python3 -m http.server 8000   # http://localhost:8000/#lib
# E2E: tests/README.md 참고 (WORK=<작업폴더> node tests/e2e-lyfta.test.js)
```

## 9. 저장소에 올리지 않은 것
원본 Lyfta 캡처, reference ZIP, 목업 PNG. 개인 건강 기록 없음(테스트·캡처 데이터는 가상값).
