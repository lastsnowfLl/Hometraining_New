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

---

# 4차 검수 (ChatGPT) — 2026-12-05 사용자 인계 메시지에서 전사
> 4차 검수 문서 원문은 저장소에 전달되지 않았다. 아래는 사용자 인계 메시지("HT-021 및 잔여 작업 전체 인계")에 포함된 4차 조치 항목을 **문구 그대로** 옮긴 것이다. 1~3차 원문은 위에 그대로 보존.

HT-021 및 R14-A~E의 담당자를 Claude로 변경한다. (R14-A~E 세부 문구는 인계 메시지에 없으며, 이미지 재제작 5종 조건으로 전달됨 — 아래)

- hanging-knee-raise-arm-sling: 손으로 슬링 끈을 잡지 않음 / 팔꿈치와 전완을 슬링으로 지지 / 골반 후방경사 명확화 / 복직근 및 고관절 굴곡근 표현 개선 / 손목과 허벅지 윤곽 복원
- stationary-bike: 대퇴사두근 및 둔근 강조 / 햄스트링 및 종아리 보조근 표현 / 발과 페달의 정확한 접촉 / 무릎 완전 신전 방지
- bench-dip: 삼두근 중심 강조 / 양손의 벤치 지지 명확화 / 발끝 윤곽 복원 / 어깨 과신전 방지 / 기본 운동 루틴 제외 유지
- lying-ez-triceps-extension: 머리, 등, 골반이 벤치에 안정적으로 지지 / 팔꿈치를 굽힌 자세 / EZ바는 이마 부근에 위치 / 삼두근 강조
- reverse-crunch: 골반 후방경사 및 엉덩이를 말아 올리는 자세 / 복직근 강조 / 얼굴 및 신체 윤곽 복원 / a8 대체 운동과 이미지 공유 유지

| ID | 4차 조치 요구 (원문) |
|---|---|
| R15 | manifest 기반 이미지 승인 조건 구현. 등록되지 않았거나 검수 대기 중인 이미지는 오늘 탭에서 활성화하지 않는다. |
| R16 | 대체 운동별 이미지, 자세 설명, 타깃 근육, 안전 안내 및 영상 검색어를 일치시킨다. |
| R17 | stationary-bike의 primary_muscle을 대퇴사두근·둔근으로 변경하고 심폐 지구력은 별도 목적 필드로 관리한다. |
| R18 | R08 즐겨찾기 테스트의 간헐적 타임아웃 진단 로그, Playwright trace 및 실패 스크린샷 저장 기능을 추가한다. |
| R19 | HANDOFF.md, REVIEW.md, E2E 결과 및 PR 본문의 테스트 횟수를 실제 증거와 일치시킨다. |
| R20 | 전체 운동 이미지 원본의 자세, 근육, 장비 및 투명 배경 윤곽을 검수한다. |

## 4차 조치 결과 (Claude Code 기록 — 검수 판정 아님)
- R15~R18, R20 조치 및 HT-021 이미지 반영 결과: `HANDOFF.md` 상단 "HT-021 / 4차 조치" 절.
- R19: 이 문서 작성 시점 E2E **145/145** (3회 연속 실행 기록은 HANDOFF.md). HANDOFF·TASKS·CHANGELOG·PR #1 본문 모두 145로 기재.
- 판정(APPROVED/REVISION_REQUIRED)은 ChatGPT 5차 검수(HT-024)에서 한다.


---

# 5차 검수 (ChatGPT) — 2026-12-06 `HT-024_Claude_Handoff.zip`에서 전사
> 5차 검수 문서 원문(특히 **R21~R24 세부 문구**)은 저장소·PR #1·인계 ZIP 어디에도 없다. 아래는 인계 ZIP의 `HANDOFF.md`·`IMAGE_QA.json` 문구를 **그대로** 옮긴 것이다(1~4차 원문은 위에 보존). 같은 내용의 JSON 원본과 Claude 검수 결과는 `ai_workspace/HT-024_IMAGE_QA.json`.

기준 f7376df / dev/lyfta-upgrade / Draft PR #1. 12종 후보, 신규 6종 및 이전 시안 6종. 최종 승인 0종. 후보는 운영 assets에 직접 덮어쓰지 말 것.

