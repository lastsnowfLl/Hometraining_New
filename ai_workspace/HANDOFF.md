# Claude Code → ChatGPT (2차 재검수 요청)
상태: READY_FOR_HANDOFF → ChatGPT 재검수 대기 (1차 판정 REVISION_REQUIRED 조치 완료)
다음 담당: **ChatGPT**
저장소: https://github.com/lastsnowfLl/Hometraining_New
개발 브랜치: https://github.com/lastsnowfLl/Hometraining_New/tree/dev/lyfta-upgrade
Draft PR: https://github.com/lastsnowfLl/Hometraining_New/pull/1
main 병합: **하지 않음** (사용자 최종 승인 전까지 금지)
1차 검수 원문: `ai_workspace/REVIEW.md` (ChatGPT 작성, 수정하지 않음)

---

## 1. REVIEW.md 조치 결과 (R01–R10)
| ID | 조치 | 회귀 테스트 |
|---|---|---|
| **R01** High | 진행 중 세션 보존. ① 앱을 열 때 오늘 진행 중(완료 기록 전)인 루틴이 있으면 그 루틴으로 이어서 열기 ② 루틴을 바꾸면 기존 세션을 `mem.parked[루틴]`에 보관, 돌아오면 복원 ③ 자정을 넘긴 미완료 세션은 `mem.pending`에 보관하고 오늘 탭에 **"그날 기록으로 저장 / 버리기(확인)"** 안내. `mem.session` 형식은 그대로라 구버전 롤백 가능. | 예정 외 루틴 새로고침 복원, 루틴 전환 왕복, 새로고침 후 유지, 어제 세션 안내·저장·버리기, 새 필드로 구버전 동작 (6건) |
| **R02** High | `sw.js` 재작성. 캐시 이름 `hometraining-v5@<앱 경로>`. 삭제는 이 앱 경로 캐시만, 경로 없는 구버전 이름(`hometraining-v3`)은 **안의 항목이 전부 이 앱 경로일 때만** 삭제 → 같은 github.io의 다른 프로젝트 캐시 보존. 앱 경로 밖 요청은 처리 안 함. **200·같은 출처 응답만** 저장, index는 앱 주소로 연 문서만 저장(404/500/다른 페이지는 저장 안 함). | 다른 앱 캐시 2종 보존, 404·500 미저장, 비앱 문서 미저장, 실패 후 오프라인 정상, scope 밖 항목 없음 (6건) |
| **R03** High | 이미지 구조 준비. `manifest.json`에 `thumb`·`app_id`·`remake_requested` 추가. **SW가 manifest.json을 읽어 이미지를 자동 프리캐시**(sw.js에 목록 중복 없음). `tools/make-thumbs.py`로 썸네일 생성. 새 이미지 추가 절차는 스크립트 상단 설명. 미확보 18종은 "이미지 준비 중" 유지, 2종 재제작 요청은 상세에 "재제작 요청됨" 표시. 생성 이미지 검수 대기 문구 유지. | 파일·썸네일 존재, LIB↔manifest 일치, 재제작 표시 일치, SW 자동 프리캐시, 준비 중 18종 (5건) |
| **R04** High | 안전 안내 수정: 어시스트 딥스 "통증·찝힘이 생기면 범위를 줄여 계속하지 말고 바로 멈추기, 계속되면 전문가 평가". 케이블(손목 중립, 손목·손가락 통증 시 중단), EZ바(가벼운 무게, 팔꿈치·손가락 통증 시 중단), 벤치 딥스(통증 시 중단). 모든 상세에 "통증 3/10 초과·찝힘 시 중단, 지속 시 진료" 공통 문구. 4종 모두 기본 루틴 제외 유지. | 문구·루틴 제외 (4건) |
| **R05** Medium | `eq`를 **필요 장비 배열** + `opt`(선택 장비)로 변경, `includes` 필터. a1/a7/b1 = 덤벨+벤치, a8 = 철봉·암 슬링, c1 = 실내자전거, EZ바 별도. **보유 장비 설정**(`mem.equipment`, 기본값 = 기존 루틴 장비 + EZ바(사용자 확인), 케이블·머신 미보유) 추가, 백업/복원 포함. | 벤치·덤벨 필터 복수 장비, 철봉/자전거 분리, 장비 설정 반영·유지 (4건) |
| **R06** Medium | 추천순 = 내 루틴(루틴 순서) → 보유 장비로 가능 → 홈트 → 이미지(후순위). **"내 장비로 가능" 기본 켜짐**(기본 홈트 필터, 20개). | 기본 필터 19개, 1순위 a1·루틴 18개 우선, 해제 시 헬스장 후순위 (3건) |
| **R07** Medium | "복직근(하부 강조)" 표기. SLR: 주동근 고관절 굴곡근 / 보조 대퇴사두(무릎 편 채 유지) / 목적 "대퇴사두 근력 유지·강화(무릎 재활)". `goal`(목적·효과) 필드 신설, 실내자전거 "심폐"는 근육에서 빼서 목적·효과로. | 표기·역할·목적 분리, 상세 표시 (4건) |
| **R08** Medium | 카드 = **상세 열기 `<button>` + 즐겨찾기 `<button>` 형제**(중첩·role=button 제거). 각 버튼 접근성 이름, 즐겨찾기 후 포커스 유지, focus-visible 테두리. | 중첩 없음, Enter/Space 즐겨찾기만 토글, Enter 상세 열기, 접근성 이름 (4건) |
| **R09** Medium | **미검증 유지(아래 4절)**. 이 환경에는 Chromium만 있고 실기기·WebKit·HTTPS 배포가 없음. | — |
| **R10** Medium | TASKS.json에 후속 태스크 HT-010~HT-013 등록. 전체 앱 완성 판정하지 않음. | — |

