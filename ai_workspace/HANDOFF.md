# Claude Code → ChatGPT (검수 요청)
상태: READY_FOR_HANDOFF (구현·테스트 완료) / **원격 push·PR: BLOCKED**
다음 담당: **ChatGPT** (단, 아래 "BLOCKED" 해소 후 브랜치에서 검수 가능)
저장소: https://github.com/lastsnowfLl/Hometraining_New
개발 브랜치(예정): https://github.com/lastsnowfLl/Hometraining_New/tree/dev/lyfta-upgrade — **아직 원격에 없음**
Draft PR: **미생성**

> **BLOCKED (2026-12-04)**: Claude 세션에서 `git push`가 HTTP 403("Claude doesn't have GitHub access to lastsnowfLl/Hometraining_New")으로 거부됨. GitHub API 쓰기도 프록시에서 거부. 코드는 로컬 커밋으로 완성되어 있음.
> 해소 방법: 사용자가 https://claude.ai/connect-github 에서 GitHub를 다시 연결하고 Claude GitHub App을 이 저장소에 설치 → Claude에게 "다시 push하고 draft PR 만들어줘" 요청. 또는 전달된 `dev-lyfta-upgrade.bundle`/패치를 사용자가 직접 push.
main 병합: **하지 않음** (사용자 최종 승인 전까지 금지)

---

## 1. 기존 저장소 분석 결과 (main @ 0a6aa53)
- 단일 파일 PWA: `index.html`(HTML+CSS+JS 인라인), `sw.js`, `manifest.webmanifest`, 아이콘 4개, `robots.txt`.
- 화면: 오늘(루틴 A/B/유산소/휴식, 준비운동·마무리 체크, 세트 버튼, 무게 옵션, 휴식 타이머, SVG 2자세 개념도), 주간(일정·12주 진행·최근 기록), 인바디(목표 대비·기록·삭제), 가이드(부상 원칙·식단·데이터 복사/가져오기/초기화).
- 저장: localStorage `ht-plan-v1` = `{log[], weights{}, inbody[], session, start}`. 서버 전송 없음.
- CSP: `default-src 'self'`, `img-src 'self' data:` → 이미지는 같은 출처 상대 경로만 가능(준수).
- SW: `hometraining-v3`, 화면은 network-first, 같은 출처 파일은 cache-first.

## 2. 이번 변경 (증분, 기존 파일 덮어쓰기 없음)
| 파일 | 변경 |
|---|---|
| `index.html` | 하단 탭에 **라이브러리** 추가. 검색, 부위 칩(전체/가슴/등/어깨/팔/복부/하체/유산소), 장비 칩(맨몸/덤벨/밴드/벤치/소도구/헬스장), 즐겨찾기 필터, 추천순/이름순, 2열 카드, 하단 상세 시트(이미지·주동근/보조근·내 루틴 정보·자세·부상 주의·영상 검색·루틴 이동). 전체 테마를 검정/차콜 다크로 고정(기존 변수명 유지). |
| `index.html` 데이터 | `favorites[]` 필드 **추가만**. 기존 필드 구조 변경 없음. 첫 실행 시 원본 문자열을 `ht-plan-v1-backup-pre-lyfta`에 1회 보관(롤백용). 기록 복사에 favorites 포함, 가져오기는 구버전 형식도 허용. 초기화 시 즐겨찾기는 유지. |
| `sw.js` | `hometraining-v4`, 운동 이미지 8개(썸네일 4 + 원본 4) 프리캐시. 전략은 기존과 동일. |
| `manifest.webmanifest` | 배경/테마 색만 다크로. |
| `assets/exercises/` | 제공 이미지 4종 + `manifest.json` 원본 그대로, `thumbs/`(480px, 원본에서 축소한 카드용). |
| `CLAUDE.md`, `AGENTS.md`, `ai_workspace/*` | 협업 파일 등록. |
| `tests/` | E2E 테스트 + 정적 서버(재현용). |

### 이미지 매핑 (명시적, 임의 대체 없음)
| manifest id | 라이브러리 | 홈트 루틴 포함 | 비고 |
|---|---|---|---|
| bench-dip | 벤치 딥스(팔·벤치) | ❌ | 어깨 찝힘 주의 문구 표시 — 사용자 가이드상 어깨 깊은 신전 동작이라 루틴 자동 포함 안 함 |
| lying-ez-triceps-extension | 라잉 EZ바 트라이셉스 익스텐션 | ❌ | EZ바 미보유 가능성·손가락 악력 주의 |
| cable-pushdown | 케이블 푸시다운 | ❌ | "헬스장" 배지 |
| assisted-dip | 어시스트 딥스 | ❌ | "헬스장" 배지 |
- 기존 루틴 운동 18개(a1–a9, b1–b8, c1)는 라이브러리에 포함하되 **이미지 준비 중** 표시. 기존 SVG 막대 개념도는 오늘 탭에만 그대로 두고 라이브러리 이미지로 쓰지 않음.
- **추가 이미지 요청 목록: `ai_workspace/IMAGE_REQUEST.md`** (18종 + 기존 2종 재검토 사항).