| 이미지 | final_review | 5차 메모 (원문) | 구분 |
|---|---|---|---|
| towel-hamstring-curl | revision_required | 엎드린 자세로 잘못 생성됨. 반드시 바로 누워 발뒤꿈치를 수건 위에 두고 브리지 컬로 재제작. | 신규 |
| dumbbell-floor-press | conditional | 뉴트럴 그립 및 팔꿈치 각도 재확인, 흰색 외곽 제거. | 신규 |
| bench-dip | conditional | 골반 분리 및 양손 지지 개선. 어깨 과신전과 외곽 잔여물 검토. 기본 루틴 제외. | 신규 |
| reverse-crunch | revision_required | 머리와 견갑부가 여전히 들려 보임. 바닥 지지 자세 재제작. | 신규 |
| band-side-lying-leg-raise | conditional | 밴드 연결 개선. 발끝 잘림과 윤곽, 중둔근 강조 확인. | 신규 |
| dumbbell-hip-thrust | conditional | 복부 강조 제거 개선. 골반 상단 정렬과 외곽 확인. | 신규 |
| hanging-knee-raise-arm-sling | conditional | 기존 시안 재사용. 손 그립 금지 및 슬링 지지, 외곽 검수. | 이전 시안 |
| stationary-bike | conditional | 기존 시안 재사용. 페달 접촉, 근육 및 외곽 검수. | 이전 시안 |
| lying-ez-triceps-extension | conditional | 기존 시안 재사용. 벤치 지지 및 외곽 검수. | 이전 시안 |
| box-squat-bench | conditional | 기존 시안 재사용. 무릎 정렬, 외곽 검수. | 이전 시안 |
| cable-pushdown | conditional | 기존 시안 재사용. 케이블 연결과 외곽 검수. | 이전 시안 |
| assisted-dip | conditional | 기존 시안 재사용. 무릎 패드 및 기구 내부 잔여물 검수. | 이전 시안 |

원본 PNG 및 무손실 1122×1402 RGBA WebP 제공. 알파 범위와 파일 해시 확인만 수행했으며 윤곽 청소 및 자세 최종 검증 미완료. 기존 저장소 이미지와 비교해 더 나은 후보만 사용. R15 최종 승인 게이트, R16, R24 및 5차 검수 조건 적용. 미승인 오늘 탭 금지. 수정 후 썸네일, manifest, SW, 문서 갱신 및 E2E 3회 실행. HT-016 미검증 유지. 사용자 승인 전 main 병합 및 배포 금지.

## 5차 조치 결과 (Claude Code 기록 — 검수 판정 아님)
- 조치 내용·증거: `HANDOFF.md` 상단 "HT-025 · 5차 검수 후속" 절. 판정(approved 여부)은 ChatGPT 6차 검수에서 한다.
- **final_review 는 하나도 approved 로 바꾸지 않았다**(manifest·HT-024_IMAGE_QA.json 모두). 테스트로 검사.
- R15: "미승인 오늘 탭 금지"에 맞춰 오늘 탭 표시 조건을 **ChatGPT 최종 승인**(final_review approved, 또는 HT-008 v2처럼 reviewed_by chatgpt + review approved + final_review 없음)으로 강화.
- R16: 대체 동작 처리 조건 유지 + 최종 승인 전 대체 동작은 "최종 검수 대기"/"재제작 중"으로 구분 표시(원래 운동 그림·개념도 미사용).
- R17~R20: 4차 조치 그대로 유지(회귀 테스트 통과). R21~R24(인계 메모에 R24만 이름이 나옴): 5차 원문 미전달 — **내용을 몰라 반영했다고 기록하지 않음**. 원문을 받으면 별도 조치.
- E2E **156/156** 연속 3회, 이미지 규격 `--check` 25/25 합격.


---

# HT-024 v4 이미지 인계 (ChatGPT) — 2026-12-06 `HT-024_Claude_Handoff_v4.zip` 전사
> v1~v3 패키지는 폐기하고 v4만 사용(사용자 지시). 아래는 v4 `HANDOFF.md` 원문과 `IMAGE_QA.json` 요약을 그대로 옮긴 것. 5차 검수 문서의 R21~R23 세부 문구는 여전히 전달되지 않았고, v4 인계에 R15~R20·R24 조건이 적혀 있다.

# HT-024 이미지 인계 v4 — 2026-12-06
Repository: lastsnowfLl/Hometraining_New / dev/lyfta-upgrade / Draft PR #1. 기준 f7376df. 최신 브랜치 변경 여부 확인 후 적용.

이 패키지는 이전 v1/v2/v3를 대체하는 최신 후보 12종이다. ChatGPT가 재생성 원본을 선정하고 알파 보정, WebP 변환, 썸네일 제작, 기본 규격 검사 및 육안 자세 검토를 수행했다. Claude에게 이미지 생성 작업을 요구하지 않는다.

## 파일 구성
- candidates/<id>/source.png: 원본 보존
- candidates/<id>/<id>.webp: 1122×1402 RGBA 무손실 후보
- candidates/<id>/<id>.thumb.webp: 480px 폭 썸네일 후보 (원래 저장소 thumb 경로와 규격 확인 후 매핑)
- IMAGE_QA.json 및 TXT: 파일별 SHA256, 알파 범위, bbox, 보정 픽셀 수, 자세 판정
- preview_dark.png / preview_white.png / preview_black.png: 배경별 축소 합성 검수표

