# PR #1 품질 검수 — ChatGPT → Claude Code
- 검수일: 2026-12-05
- 대상: dev/lyfta-upgrade @ 3f2c56ba4a9c0145963e27c04d80f3bc7911fce1
- 판정: **REVISION_REQUIRED** / 다음 담당: Claude Code / main 병합 금지
- 근거: HANDOFF.md, IMAGE_REQUEST.md, index.html, sw.js, assets/exercises/manifest.json, ai_workspace/evidence/e2e-result.txt
- 범위: 정적 소스 및 기록된 테스트 결과 검토. 독립 E2E 재실행, PR 화면 캡처 확인, 실제 기기 검증은 미실시.

## 검수 결과 및 수정 조건
| ID | 심각도 | 발견 사항 / 재현 | 수정 및 승인 조건 |
|---|---|---|---|
| R01 | High | HANDOFF: 예정 외 루틴 진행 중 재접속 시 기존 세션 체크가 새 세션으로 바뀜. 금요일 루틴 A 일부 완료 후 새로고침. | 미완료 세션의 날짜·루틴·세트 상태 복원 또는 명시적 전환 확인. 회귀 테스트 추가. |
| R02 | High | sw.js: activate에서 현재 버전 외 모든 origin 캐시 삭제. GitHub Pages의 동일 origin 다른 프로젝트 캐시까지 삭제 가능. navigate 응답의 성공 여부 및 경로 확인 없이 index 캐시에 덮어씀. | 앱 전용 캐시 접두사/스코프만 삭제. 성공한 앱 문서만 캐시. 다른 앱 캐시 보존, 404/500 및 오프라인 회귀 테스트. |
| R03 | High | IMAGE_REQUEST: 22종 중 18종 이미지 누락, 기존 2종 자세/근육 수정 필요. | 실제 파일·썸네일·manifest·LIB·SW 목록 일치, 신규/수정 이미지 자세 및 근육 검수 후 승인. 생성 이미지 검수 대기 문구 유지. |
| R04 | High | index.html 527–528: 어시스트 딥스의 어깨 찝힘 시 깊게 내려가지 말라는 안내는 통증 중 운동 지속으로 오해 가능. | 통증/찝힘 발생 시 중단, 무통 범위 및 전문가 평가 안내, 기본 루틴 제외 유지. 케이블/EZ바도 손가락 통증 시 중단 안내. |
| R05 | Medium | index.html 500–529, 546: eq 단일 값. a1/a7/b1은 덤벨과 벤치 모두 필요하나 벤치 필터에서 누락. a8 철봉/암 슬링, c1 사이클이 소도구에 묶임. | equipment 배열과 includes 기반 필터, 표시 장비 복수 지원. EZ바 보유 여부는 사용자에게 확인 가능한 장비 설정으로 관리. |
| R06 | Medium | index.html 549: 추천순에서 이미지 보유가 루틴 여부보다 우선. 현재 헬스장 운동이 홈트 기본 루틴보다 상위. | 내 루틴/보유 장비 우선, 이미지 보유는 후순위. 기본 홈트 필터 제공. |
| R07 | Medium | index.html 508,516: 복직근 하부를 별도 근육처럼 표기. a6 SLR의 고관절 굴곡근은 실제 다리 들어올림의 주요 동력이고 대퇴사두는 무릎 신전 유지. | 복직근(하부 강조) 표기, SLR 목적과 역할 구분. c1 심폐는 운동 유형이지 근육이 아님: 별도 효과 필드. |
| R08 | Medium | index.html 566–574: role=button 카드에 즐겨찾기 button 중첩, 키다운 버블링으로 즐겨찾기 키보드 조작 시 상세 열릴 수 있음. | 카드 열기와 즐겨찾기를 별도 버튼으로 분리하거나 키 이벤트 대상 검사. 접근성 테스트 추가. |
| R09 | Medium | 실기기 및 HTTPS 배포 검증 없음. | Galaxy Chrome/PWA 및 iOS Safari에서 기존 데이터 이전, SW 갱신, 오프라인 및 화면 캡처 검증. 미검증이면 명시. |
| R10 | Medium | 사용자 요구 중 세트별 중량/횟수, 사용자 정의 루틴, 근육 인체 그림, 인바디 추이 차트 미구현 (HANDOFF 명시). | 후속 태스크로 분리, 완료 전 전체 앱 완성 판정 금지. |