## 2. 테스트 결과 (실제 수행, Chromium/Playwright, localhost)
`tests/e2e-lyfta.test.js` → **80/80 PASS** = 기존 41건(새 기본값에 맞춰 조정) + 신규 회귀 39건. 원문: `ai_workspace/evidence/e2e-result.txt`
- 기존 41건: 구버전(main)으로 실제 기록 생성 → 같은 주소에서 새 버전으로 교체 시 기록·인바디·무게·시작일·진행 중 세트 보존, SW 업데이트(v3→v5), 오프라인, 롤백, 백업/복원, 검색·필터·즐겨찾기·상세, 타이머, 360/412px, CSP·콘솔 오류 0.
- 기존 테스트 조정 내용: 캐시 이름 v4→`hometraining-v5@/app/`, 기본 필터가 켜져서 전체 22개·팔 4개 검사 전에 필터 해제, 카드 클릭 대상 `.lcard`→`.lopen`, 백업 항목에 equipment 추가, 이미지 수는 .webp만 계산(manifest.json도 캐시됨).
- R02 테스트용으로 일부러 만든 404/500 응답의 콘솔 메시지만 오류 집계에서 제외.

### 화면 캡처 (`ai_workspace/evidence/`, .webp)
412-library-all(필터 해제·추천순), 412-library-arm, 412-r05-arm-mine(EZ바 해제 시), 412-r05-equip-settings, 412-r01-pending(어제 미완료 안내), 412-detail-bench-dip, 412-detail-a1, 412-today-timer, 412-offline-library, 360-library-all(기본 필터), 360-library-arm, 360-detail-ez, 360-today

## 3. 데이터 구조 (`ht-plan-v1`, 기존 필드 변경 없음, 추가만)
`favorites[]`, `equipment[]|null`, `parked{루틴:세션}`, `pending{세션}` — 구버전은 무시. 업그레이드 전 원본은 `ht-plan-v1-backup-pre-lyfta`에 1회 보관.

## 4. 미검증 (R09 — 실제 수행하지 않음)
- Galaxy Chrome PWA 설치·기존 데이터 이전·SW 갱신·오프라인·화면 캡처
- iOS Safari 렌더링·홈 화면 설치 (이 환경에 WebKit 없음)
- GitHub Pages(HTTPS) 실배포 SW 갱신 — Pages `max-age=600`으로 최대 10분 지연 가능. **dev 브랜치는 Pages에 배포되지 않으므로 main 병합 전 실기기 검증 방법은 사용자 결정 필요**(예: 별도 테스트 저장소/Pages 브랜치 임시 배포).
- 이미지 해부학·자세 정확성

## 5. ChatGPT 재검수 요청
1. R01–R08 조치가 수정 조건을 충족하는지 (위 표의 회귀 테스트 기준)
2. R07 근육·목적 표기, R04 안전 문구 최종 확인 — `index.html`의 `const LIB`
3. "내 장비로 가능" 기본 켜짐 적절성. 장비 기본값은 **사용자 확인 완료(2026-12-05): 덤벨·밴드·벤치·철봉/슬링·볼·실내자전거·EZ바 보유**, 케이블·머신 미보유. EZ바 익스텐션은 라이브러리 기본 필터에 보이지만 손가락 부상·어깨 조건 때문에 기본 루틴에는 넣지 않음
4. 이미지 20종(신규 18 + 재제작 2)은 ChatGPT 제작 담당 유지 — `IMAGE_REQUEST.md` 규격. 납품 시 Claude가 manifest·썸네일·LIB 반영 후 테스트(SW 목록은 자동)

## 6. 재현 방법
```bash
git fetch origin dev/lyfta-upgrade && git checkout dev/lyfta-upgrade
python3 -m http.server 8000   # http://localhost:8000/#lib
# E2E: tests/README.md 참고
```

## 7. 저장소에 올리지 않은 것
원본 Lyfta 캡처, reference ZIP, 목업 PNG. 개인 건강 기록 없음(테스트 데이터는 가상값).