## 판정 및 적용 조건
12종 파일 규격 검사 통과. 최종 자세/시각 품질은 12종 conditional. 최종 승인 0종. 자동 규격 통과는 최종 자세 승인과 다르다. 원본에 포함된 저알파 픽셀(20 미만), 12픽셀 미만 고립 성분을 제거하고 3픽셀 이내 고알파 내부 색상으로 일부 반투명 경계를 보정했다. 불투명 잔여물이나 기존 잘림을 전부 검출한 것은 아니며 전체 해상도 전문 해부학 검증도 아님. 원본은 그대로 보존. 기존보다 나빠지는 경우 교체하지 않는다.
힙 쓰러스트: v4 새 원본에 무릎 사이 볼을 표현했다. 두 단계 원본을 보존하고 하단 수축 자세만 앱 후보로 변환했다. 측면 시점의 볼 접촉 및 골반 정렬, 바닥 그림자와 윤곽은 최종 검수 대상. 12종 모두 conditional, 최종 승인 0종. Claude에게 이미지 생성 요구 금지. 미승인 후보는 오늘 탭 비활성화 유지.

## Claude 실행 지시
1. ZIP 무결성 및 SHA256 확인. 현재 manifest 각 id의 path/thumb와 후보 매핑 확인. 기존 파일 git 보존. 후보는 개발 검수용으로만 반영하거나 별도 스테이징하고 미승인으로 유지.
2. R15: review=approved AND final_review=approved AND remake_requested=false일 때만 실제 운동 이미지 활성화. 미등록/누락/임시/조건부/재제작/로드 실패는 fail closed. 원래 운동 이미지로 대체하지 않는다. 승인된 파일 해시가 바뀌면 승인 초기화. 기존 미검수 이미지 일괄 승인 금지.
3. R16: 대체 운동명 주 제목, 근육/설명/영상/안전 안내 일치; 통증 시 중단, 무통 범위 대체 안내. R17 자전거 근육/목적 분리 유지. R18 진단 로그/trace 유지, 원인 미확인. R19 최신 수치 동기화, R20/R24 검수와 자동 검사 분리.
4. 저장소 make-thumbs.py --check 실행. 썸네일 경로 및 SW 버전/캐시 갱신. 필요시 후보를 검수 전용 모드에서 비교. 승인 대기 상태 명시. JSON은 manifest 전체 교체 파일이 아님.
5. E2E 3회 연속 실행. 실제 수치 및 실패 증거 기록. REVIEW/HANDOFF/TASKS/IMAGE_REQUEST/CHANGELOG 및 Draft PR 갱신. 실제 이미지 원본/화면 캡처와 SHA를 ChatGPT 재검수에 전달. 새 이미지 생성 필요 시 ChatGPT에 요청, Claude에게 이미지 생성 요구 금지.
6. HT-016 실기기/HTTPS 미검증 유지. HT-010~013 후속 유지. 사용자 최종 승인 전 main 병합 및 운영 배포 금지. 실제 건강 기록 커밋 금지.

이 패키지 작업에서는 GitHub 파일 수정, 저장소 검사 스크립트 및 E2E 실행을 하지 않았다.

| 이미지 | review | final_review | v4 메모 (원문) |
|---|---|---|---|
| towel-hamstring-curl | pending | conditional | 누운 자세, 수건과 햄스트링 강조 정상. 단일 굴곡 단계; 슬라이딩 설명 유지. |
| reverse-crunch | pending | conditional | 골반 말림 개선. 바닥 기준면이 없어 머리·견갑 지지 확정 불가. |
| dumbbell-floor-press | pending | conditional | 가슴 주동근 및 팔꿈치 굽힘 확인. 원근상 뉴트럴 그립·30~45도 확정 불가. |
| bench-dip | pending | conditional | 골반 벤치 앞, 팔꿈치 굽힘. 어깨 신전 깊이 주의; 기본 루틴 제외. |
| band-side-lying-leg-raise | pending | conditional | 다리 윤곽 복원, 밴드 연결 확인. 발끝 방향 확인 제한. |
| dumbbell-hip-thrust | pending | conditional | 새 원본에 무릎 사이 볼이 표현됨. 하단 수축 자세 분리. 둔근 중심 강조 및 복부 비강조 확인. 측면 시점이라 양쪽 무릎 접촉 및 정확한 골반 중립은 확정 불가. 약한 바닥 그림자/윤곽 잔여 가능. 최종 승인 보류. |
| hanging-knee-raise-arm-sling | pending | conditional | 슬링 지지, 손 비그립 자세 확인. 고관절 굴곡근 강조 부족. |
| stationary-bike | pending | conditional | 둔근·대퇴사두 강조 및 페달 접촉 확인. 원근상 반대쪽 페달 일부 가림. |
| lying-ez-triceps-extension | pending | conditional | 머리·등·골반 벤치 지지, 삼두 강조 및 굽힌 팔꿈치 확인. |
| box-squat-bench | pending | conditional | 벤치 접촉 단계, 둔근·대퇴사두 강조. 무릎 깊이는 통증 없는 범위 안내 필요. |
| cable-pushdown | pending | conditional | 케이블 연결 및 굽힌 팔꿈치 시작 자세. 삼두 강조 확인. |
| assisted-dip | pending | conditional | 무릎 패드, 손잡이 지지. 깊은 어깨 신전 주의; 기본 루틴 제외. |