## 이미지 4종 검토 (앞서 제작된 샘플 기준, PR 바이너리 동일성 및 실제 화면은 미검증)
- bench-dip: 전면 어깨/가슴 강조가 강함. 삼두 뒤쪽 중심으로 재제작, 깊은 어깨 신전 자세는 피하고 기본 루틴 제외 유지.
- lying-ez-triceps-extension: 락아웃만 보이면 프레스와 구분 어려움. 팔꿈치 굽혀 바를 이마 부근에 두고 상완 고정, 삼두 강조. 실제 운동 시 안전한 중량 및 통증 중단 안내.
- cable-pushdown: 기본 자세 식별 가능, 헬스장 배지 유지. 손목 중립 및 손가락 주의.
- assisted-dip: 기본 자세 식별 가능, 헬스장 배지 유지. 어깨 통증 시 중단 안내.

## 통과 근거 및 한계
- Claude 기록: 41/41 PASS, Chromium localhost. 기존 운동 기록/인바디/중량/시작일/세션, 백업 복원, 검색, 즐겨찾기, 오프라인 및 360/412px 일부 검증.
- 이 기록은 독립적인 재실행 결과가 아님. 실제 화면 디자인 일관성은 캡처 확인 전 보류.
- 기존 CSP 및 same-origin 이미지 구조 유지 확인. 앱 전체 보안 검증을 의미하지 않음.
- 실제 건강정보는 공개 저장소에 커밋 금지. main 병합은 사용자 승인 후.

## Claude 다음 작업
R01–R09 수정 및 테스트, R10 후속 태스크 등록. IMAGE_REQUEST.md의 18종 신규 + 2종 수정 파일은 실제 검수된 에셋만 반영하고 없는 파일은 준비 중으로 유지. HANDOFF.md와 TASKS.json에 실제 실행 결과/미검증 항목 기록. Draft PR #1 갱신 후 ChatGPT 재검수 요청.

---

# 2차 재검수 — 2026-12-05
- 대상: dev/lyfta-upgrade @ 537aa597cab73b59ab8317e94dceedc30c0c0d10 / Draft PR #1
- 판정: **REVISION_REQUIRED** / 다음 담당: Claude Code(코드 수정), ChatGPT(HT-008 이미지), 사용자(HT-016 실기기 검증 방식 결정)
- main 병합·배포 금지. 실제 건강 기록 커밋 금지.
- 직접 확인: PR HEAD/상태, HANDOFF, REVIEW 원문, IMAGE_REQUEST, TASKS, E2E 기록, index.html 관련 소스, sw.js, manifest 및 화면 캡처 13장.
- 기록 검토만: Claude Chromium/Playwright 80/80 PASS. 독립 E2E 실행, 실제 기기, HTTPS, 이미지 바이너리 해부학 전문가 검증은 미실시. PR 본문 및 TASKS HT-009의 79/79는 최신 기록 80/80과 불일치.