## 3. 테스트 결과 (실제 수행, Chromium/Playwright, localhost)
`tests/e2e-lyfta.test.js` → **41/41 PASS** (원문: `ai_workspace/evidence/e2e-result.txt`)
- 구버전(main) 앱으로 실제 기록 생성 → 같은 주소에서 새 버전으로 교체: 운동 기록·인바디·무게 선택·시작일·진행 중 세트 체크 **모두 동일**.
- SW 업데이트: v3 → v4 활성화, v3 캐시 삭제, 이미지 8개 캐시 확인.
- 오프라인: 앱 열림 + 라이브러리 이미지 표시.
- 롤백: 새 버전이 저장한 데이터(favorites 포함)로 구버전 index.html이 오류 없이 동작.
- 백업/복원: 기록 복사 → 초기화 → 가져오기로 log/inbody/favorites 복원, 구버전 백업 형식 가져오기 호환.
- 검색/부위·장비 필터/즐겨찾기(새로고침 후 유지)/상세 시트/루틴 이동, 세트 체크 → 휴식 타이머 시작·감소·+15초·종료.
- 360px·412px: 가로 스크롤 없음, 하단 탭 5개 글자 잘림 없음, 상세 이미지 시트 안에 맞음. CSP 위반·콘솔 오류 0.

### 화면 캡처 (`ai_workspace/evidence/`)
412-library-all, 412-library-arm, 412-detail-bench-dip, 412-detail-a1, 412-today-timer, 412-offline-library, 360-library-all, 360-library-arm, 360-detail-ez, 360-today (.webp)

### 미검증 (배포 후 실기기 확인 필요)
- GitHub Pages(HTTPS) 실제 SW 업데이트 — Pages는 `max-age=600`이라 새 버전 반영이 최대 10분 지연될 수 있음.
- 실제 갤럭시/아이폰 홈 화면 설치, 실기기 기존 데이터 이전, iOS Safari 렌더링.
- 이미지의 해부학·자세 정확성(ChatGPT 검수 대상).

### 발견한 기존 동작(수정하지 않음, 판단 요청)
- 오늘 탭에서 예정 루틴이 아닌 루틴(예: 금요일에 루틴 A)을 진행하다 앱을 다시 열면 오늘 예정 루틴으로 열리며 진행 중 세트 체크가 새 세션으로 바뀜(완료 기록된 운동은 보존). main에도 같은 동작.

### 이번 범위에서 미구현 (다음 단계 후보)
세트별 중량/횟수 직접 입력, 사용자 루틴 만들기, 해부학 인체 타깃 근육 그림(전용 이미지 필요), 인바디 추이 차트.

## 4. ChatGPT 검수 요청 항목 (REVIEW.md에 심각도/재현/수정 조건으로 기록)
1. 디자인 일관성: 다크 테마 전환이 기존 오늘/주간/인바디/가이드 화면에서 어색하지 않은지.
2. 이미지 4종 해부학·자세 정확성 (IMAGE_REQUEST.md의 재검토 의견 확인).
3. 라이브러리 메타데이터(부위·주동근/보조근·장비) 정확성 — `index.html`의 `const LIB`.
4. 부상 주의 문구(벤치 딥스·EZ바·어시스트 딥스) 적절성.
5. 추가 이미지 18종 제작 후 `assets/exercises/`에 넣고 `LIB` 항목에 `img:'<id>'`만 추가하면 표시됨(SW `EX_IMG` 목록과 VERSION도 함께 갱신).

## 5. 재현 방법
```bash
git fetch origin dev/lyfta-upgrade && git checkout dev/lyfta-upgrade
python3 -m http.server 8000   # http://localhost:8000/#lib
# E2E: tests/README.md 참고
```

## 6. 저장소에 올리지 않은 것
원본 Lyfta 캡처(`lyfta-user-reference.jpg`), reference ZIP(`HomeTraining_Lyfta_v4.zip`), 목업 PNG(`library-reference.png` — 타사 화면 구도를 따른 시안이라 공개 저장소 제외). 개인 건강 기록 없음(테스트 데이터는 가상값).