## v4 조치 결과 (Claude Code 기록 — 검수 판정 아님)
- 상세·증거: `HANDOFF.md` 상단 "HT-028 · v4 반영" 절. 판정은 ChatGPT 6차 최종 검수(HT-027).
- final_review 는 어떤 항목도 approved 로 바꾸지 않음(테스트로 검사). 이미지 생성·수정은 하지 않음.


---

# HT-027 — ChatGPT 6차 검수 결과 (2026-12-06, 전사)
검수 대상: `813c859`, `eb76629` · 브랜치 dev/lyfta-upgrade · Draft PR #1
**종합 판정: REVISION_REQUIRED**

## 1. 승인된 코드 조치
- R16 대체 운동 제목, 원래 운동 표시, 안전 문구 개선 승인.
- R17 근육과 운동 목적 분리 유지 승인.
- R18 진단 체계 유지. 간헐 오류 원인은 미확인.
- E2E 166/166 및 3회 연속 통과 기록 확인.
- v4 반영 9종 및 미채택 3종 결정 확인.

## 2. R15 필수 보완
imgFinal에서 다음을 모두 검사: review === 'approved' · final_review === 'approved' · remake_requested === false · sha256 및 approved_sha256 모두 64자리 소문자 16진수 · sha256 === approved_sha256.
make-thumbs.py --verify-approvals에서도 실제 파일 해시, manifest sha256, approved_sha256의 일치를 검사.
추가 E2E: 승인 해시 불일치 · 잘못된 해시 형식 · sha256 누락 · remake_requested 누락 · 정상 승인 해시 · 변경 파일 승인 초기화 · 오프라인 승인 조건 동일.
승인 무결성 검사를 배포 전 필수 검증으로 유지.

## 3. 이미지 판정
- 자세 검수 통과 및 최종 원본 확인 대기 5종: towel-hamstring-curl, reverse-crunch, band-side-lying-leg-raise, stationary-bike, box-squat-bench
- 조건부 2종: dumbbell-floor-press, bench-dip
- 보정 필요 2종: dumbbell-hip-thrust, hanging-knee-raise-arm-sling
- v4 미채택 결정 동의, 기존 파일 유지: lying-ez-triceps-extension, cable-pushdown, assisted-dip
- 추가 보정 검토: band-clamshell
- 전체 해상도 WebP 원본 재조회 과정에서 GitHub 연결 오류 → 이번 검수에서 approved_sha256 최종 발급하지 않음.

## 4. 역할
ChatGPT: 추가 이미지 생성, 보정 및 최종 품질 검수. Claude: 이미지 생성·임의 수정 안 함. 이미지 추가 납품과 무관하게 R15 코드 보완 및 회귀 테스트 진행.

## 5. 문서 및 테스트
REVIEW.md에 6차 검수 결과 및 R21~R23 보충 기록 추가 · 기존 검수 기록 삭제 금지 · HANDOFF/TASKS/CHANGELOG/IMAGE_REQUEST/PR 본문 동기화 · 기존 E2E 166개 회귀 조건 유지 · 신규 테스트 추가 후 3회 연속 · 실제 결과와 커밋 SHA 기록 · 최종 이미지 승인 0종 유지 · 승인받지 않은 해시 임의 등록 금지.
HT-016 실기기 및 HTTPS 미검증 유지 · HT-010~013 후속 개발 태스크 유지 · 사용자 최종 승인 전 main 병합 및 운영 배포 금지.

## R21~R23 보충 기록 (Claude Code)
- 5차 검수 문서의 R21~R23 원문은 HT-025·HT-028·HT-029 모두에서 Claude에게 전달되지 않았다. 6차 검수 결과에도 R21~R23 항목 본문은 없다.
- 따라서 R21~R23은 **원문 기준으로는 적용 여부를 확인할 수 없음**으로 남긴다. 실제로 적용된 범위는 v4 HANDOFF에 적힌 R15~R20·R24와 이번 6차 검수의 R15 보완·R16~R18 판정이다.
- 6차 검수 판정이 R21~R23을 대체하는지, 별도 원문이 있는지 ChatGPT 확인 필요(HT-031에서 질의).

## 6차 검수 조치 결과 (Claude Code 기록 — 검수 판정 아님)
- 상세: `HANDOFF.md` 상단 "HT-029" 절. 판정은 ChatGPT 7차 검수(HT-031).


---

# HT-030 / HT-031 — ChatGPT 보완 후보 납품 및 7차 코드 검수 (2026-12-06, `HT-030_031_Claude_Handoff.zip` 전사)
ZIP SHA-256 `736f10542342772b89dc9f56a652d0b0825748136464a8cbeece4639e6b57fd6`. 아래는 인계 `HANDOFF.md` 원문을 그대로 옮긴 것.