## 2차 판정표
| ID | 심각도 | 판정 / 재현 절차 | 수정·승인 조건 |
|---|---|---|---|
| R01 | High | 부분 충족. 같은 날 A/B 전환 및 단일 어제 세션 복원 테스트 기록 확인. 복수 이전 날짜 세션은 R01-A 참조. | R01-A/B/C 수정 및 회귀 테스트. |
| R01-A | High | index.html 647–654: 전날 A와 B 각각 체크 후 완료 기록 없이 B 활성 상태로 다음 날 재접속. parked A와 session B가 단일 pending에 충돌. 여러 날짜도 동일 위험. | 날짜+루틴 키의 pending 컬렉션, 기존 단일 객체 마이그레이션, 각 항목 저장/폐기/취소 독립 동작, 재접속 보존. 2개 이상 루틴 및 연속 3일 테스트. |
| R01-B | High | 632–633: today/todayIso는 로드 시 고정. 자정 전 앱을 열고 자정 후 체크 또는 완료하면 이전 날짜 사용 가능. | visibilitychange/pageshow 및 기록 변경 직전 날짜 갱신, 이전 세션 정리 및 새 날짜 생성. 열린 탭 자정 경과 테스트. |
| R01-C | Medium | 667–670: 이전 날짜 pending 저장 전 해당 운동 중량을 바꾸면 summarize가 현재 mem.weights 참조. | 세션별 중량 스냅샷 또는 실제 당시 중량 미확인 표시. 과거 기록에 현재 설정을 묵시적으로 적용 금지. HT-010 연계. |
| R02 | High | 조건 충족(정적/기록). scope별 캐시와 200 basic 응답 저장, 기존 캐시 경로 검사, 404/500/다른 앱 테스트 기록 확인. | 실배포 검증 R09 유지. 추가 방어로 redirect 최종 URL 및 문서 Content-Type 검증 권장. |
| R03 | High | 부분 충족. manifest 4개 및 thumb/app_id/remake_requested, SW 자동 목록, 18개 준비 중 확인. 이미지 20개 미납. | 실제 파일만 추가; 1122×1402 RGBA WebP, 썸네일, LIB, manifest, SW 버전 및 오프라인 테스트. 자세/근육 검수 전 승인 금지. |
| R04 | High | 부분 충족. 4종 개별 경고 개선. 공통 문구 및 오늘 탭은 3/10 기준만으로 통증 지속을 허용하는 듯 해석될 여지. | 날카로운 통증·찝힘·저림·증상 악화 시 즉시 중단, 지속 시 평가. 기본 루틴 제외 유지. 장비 보유와 적합성 구분. |
| R05 | Medium | 조건 충족. eq 배열/opt, owned 설정, 7종 기본값 사용자 확인과 일치. a1/a7/b1 복수 장비 테스트 기록. | 변형 운동(a3 박스 스쿼트, a7 수건 햄컬, b1 플로어 프레스, a8 리버스 크런치)의 장비 조건은 별도 옵션으로 명시 권장. b5 고정점 필요 표시. |
| R06 | Medium | 조건 충족. mine=true, 내 루틴/보유 장비 우선. 기본 20개, 팔 2개(EZ바 포함). | HANDOFF 표의 19개 문구 정정; 기본 루틴에 EZ바/딥스 추가 금지. |
| R07 | Medium | 부분 충족. SLR 고관절 굴곡근/대퇴사두 역할, 복직근 하부 강조, c1 심폐 목적 분리. | IMAGE_REQUEST의 a6/c1 주동근을 LIB와 일치시키기. a8 골반 후방경사 없는 단순 무릎 들기는 고관절 굴곡근 강조; 그림/문구 일치. b5 팔꿈치 굴곡근 보조, b8 어깨 안정근 보조 고려. b4 예방 효과 단정 대신 안정성 훈련. |
| R08 | Medium | 조건 충족. 상세/즐겨찾기 형제 버튼, 이름, pressed, 포커스 유지 및 Enter/Space 기록. | 즐겨찾기 필터에서 제거되어 버튼 사라지는 경우 대체 포커스, 모달 닫힘 포커스 복원 권장. |
| R09 | Medium | 미검증. localhost Chromium 기록뿐. | 사용자 승인 범위의 별도 HTTPS 테스트 환경, 가상 데이터, Galaxy Chrome/PWA·iOS Safari, 업데이트/오프라인 검증. 운영 배포 금지. |
| R10 | Medium | 등록 완료: HT-010 중량/횟수, HT-011 사용자 루틴, HT-012 근육 그림, HT-013 인바디 차트. | 별도 후속 범위 유지. HT-007 최종 승인 의존성에 HT-008/015 포함 또는 이미지 미완료 승인 금지 명시. |
| R11 | Medium | 캡처 360-library-arm, 412-library-arm, 412-r05-arm-mine 일부 빈 이미지 영역. 412-offline-library는 4종 보임. | 이미지 decode/로드 완료 이후 캡처, 느린 네트워크/실패 시 명시적 placeholder. |
| R12 | Medium | 360-today/412-today-timer 등 실제 운동 화면 기존 막대 SVG 유지, 상세 이미지가 세로 공간 과다 차지. | 신규 검수 에셋 확보 후 오늘 탭에도 적용(변형 운동 구분), 자세/주의 문구 접근성 개선. 가로 필터 스크롤 안내. |
| R13 | Low | PR 본문·TASKS HT-009 79/79와 E2E 80/80 불일치, HANDOFF R06 19/20 불일치. | 증거와 문서 수치 일치. |

## 화면 검수(직접 열어 본 13장)
360-detail-ez, 360-library-all, 360-library-arm, 360-today, 412-detail-a1, 412-detail-bench-dip, 412-library-all, 412-library-arm, 412-offline-library, 412-r01-pending, 412-r05-arm-mine, 412-r05-equip-settings, 412-today-timer. 다크 테마·2열·하단 탭·장비 모달·pending 안내 양호. 주간/인바디/가이드 캡처는 없음. 일부 이미지 빈 영역, 상세 안전 문구 아래쪽, 오늘 탭 SVG 유지. 기존 벤치 딥스/라잉 EZ바 재제작 필요 유지.

## 장비/안전 승인 범위
DEFAULT_EQUIP의 db,band,bench,bar,ball,bike,ezbar는 사용자 확인과 일치. cable/machine 제외 적절. EZ바 익스텐션은 라이브러리 표시만, 기본 루틴 제외 유지. 운동 카드의 주의 표시 권장. 기구 보유는 의학적 적합성 판정이 아님.

## 다음 작업
Claude: R01-A/B 우선, R01-C 및 R04/R07/R11/R13 수정, 신규 회귀 테스트, HANDOFF/TASKS 갱신. R12 및 HT-010~013 범위 관리. ChatGPT: HT-008 20종 실파일 확보 및 자세 검수, manifest 항목 전달. Claude HT-015: 썸네일·LIB·SW 반영 및 검증. 사용자 HT-016: 실기기 테스트 방법 승인. 전 항목 통과 및 사용자 최종 승인 전 main 병합·배포 금지.