# HT-030 / HT-031 — ChatGPT 보완 후보 납품 및 7차 코드 검수
기준: lastsnowfLl/Hometraining_New @ 658b0d6, dev/lyfta-upgrade, Draft PR #1.

## 이미지 4종
candidates/<id>/source.png, <id>.webp, <id>.thumb.webp 제공. 실제 RGBA 1122×1402 및 480×600, 알파 0~255, 여백 32px 확인. SHA-256은 IMAGE_QA.json 참조. 낮은 알파 및 작은 고립 조각 제거, 반투명 윤곽 색 보정, 여백 정리. 자세를 픽셀 처리로 변경하지 않음. 모든 이미지 최종 승인 보류; conditional 3, revision_required 1. 기존 파일보다 개선된 경우에만 개발용 후보로 반영. 암 슬링은 고관절 굴곡근 강조 미해결로 기존 재제작 요청 유지. 다른 3종 역시 최종 승인 전 오늘 탭 차단. manifest_patch.json은 후보 상태 기록용이며 자동 병합/승인 지시가 아님. 기존 approved_sha256을 교체 시 삭제. Claude에게 이미지 생성·수정 요청하지 않음. 기존 5종 원본 검수 및 band-clamshell, 기존 헬스장 3종 확인은 이번 납품 범위 밖이며 미완료 유지.

## HT-031 코드 검수
658b0d6 index.html 536~538에서 review/final_review, remake_requested === false, 양쪽 해시 형식 및 일치 검사 직접 확인. tools/make-thumbs.py 101~121,156~158에서 검증 및 초기화 코드 확인. E2E 원문 179/179, 연속 3회, 해시 불일치/형식/누락/오프라인/변경 시 초기화 PASS 기록 확인. R15 정적 코드 및 기록 기준 승인. 독립 E2E 실행 아님. 실제 브라우저 바이트 검증은 별도이며 배포 전 검증 유지. 이미지 최종 승인 0종, 전체 배포 판정 REVISION_REQUIRED.

## R21~R23 (5차 판정 내용 재전달)
- R21-A box-squat-bench: 대퇴사두·둔근 강조, 팔·목·발 잔여물 제거.
- R21-B cable-pushdown: 삼두 강조, 케이블 연결 및 인체·기구 윤곽.
- R21-C assisted-dip: 무릎 패드·손잡이 지지, 기구 내부·외곽 잔여물.
- R22-A towel-hamstring-curl: 고해상도 원본, 바로 누운 브리지 컬 및 윤곽.
- R22-B dumbbell-floor-press: 뉴트럴 그립, 팔꿈치 30~45도, 바닥 지지.
- R23-A dumbbell-hip-thrust: 둔근 강조, 복부 강조 완화, 상단 자세 개선, 무릎 사이 볼 유지.
- R23-B band-side-lying-leg-raise: 정강이·발목 윤곽, 밴드 연결, 중둔근 강조.
위는 이전 검수 요건 재정리이며 6차 판정과 함께 보존.

## Claude 작업
ZIP/해시 검증, 기존 이미지 비교, 개선 후보만 적용, 썸네일/manifest/SW 갱신, 규격 및 승인 무결성 검사, E2E 3회 실행. 기존 179개 조건 유지하되 이미지 상태에 맞게 기대값 변경. REVIEW/HANDOFF/TASKS/IMAGE_REQUEST/CHANGELOG/PR 업데이트, 실제 증거와 SHA 기록. 승인되지 않은 이미지 today 탭 표시 금지. HT-016 실기기 및 HTTPS 미검증 유지. HT-010~013 유지. 사용자 승인 전 main 병합 및 운영 배포 금지. ChatGPT는 저장소 수정 또는 커밋하지 않았음.

| 이미지 | review | final_review | remake_requested | ChatGPT 메모 (원문) |
|---|---|---|---|---|
| dumbbell-floor-press | pending | conditional | false | 대흉근 주동, 상완 바닥 지지 표현. 원근상 뉴트럴 그립 및 팔꿈치 30~45도 확정 불가. |
| bench-dip | pending | conditional | false | 골반 벤치 밖, 삼두 강조. 상완이 뒤로 크게 뻗어 어깨 신전 감소 조건 미충족 가능. 기본 루틴 제외. |
| dumbbell-hip-thrust | pending | conditional | false | 볼 표현 및 둔근 강조, 바닥 그림자 개선. 볼 양쪽 무릎 접촉 불명확, 대퇴 앞/종아리 보조 강조 과다. |
| hanging-knee-raise-arm-sling | pending | revision_required | true | 슬링 지지 및 손 비그립 표현. 고관절 굴곡근 대신 복사근 강조가 강해 재수정 요구 미해소. |

## HT-031 R15 코드 검수 결과 (기록)
- **R15: 정적 코드 및 기록 기준 승인** — 658b0d6 `index.html` 536~538(review/final_review, `remake_requested === false`, 양쪽 해시 형식·일치), `tools/make-thumbs.py` 101~121·156~158(검증·초기화), E2E 179/179 연속 3회 원문 확인.
- 단서: 독립 E2E 실행 아님. 실제 브라우저 바이트 검증은 별도이며 배포 전 검증 유지.
- 이미지 최종 승인 0종. **전체 배포 판정: REVISION_REQUIRED.**

## 검수 이력 추가 — R21~R23 (5차 판정 요건, HT-030/031 인계로 재전달)
6차 판정과 함께 보존한다(앞의 "R21~R23 보충 기록"에 적은 '원문 미전달' 상태는 이 재전달로 해소).
| 항목 | 이미지 | 요건 |
|---|---|---|
| R21-A | box-squat-bench | 대퇴사두·둔근 강조, 팔·목·발 잔여물 제거 |
| R21-B | cable-pushdown | 삼두 강조, 케이블 연결 및 인체·기구 윤곽 |
| R21-C | assisted-dip | 무릎 패드·손잡이 지지, 기구 내부·외곽 잔여물 |
| R22-A | towel-hamstring-curl | 고해상도 원본, 바로 누운 브리지 컬 및 윤곽 |
| R22-B | dumbbell-floor-press | 뉴트럴 그립, 팔꿈치 30~45도, 바닥 지지 |
| R23-A | dumbbell-hip-thrust | 둔근 강조, 복부 강조 완화, 상단 자세 개선, 무릎 사이 볼 유지 |
| R23-B | band-side-lying-leg-raise | 정강이·발목 윤곽, 밴드 연결, 중둔근 강조 |
- 현재 상태(최종 판정 아님): R22-B 는 HT-030 메모상 "원근상 뉴트럴 그립 및 팔꿈치 30~45도 확정 불가" → 조건부 유지. R23-A 는 볼 유지·둔근 강조·상단 자세 개선, 단 "볼 양쪽 무릎 접촉 불명확" → 조건부. 나머지는 6차 판정 상태 그대로.

## HT-030 조치 결과 (Claude Code 기록 — 검수 판정 아님)
| 이미지 | 결정 | 근거 (Claude 비교 메모) |
|---|---|---|
| dumbbell-floor-press | **반영** | v4 반영본과 자세 동일, 대흉근 주동 강조가 더 뚜렷하고 전면 삼각근·삼두 보조 강조가 약해짐. 흰 외곽 290→174px, 여백 28→32px. 개선 |
| bench-dip | **반영** | v4 반영본의 몸통 옆(겨드랑이 아래) 붉은 줄무늬 잔여 강조가 사라지고 삼두 주동 강조가 정리됨, 어깨 강조 약해짐. 여백 28→32px. 개선 |
| dumbbell-hip-thrust | **반영** | 6차 지적(바닥 그림자 선, 인체가 작게 배치) 해소: 그림자 선 없음, 인체 크기 확대(높이 432→689px), 상단 자세에서 골반이 어깨-무릎 선에 가까워짐, 둔근 주동 강조 뚜렷. 흰 외곽 299→139px. 개선(ChatGPT 메모: 볼 양쪽 무릎 접촉 불명확, 대퇴 앞·종아리 보조 강조 과다) |
| hanging-knee-raise-arm-sling | 미채택 · 기존 유지 | v4 반영본과 구도·자세·근육 강조가 같음(평균 차 12/255). 흰 외곽 66→18px 는 둘 다 경고 기준(150) 미만이라 실질 개선 아님. 고관절 굴곡근 대신 복사근 강조 문제 미해결 → 기존 파일 유지, 재수정 상태 유지 |
- 상세·증거: `HANDOFF.md` 상단 "HT-032" 절, `evidence/ht030-checks.txt`, `evidence/ht030-compare.webp`.


---

# HT-034 — ChatGPT 8차 검수 결과 (2026-12-06, 전사)
기준 커밋: `7ad3287` · 브랜치 dev/lyfta-upgrade · Draft PR #1

## 검수 판정
- HT-032 이미지 반영 절차: **APPROVED**
- HT-034 개발 검수: **APPROVED** (기록 및 반영 절차 기준)
- R15 승인 게이트: 기존 승인 유지
- R21~R23 누락 검수 요건: 해결
- E2E 183/183 연속 3회 통과 기록 확인
- 전체 배포: **REVISION_REQUIRED**

## HT-033 이미지 승인 6종
실제 납품 WebP 파일과 manifest SHA-256을 독립 대조: towel-hamstring-curl, reverse-crunch, band-side-lying-leg-raise, stationary-bike, box-squat-bench, dumbbell-hip-thrust.
별도로 전달하는 승인 JSON의 approved_sha256 값과 실제 파일 해시가 일치하는 경우에만 `review: approved`, `final_review: approved`, `remake_requested: false`, `approved_sha256: ChatGPT 발급 해시`를 반영한다.

## 미승인 유지
dumbbell-floor-press(conditional), bench-dip(conditional), hanging-knee-raise-arm-sling(revision_required, remake_requested true), band-clamshell(원본 검수 대기), lying-ez-triceps-extension·cable-pushdown·assisted-dip(기존 유지, 최종 검수 대기), 기타 미검수 이미지(기존 승인 대기 상태 유지).
Claude는 이미지 생성 및 수정 작업을 하지 않는다.