---

# 3차 재검수 — 2026-12-05
- 대상: dev/lyfta-upgrade @ 8ebdf775fc1e9c58599997682041dd510d276c4e
- PR: Draft #1
- 종합 판정: **REVISION_REQUIRED**
- 다음 담당: Claude Code(R01-A 추가 수정 및 회귀 검증), ChatGPT(HT-008), 사용자(HT-016)
- main 병합 및 운영 배포 금지.

## 검수 범위
- 직접 확인: PR HEAD 및 Draft 상태, HANDOFF.md, REVIEW.md 1·2차 원문, IMAGE_REQUEST.md, index.html 관련 코드, E2E 결과 원문, 화면 캡처 21장.
- 기록 확인: Claude Chromium/Playwright localhost E2E 117/117 PASS, R01-A/B/C 회귀 테스트 16건.
- 미실시: ChatGPT 독립 E2E 실행, Galaxy/iOS 실기기, HTTPS 배포 환경, 신규 이미지 해부학 검증.

## 판정표
| ID | 심각도 | 판정 및 재현 | 수정·승인 조건 |
|---|---|---|---|
| R01-A | High | 기존 복수 pending 문제 해결. 단, isLogged가 동일 날짜·루틴의 log 존재만 검사. 일부 저장 후 추가 세트 체크, 미저장 상태로 익일 접속 시 추가 진행분 유실 가능. | 저장 이후 변경된 세션을 구분하여 보존. 일부 저장 후 추가 체크, 자정 경과, 재접속 회귀 테스트 추가. |
| R01-B | High | 조건 충족. ensureToday, dayChanged 및 날짜 갱신 이벤트 확인. | 실기기 검증 유지. |
| R01-C | Medium | 조건 충족. sessWeight 스냅샷 및 당시 중량 미확인 처리 확인. | 세트별 중량은 HT-010 범위 유지. |
| R02 | High | 기존 조건 충족 유지, redirect 방어 강화는 테스트 기록 확인. | HT-016 실배포 검증. |
| R03 | High | 이미지 미완료. | HT-008 및 HT-015 완료 후 실제 에셋·자세·근육·캐시 검증. |
| R04 | High | 조건 충족. SAFETY, FIT_NOTE, 개별 경고 및 이미지 상단 배치 확인. | 기본 루틴 위험 운동 제외 유지. |
| R05 | Medium | 조건 충족. 복수 장비, variants, b5 고정점 확인. | 실제 장비 조건 유지. |
| R06 | Medium | 조건 충족. 루틴 우선 및 기본 장비 7종. | 기본값 유지. |
| R07 | Medium | 조건 충족. LIB와 IMAGE_REQUEST 18행 일치. a8 골반 후방경사 안내 적절. | 신규 이미지에서 자세와 근육 강조 일치 검증. |
| R08 | Medium | 조건 충족 유지. 포커스 복원 개선 기록 확인. | 접근성 회귀 테스트 유지. |
| R09 | Medium | 미검증. | HT-016 실기기·HTTPS 검증 필요. |
| R10 | Medium | 후속 태스크 유지. | HT-010~013 별도 진행. |
| R11 | Medium | 조건 충족. 화면 캡처 21장 직접 검수. 이미지 로딩·실패·준비 상태 명확. | 신규 이미지 추가 후 동일 테스트 반복. |
| R12 | Medium | 기본 이미지 구조 승인. 다만 대체 이미지가 없으면 원래 운동 SVG 호출 가능. | HT-015에서 대체 동작과 그림 불일치 제거. 검수 이미지 활성화 조건 명확화. |
| R13 | Low | HANDOFF 및 E2E 117/117 일치. 전체 작업 문서·PR 본문 독립 대조 미실시. | 최종 수치 일치 확인. |

## 이미지 제작 상태
- HT-008: 신규 18종 및 재제작 2종, 총 20종 미납품. 실제 파일 없는 manifest 항목 추가 금지.
- HT-015: 이미지 확보 후 썸네일 생성, LIB 매핑, SW 버전 갱신, 오늘 탭 적용 및 테스트.

## 다음 단계
1. Claude Code: R01-A 추가 진행분 유실 가능성 수정 및 회귀 테스트.
2. Claude Code: R12 대체 동작 이미지 fallback 보완.
3. ChatGPT: HT-008 운동 이미지 제작·검수 및 manifest 전달.
4. Claude Code: HT-015 반영 및 회귀 테스트.
5. 사용자: HT-016 실기기·HTTPS 검증 방식 승인 및 검증.
6. ChatGPT: 최종 재검수.
7. 사용자 최종 승인 전 main 병합 및 운영 배포 금지.