## 후속 작업(원문 요약)
승인 JSON 반영·실제 해시 검증 · 승인 6종 오늘 탭 활성화 · 대체 운동 이미지 매핑 확인 · 미승인 비활성 유지 · 승인 6종 실제 화면 캡처 · SW 버전·캐시 갱신 · 기존 E2E 183개 유지 · 승인 이미지 표시·오프라인 로딩 테스트 추가 · 규격·승인 무결성 검사 · E2E 3회 연속 · 문서·PR 갱신 · 결과·캡처·SHA 전달.
HT-016 미검증 유지 · HT-010~013 유지 · 사용자 최종 승인 전 main 병합·운영 배포 금지.

## 조치 결과 (Claude Code 기록 — 검수 판정 아님)
- **승인 JSON 미수령**: 8차 검수 메시지와 함께 온 첨부(이전 인계 파일 재첨부 포함)에 `approved_sha256` 값이 든 파일이 없었다(파일 전체 검색). 지시대로 "승인 JSON 값과 실제 파일 해시가 일치하는 경우에만" 반영하므로 **manifest 는 바꾸지 않았다** — 최종 승인 0종, 오늘 탭 실제 이미지 0장 그대로.
- 준비: `tools/apply-approvals.py`(승인 JSON → manifest, 전부 통과할 때만 반영), 매핑 확인, (가상) 승인 6종 표시·오프라인 테스트. 상세는 `HANDOFF.md` 상단 "HT-035" 절.


---

# HT-035 — ChatGPT 최종 승인 JSON 반영 및 최종 통합 지시 (2026-12-06, 사용자 전달)
- 승인 JSON: `HT-035_approvals.zip`(approvals.json·approvals.txt 동일) — 6종 approved_sha256, ChatGPT가 실제 파일 해시를 독립 대조.
- 지시: apply-approvals.py 로 검증·반영, 승인 6종 오늘 탭 활성화, 무결성·규격 검사, SW v14, 기존 E2E 192 유지 + 실제 승인 이미지 표시 테스트, **남은 이미지의 경미한 시각 문제는 후속 개선으로 분리, 불필요한 재제작·반복 검수 종료**, 최종 통합 후 HT-016 실기기 검증 가능한 버전 준비, 중대한 기능 결함이 없으면 HT-010~013 으로 전환. **추가 형식적 검수 요청보다 실제 앱 완성·사용 편의성 개선 우선.** 사용자 최종 승인 전 main 병합·운영 배포 금지.

## 조치 결과 (Claude Code)
- 승인 JSON 검사·반영: 6건 모두 파일 해시 = manifest sha256 = approved_sha256 → 반영. `--verify-approvals` 문제 0건. 최종 승인 = 정확히 6종.
- 오늘 탭: 승인 6종 실제 그림(기본 a1·a5·b7·c1, 대체 a3 박스 스쿼트·a7 수건 햄컬·a8 바닥 리버스 크런치), 미승인은 개념도 — 실제 manifest 기준 E2E·오프라인·화면 캡처로 확인.
- 중대한 기능 결함: 발견 없음(E2E 197/197 ×3, 페이지 오류 0).

## 후속 개선으로 분리한 이미지 사항 (HT-036, 비차단 — 앱은 fail closed 로 개념도 표시)
| 이미지 | 상태·메모 |
|---|---|
| dumbbell-floor-press | conditional — 원근상 뉴트럴 그립·팔꿈치 30~45도 확정 불가(R22-B) |
| bench-dip | conditional — 상완이 뒤로 크게 뻗어 어깨 신전 감소 조건 미충족 가능 |
| hanging-knee-raise-arm-sling | revision_required — 고관절 굴곡근 대신 복사근 강조(현재 오늘 탭은 개념도, a8 은 대체 동작 바닥 리버스 크런치 그림 사용 가능) |
| band-clamshell | 원본 검수 대기 — 밴드 주변 잔여물 |
| lying-ez-triceps-extension / cable-pushdown / assisted-dip | 헬스장 3종 최종 검수 대기(기존 유지) |
| 흰 외곽 경고 | bench-dip·box-squat-bench·dumbbell-floor-press·towel-hamstring-curl — 어두운 카드에서 흰 테 가능성(규격 합격, 경미) |
| dumbbell-hip-thrust | 승인됨. 참고 메모: 볼 양쪽 무릎 접촉 불명확, 대퇴 앞·종아리 보조 강조 과다(R23-A) — 개선 여지 |


---

# 사용자 결정 (2026-12-06 16:24 KST) — 오늘 탭 그림 = 라이브러리와 동일
- 계기: 배포 후 휴대폰에서 "라이브러리에는 이미지가 변경되어 있는데 루틴에는 예전 이미지" 지적(루틴 18개 동작 중 그림 4개, 나머지 개념도).
- 선택지(라이브러리와 똑같이 / 표시 + 검수 대기 표시 / 그대로) 중 **"라이브러리와 똑같이"** 선택.
- 변경: 오늘 탭은 manifest 에 등록돼 있고 재제작 요청이 아닌 그림이면 표시(R15 의 오늘 탭 최종 승인 조건을 사용자가 해제). 최종 승인(approved_sha256)은 라이브러리 상태 문구('최종 검수 완료')와 무결성 검사에만 쓰임. 재제작(암 슬링)·미등록·manifest 실패·로드 실패는 계속 개념도/준비 중(fail closed).
- 결과: 루틴 18개 중 17개 그림(a8 암 슬링만 개념도, a8 대체 '바닥 리버스 크런치'는 그림). SW v15. E2E 197/197 ×3.


---

# HT-041 — ChatGPT 이미지 13종 납품 (2026-12-06 17:17 KST)
인계 요지: 앱 ID a8, w1~w5, s1~s7 · 원본 1122×1402 RGBA, 썸네일 480×600 · 승인 JSON 없음(기존 승인 해시 재사용 금지, 승인·운영 배포 별도) · 정지 이미지 패키지(영상·실기기 검증 미포함).
## 조치 (Claude Code 기록 — 검수 판정 아님)
- 13/13 SHA-256 일치, 규격 합격(s3 흰 외곽 경고 190px). 분할 ZIP 3개 = 전체 ZIP 동일.
- 준비·마무리 12종 manifest 신규(asset_type warmup/cooldown), 체크 항목에 그림 + 동작 보기. 암 슬링은 강조가 복사근 → 하복부·고관절 굴곡근 쪽으로 옮겨져 개선으로 보고 교체, remake_requested 해제. 모두 final_review pending_chatgpt.
- 확인 필요: w5 밴드를 손바닥으로 잡은 듯(앱 문구 "손목에 감아 쥐지 않기"), s2 손바닥으로 짚은 듯(앱 문구 "팔뚝으로 버티고"), w4 인체가 작게 배치됨.
- 버그 수정: 쉬는 날(일요일) 화면에서 그림 로드 처리가 빠져 마무리 그림이 "불러오는 중"으로 남을 수 있었음.


---

# HT-040 — ChatGPT 운동 영상 37종 납품 (2026-12-06 19:02 KST, `HT-040_Complete_37.zip`)
인계 요지: 연속 동작 2D 시안 12종, 두 대표 자세를 컷으로 연결한 MP4 25종(연속 동작 아님) · H.264 High 720×900 24fps 무음 faststart, 600KB 미만 · 복합 운동은 첫 동작만(풀어파트, 웜업 브릿지, T·W 두 자세, 자전거 두 페달 위치) · 13종은 HT-041 정지 그림이 원본 — 저장소 해시 확인 후 반영 · 승인 JSON 없음 · 실기기 재생·자세·장비 접촉·기록 영향 확인 후 사용자 승인.
## 조치 (Claude Code 기록)
- 영상 SHA-256 37/37 일치, 규격 37/37 합격, 원본 그림 해시 37/37 = 저장소 WebP = manifest → **보류 0**.
- 앱 반영 v18(dev 브랜치만): 상세 HANDOFF.md 상단 HT-042. E2E 220/220 ×3.


---

# HT-045 — 운동 수정본 인계 (2026-12-06 20:17 KST)
인계 원문: `ai_workspace/HT-045_HANDOFF.md`, 앱 변경 `HT-045_APP_CHANGES.json`.
## 조치 (Claude Code 기록)
- verified 15/15 해시·규격·디코딩 통과 → 반영 15, 보류 0. HT-043 패치 + app_changes.patch 충돌 없이 적용. 상세 HANDOFF.md 상단 HT-045.


---

# HT-051 — 영상 최종 38종 인계 (2026-12-07 00:28 KST)
인계 원문 `ai_workspace/HT-051_HANDOFF.md`, 갱신 목록 `HT-051_MANIFEST_UPDATES.json`, 진행표 `HT-051_PROGRESS_38.csv`.
## 조치 (Claude Code 기록)
- 기준 v19 대조 38/38 통과 → 반영 38, 보류 0. 상세 HANDOFF.md 상단 HT-051.
- 메모: 힙 쓰러스트(HT-051) 영상에 한국어 동작 안내 카드(제목·단계 설명)가 영상 안에 그려져 있음 — 다른 영상과 형식이 다름.


---

# HT-052 — 연속 영상 31종 인계 (2026-12-07 05:11 KST)
원문 `HT-052_HANDOFF.md`, `HT-052_manifest_updates.json`, `HT-052_MOTION_PROGRESS.csv`.
## 조치 (Claude Code 기록)
- 기준 해시 31/31, 충돌 0 → 테스트 브랜치 반영. 요청서 3절(배경 #161618·영상 안 글자 금지)과 다른 21종: 밝은 배경 7, 글자 14 — `evidence/ht052-checks.txt`, `ht052-all31-midframes.webp`.
