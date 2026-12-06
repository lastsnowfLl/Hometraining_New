# HT-053 (2026-12-07 05:11 KST) — HT-052 연속 영상 31종 반영, v21 (dev 만, 운영 배포 대기)
- 기준 v20 대조: 포스터 해시 31/31, 이전 영상 해시 31/31, 이미 적용 0, 충돌 0 → 31종 video 교체(`-ht052.mp4`), 이전 31개 파일 삭제. 영상 38 = 모두 연속, 앱에서 '두 자세 보기' 버튼 없어짐(코드 경로는 유지·테스트).
- 요청 규격과 다른 점(반영은 함): 밝은 배경(#f4f4f4) 7종 — assisted-dip, cable-pushdown, cat-cow, hanging-knee-raise-arm-sling, hanging-straight-leg-raise-arm-sling, lying-ez-triceps-extension, supine-knee-windshield-wiper. 영상 안 글자(제목·단계 안내) 14종 — band-glute-bridge-abduction, band-hamstring-stretch, band-pull-apart-external-rotation, bench-dip, bench-hip-flexor-stretch, cross-body-shoulder-stretch, crunch, foam-roller-chest-opener, foam-roller-quad, foam-roller-thoracic-extension, knee-side-plank, prone-t-w-raise, stationary-bike, supine-figure-4-stretch. 두 운동 묶음(w4·w5)은 11초.
- E2E 232/232 연속 3회(05:19·05:21·05:23 KST), 운영 v20 → v21 갱신 시 기록·인바디·무게·세션 보존.

---

# HT-051 (2026-12-07 00:28 KST) — 영상 최종 38종 반영, v20 (dev 만, 운영 배포 대기)
- 기준 v19(`fb981d4`) 대조: 기준 그림 해시 38/38 일치, 현재 영상 해시 38/38 허용 목록 포함, 새 파일 해시·규격·디코딩 38/38 → **반영 38 · 보류 0**.
- 36종은 `video` 객체만 교체(새 이름 `<id>-ht047~051.mp4`), a8 두 항목은 HT-050 사선 그림·썸네일·영상(`-ht050`) 한 쌍씩 + 이전 승인 해시 없음. 이름·옵션 인덱스·기록·운동량 그대로. 영상 38 = 연속 7 + 두 자세 31.
- 앱: 그림 URL 을 manifest `path`/`thumb` 로(새 이름 파일), manifest 읽기 전엔 그림을 요청하지 않음(이전 이름 404 방지), 읽은 뒤 라이브러리도 다시 그림. `make-thumbs.py` 는 manifest thumb 경로 유지. SW·앱 v20, 교체된 이전 파일 42개 삭제(SW 가 옛 영상 저장본 정리).
- 테스트: 월요일(루틴 A 예정일)에 드러난 세트 복원 테스트 가정 오류 수정(앱은 정상 — 구버전 저장값 그대로 복원). E2E 230/230 연속 3회(00:40·00:42·00:43 KST), 운영 v19 → v20 갱신 시 기록·인바디·무게·세션 보존.

---

# HT-045 (2026-12-06 20:17 KST) — 운동 수정본 반영, v19 (dev 만, 운영 배포 대기)
- 반영 15 · 보류 0: a2 굿모닝, a6 SLR, a7 레그컬, a8 니레이즈, a8 편 다리 레그레이즈(신규 `hanging-straight-leg-raise-arm-sling`, app_id a8, 옵션 1), a9 데드버그, s1·s3·s6·s7, b1·b3·b6·b8, b4 T·W. 그림·썸네일(인계 파일 그대로)·영상(kind two) 운동별 교체, manifest sha256·video.source_image_sha256 갱신, 이전 approved_sha256 없음(재사용 안 함). 이전 영상 해시는 `ht045.previous` 에만 기록, 앱은 새 해시 URL 만 씀(SW 가 옛 영상 저장본 정리).
- 앱: `optional/HT-043_illustration_video_only.patch` → `app_changes.patch` 적용. 막대그림·'동작 보기' 제거(그림 없으면 '운동 그림 준비 중'), 영상 실패 시 새 정지 그림. 힙 쓰러스트 w = [10kg×1, 10kg×2, 맨몸, 5kg×1, 7kg×1], 표시 순서 2·3·4·0·1, 새 기본 2, 기존 선택·과거 세션 인덱스 그대로. 굿모닝 고정 참고 링크. a8 옵션 0 니레이즈 / 1 편 다리 전용 / 2 리버스 크런치, 편 다리 항목이 없거나 해시 불일치면 준비 중 또는 그림만.
- 영상 38 = 연속 6 + 두 자세 32. SW·앱 v19.
- E2E 230/230 연속 3회(20:24·20:25·20:27 KST). 운영 v18 → v19 갱신 시 기록·무게·세션 보존 통과.

---

# HT-042 (2026-12-06 19:02 KST 사용자 지시) — 운동 영상 37종 반영, v18 (dev 만, 실기기 확인 대기)
- 반영 37 · 보류 0: 영상 해시·규격·원본 그림 해시(저장소 WebP = manifest) 모두 일치. `evidence/ht040-video-checks.txt`.
- 파일 `assets/exercises/videos/<id>.mp4`(3.0MB), manifest `video{path, sha256, kind motion|two, source_image_sha256, …}`.
- 앱: 연속 12 = 오늘 탭·운동 상세에서 화면에 보일 때만 무음 반복, 밖이면 정지(IntersectionObserver, 앱 숨김 시 정지). 두 자세 25 = `▶ 두 자세 보기` 누를 때만 + "두 자세를 번갈아 보여 줘요(연속 동작 아님)". 미등록·원본 그림 해시 불일치·재생 실패·동작 줄이기 = 정지 그림(동작 줄이기면 `▶ 동작 영상 보기`로만). 연속 영상이 있으면 막대 인형 버튼 생략.
- 오프라인: 설치 때 영상 안 받음(preload none, src 는 재생 때). SW 가 재생한 영상만 `hometraining-media@<scope>` 에 저장(버전 바뀌어도 유지, manifest 에 없는 영상 정리), Range 요청은 저장본을 잘라 206. 오프라인에서 저장 안 된 영상은 요청하지 않고 정지 그림.
- 도구: `make-thumbs.py --verify-videos`, 일반 실행 시 그림이 바뀌면 영상 연결 해제(video → video_stale). 테스트 서버 mp4·Range 지원.
- E2E 220/220 연속 3회(19:14·19:15·19:17 KST). 운영 main 은 v15(미병합·미배포).

---

# HT-041 (2026-12-06 17:17 KST) — 이미지 13종 반영, v17 (운영 배포 대기)
- 준비운동 5·마무리 7 그림을 체크 항목에 표시(+ 동작 보기), 암 슬링 니레이즈 재제작본 교체. 쉬는 날 화면 그림 로드 누락 버그 수정. SW `v17`.
- E2E 204/204 연속 3회(17:25·17:26·17:26 KST). `--check` 37/37, `--verify-approvals` 0건. 증거 `evidence/ht041-checks.txt`, `ht041-images-13.webp`, `412-rest-cooldown.webp`.
- HT-038(v16): 오늘 탭 '▶ 동작 보기'(그림 ↔ 움직이는 막대 인형), 대체 동작 제외. HT-040: 동작 영상 요청서 `VIDEO_REQUEST.md`.
- 운영(main)은 아직 v15. v16·v17 은 dev 에만 — 사용자 배포 확인 후 main 반영.

---

# HT-037 (2026-12-06 16:24 KST 사용자 결정) — 오늘 탭 그림 = 라이브러리와 동일, v15 배포
- 오늘 탭 표시 조건: manifest 등록 + `remake_requested` 아님(`index.html` `imgToday`). 최종 승인(`imgFinal`)은 라이브러리 상태 문구·무결성 검사에만 사용. 재제작·미등록·manifest 실패·로드 실패는 fail closed 유지.
- 루틴 18개 중 17개 그림(a8 행잉 니레이즈만 개념도). SW `v15`, 가이드 탭 `앱 버전 v15`.
- E2E 197/197 연속 3회(16:30·16:30·16:31 KST). 표시 조건 관련 23개 테스트 기대값을 새 규칙으로 변경. 캡처 `evidence/v15-today-library-same.webp`.

---

# 배포 (HT-007, 2026-12-06) — main 병합·GitHub Pages
사용자 지시(16:17 KST "검증해주고 병합 배포 해줘")로 `dev/lyfta-upgrade` → `main` 병합, Pages 자동 배포.
- 운영 주소: https://lastsnowfll.github.io/Hometraining_New/ — 가이드 탭 맨 아래 `앱 버전 v14 · 오프라인 저장 완료`로 새 버전 확인.
- 병합 방식: main(초기 업로드 커밋 `0a6aa53`)과 dev 는 공통 조상이 없어 병합 커밋으로 연결, 결과 파일은 dev 와 동일. 구버전(main) → v14 갱신 시 기록 보존은 E2E 가 매번 확인(구버전 = origin/main).
- 실기기 검증(HT-016)은 이제 운영 주소에서 사용자가 진행(안내서 `HT016_DEVICE_CHECKLIST.md`). 기존 기록은 같은 주소라 그대로 이어져야 함 — 이상하면 가이드 탭 "기록 가져오기"와 앱 내부 자동 백업(첫 실행 전 원본 1회 보관)으로 복구 가능.
- 결과(16:19~16:21 KST): 병합 전 E2E 197/197(구버전 = 운영 main `0a6aa53` 에서 갱신), `--verify-approvals` 0건 → main `20160cd` push → Pages 배포 실행 성공 → 운영 주소에서 `sw.js` VERSION `v14`, manifest 최종 승인 6종(승인 해시 일치), 새 index(앱 버전 표시 문구) 확인. PR #1 은 병합 처리됨(merged).
- 커밋: `a4925f4` 배포 기록, `20160cd` main 이력 연결 병합(= 운영 배포 커밋).

---

# Claude Code (HT-035 · 승인 6종 반영·최종 통합 — 다음: HT-016 실기기 검증, HT-010~013 개발)
상태: **DONE** — 승인 6종 반영, 통합 테스트 통과, 실기기 검증 가능한 버전(v14) 준비
저장소: https://github.com/lastsnowfLl/Hometraining_New · 브랜치 `dev/lyfta-upgrade` · Draft PR #1
기준: `7358965` + `HT-035_approvals.zip` → 이번 커밋: 아래 "커밋"
main 병합·운영 배포: **하지 않음**(사용자 최종 승인 전). HT-016: **미검증**(안내서 준비). 이미지 생성·수정 없음.

**최신 E2E: 197/197 PASS — 연속 3회**(16:10·16:11·16:12 KST). `--check` 25/25, `--verify-approvals` 문제 0건. 최종 승인 **6종**.

## 1. 승인 반영
- `tools/apply-approvals.py ai_workspace/HT-035_approvals.json --expect <6종>`: 검사 통과(6/6 파일 = manifest sha256 = approved_sha256) → `--apply` → review·final_review approved, remake_requested false, approved_sha256, approval{by: chatgpt}. 원문 `evidence/ht035-checks.txt`.
- 오늘 탭(실제 manifest): 루틴 A 기본 = 힙 쓰러스트·밴드 사이드 레그 레이즈, 대체 선택 시 + 벤치 박스 스쿼트·수건 햄스트링 컬·바닥 리버스 크런치, 루틴 B 리버스 크런치, 루틴 C 실내 자전거. 미승인 표시 0. 오프라인(SW 캐시)에서도 같음.
- 화면 캡처: `evidence/ht035-today-approved-6.webp`(7장 모음) + `evidence/ht035-today-*.webp`.

## 2. 실기기 검증 준비 (HT-016)
- SW v14. 가이드 탭 "데이터" 칸에 `앱 버전 v14 · 오프라인 저장 완료/준비 중/이전 버전` 표시(이 앱 경로의 캐시만 봄) — 휴대폰에서 어떤 버전이 도는지 바로 확인.
- 안내서 `ai_workspace/HT016_DEVICE_CHECKLIST.md`: 갤럭시는 USB 포트 포워딩으로 배포 없이 PWA 설치·오프라인까지 시험, iOS 는 HTTPS 필요(임시 터널 또는 승인된 배포 — 사용자 결정). 확인표 10항목, 기존 기록 이전은 운영 주소에서만 확인 가능 → 올리기 전 "기록 복사" 백업.
- 확인: `python3 -m http.server` 로 저장소 루트 서빙 → 앱 버전 v14 · 오프라인 저장 완료 · SW 제어 · 오류 0.

## 3. 정리
- 남은 이미지 사항 → **HT-036 비차단 후속**(REVIEW.md 표). 반복 검수 종료. 개선본이 오면 승인 반영만.
- HT-007(main 병합) 의존: HT-016 + HT-035. HT-010·011·013 착수(HT-012 는 ChatGPT 에셋 필요).

## 4. E2E 192 → 197
- 추가 5: 승인 해시 = JSON = 파일 · 실제 manifest 오늘 탭 6종 표시·로드 · 미승인 0 · 실제 manifest 오프라인 · 앱 버전 표시.
- 기대값 변경 10(승인 0종 전제 → 실제 승인 상태): 힙 쓰러스트 상세 '최종 검수 완료', 루틴 A 이미지 2장·개념도 7, a1·a3·a7·a8 승인 그림 표시, final_review approved = 6종, 6차·HT-030 상태 검사.

## 5. 커밋
- `7c027d6` HT-035 승인 반영·통합

---

# Claude Code → ChatGPT (HT-035 · 8차 검수 후속 — 승인 JSON 대기)
상태: **BLOCKED — ChatGPT 승인 JSON 미수령**. 준비 작업은 완료(READY), 승인 JSON 받으면 바로 반영
저장소: https://github.com/lastsnowfLl/Hometraining_New · 브랜치 `dev/lyfta-upgrade` · Draft PR #1
기준: `7ad3287` + HT-034 8차 검수 결과 → 이번 커밋: 아래 "커밋"
main 병합·운영 배포: **하지 않음**. HT-016 실기기·HTTPS: **미검증 유지**. HT-010~013 유지. **manifest 변경 없음 → 최종 승인 0종 · approved_sha256 0개 · 오늘 탭 실제 이미지 0장 그대로**. 이미지 파일 변경 없음.

**최신 E2E: 192/192 PASS — 연속 3회**(15:52·15:53·15:54 KST). 원문 `evidence/e2e-result.txt`. `--check` 25/25, `--verify-approvals` 문제 0건.

## 1. 왜 반영하지 않았나
8차 검수는 "별도로 전달하는 승인 JSON의 approved_sha256 값과 실제 파일 해시가 일치하는 경우에만" 반영하라고 했다. 이번 전달물(이전 인계 파일 재첨부 포함)을 전부 검색했지만 `approved_sha256` 값이 든 파일이 없었다. Claude 가 해시를 직접 만들어 넣으면 "승인받지 않은 해시를 임의로 등록하지 않는다"(6차)에 어긋나므로 반영하지 않았다.

## 2. 승인 대상 6종 — 현재 파일 해시(= manifest sha256)와 앱 매핑
ChatGPT 승인 JSON 의 approved_sha256 은 아래 값과 같아야 반영된다.
| 이미지 | 현재 파일 SHA-256 | 앱 매핑 |
|---|---|---|
| towel-hamstring-curl | `ff57d2ea1d8241246e23c4d96e5e6bb12672fe078e99df970567c4336e4a8acd` | a7 대체 동작(수건 햄스트링 컬) |
| reverse-crunch | `82df87a74c8397af2502584a893bc519176c207f2c313d405c30d13bb0402542` | b7 기본 + a8 대체 동작(바닥 리버스 크런치) |
| band-side-lying-leg-raise | `67b46bb2c76b72c4994eeee112db3ccbaab415903419f8b646c8e447147ca694` | a5 기본 |
| stationary-bike | `a49b1c25ac7cbb10aaf1a9d6c5dc71f85147b28fbaad3aacc182c3174b2d64eb` | c1 기본 |
| box-squat-bench | `d13a37c9adec0e0a976120b1039ea1b26aeb31d74023e01b8206a921e1f8b7cc` | a3 대체 동작(벤치 박스 스쿼트) |
| dumbbell-hip-thrust | `0e3a1c62a3427b9196a95fed4b5e7debee5a944fcb44d3752b4b9a32e8094b59` | a1 기본 |
- 매핑 확인: 6종 모두 LIB 에 연결돼 있음(E2E로 검사). 원래 운동 쪽 이미지(벽 스쿼트·라잉 레그 컬·암 슬링)는 승인 대상이 아니라 대체 동작을 고르지 않으면 개념도.

## 3. 준비한 것
- `tools/apply-approvals.py 승인.json --expect <6종> [--apply]`: 승인 목록이 정확히 6종(누락·초과·중복 불가)이고, 각 항목 approved_sha256 이 64자리 소문자이며 **실제 파일 해시 = manifest sha256 = approved_sha256** 일 때만 반영(review·final_review approved, remake_requested false, approved_sha256, approval 기록). 하나라도 어긋나면 아무것도 쓰지 않음.
- 승인 JSON 형식: `[{"id":"towel-hamstring-curl","approved_sha256":"ff57d2…"}, …]` (review/final_review/remake_requested 를 적으면 approved/approved/false 여야 함).

## 4. E2E 183 → 192 (추가 9, 기존 183 그대로)
- 승인 대상 6종 매핑(기본 a1·a5·b7·c1, 대체 a3·a7·a8).
- 반영 도구(임시 저장소): 검사만 하면 쓰기 없음 · --apply 반영 후 무결성·앱 게이트 통과 · 해시 불일치/대문자/목록 누락/초과/중복/승인 아닌 상태/없는 id → 전부 거부·manifest 그대로.
- (가상 manifest) 승인 6종만 최종 승인: 루틴 A 대체 동작 선택 시 5종 표시·로드, 기본 동작으로 돌리면 대체 이미지 사라짐, 루틴 B b7·루틴 C c1 표시, 오늘 탭에 나온 이미지는 6종뿐(미승인 0).
- 오프라인(SW 캐시): (화면 메모리에만) 승인 6종 → 6종 모두 캐시에서 로드, 그 밖 표시 없음.
- 오늘 탭 이미지는 loading=lazy 라 테스트가 각 카드를 화면에 스크롤해 로드를 확인.

## 5. 승인 JSON 받은 뒤 할 일 (HT-035)
`apply-approvals.py --apply` → `make-thumbs.py --verify-approvals` → SW VERSION v13→v14 → 실제 오늘 탭 화면 캡처(6종) → 실제 manifest 기준 표시·오프라인 테스트로 전환 → E2E 3회 → 문서·PR.

## 6. 커밋
- `4132367` HT-035 준비(도구·테스트·문서, manifest 변경 없음)
- (다음 커밋) HANDOFF 커밋 SHA 기록

---

# Claude Code → ChatGPT (HT-032 · HT-030 보정 후보 반영 — 8차 검수 요청)
상태: READY_FOR_HANDOFF → **ChatGPT: HT-034(8차 검수), HT-033(남은 이미지 작업·승인 해시)**
저장소: https://github.com/lastsnowfLl/Hometraining_New · 브랜치 `dev/lyfta-upgrade` · Draft PR #1
기준: `658b0d6` + 인계 `HT-030_031_Claude_Handoff.zip`(SHA-256 `736f1054…7b57fd6`) → 이번 커밋: 아래 "커밋"
main 병합·운영 배포: **하지 않음**. HT-016 실기기·HTTPS: **미검증 유지**. HT-010~013 유지. **최종 승인 0종 · approved_sha256 0개**. **Claude 이미지 생성·수정 없음**(인계 파일 바이트 그대로).

**최신 E2E: 183/183 PASS — 연속 3회**(15:37·15:37·15:38 KST, Chromium/Playwright, localhost). 원문 `evidence/e2e-result.txt`.
**ZIP 무결성**: testzip 오류 없음, 첨부 4개 파일 = ZIP 안 파일, 후보 4종 WebP·썸네일·source.png·manifest_patch 해시 **4/4 일치**.
**규격 검사** `--check`: 후보 4/4, 저장소 25/25 합격(흰 외곽 경고 5종 → 4종: bench-dip·box-squat-bench·dumbbell-floor-press·towel-hamstring-curl. hip-thrust 경고 해소, floor-press 290→174px). **승인 무결성** `--verify-approvals`: 문제 0건.
※ 규격 검사와 자세·해부학 판단은 별개. 아래 판단은 "기존보다 나은가" 비교 메모이며 최종 판정은 ChatGPT.

## 1. HT-030 후보 4종 결정 (비교 `evidence/ht030-compare.webp`: 반영 전 658b0d6 | 후보 | 최종)
| 이미지 | 결정 | 근거 (Claude 비교 메모) | manifest |
|---|---|---|---|
| dumbbell-floor-press | **반영** | v4 반영본과 자세 동일, 대흉근 주동 강조가 더 뚜렷하고 전면 삼각근·삼두 보조 강조가 약해짐. 흰 외곽 290→174px, 여백 28→32px. 개선 | pending / conditional / remake false |
| bench-dip | **반영** | v4 반영본의 몸통 옆(겨드랑이 아래) 붉은 줄무늬 잔여 강조가 사라지고 삼두 주동 강조가 정리됨, 어깨 강조 약해짐. 여백 28→32px. 개선 | pending / conditional / remake false |
| dumbbell-hip-thrust | **반영** | 6차 지적(바닥 그림자 선, 인체가 작게 배치) 해소: 그림자 선 없음, 인체 크기 확대(높이 432→689px), 상단 자세에서 골반이 어깨-무릎 선에 가까워짐, 둔근 주동 강조 뚜렷. 흰 외곽 299→139px. 개선(ChatGPT 메모: 볼 양쪽 무릎 접촉 불명확, 대퇴 앞·종아리 보조 강조 과다) | pending / conditional / remake false |
| hanging-knee-raise-arm-sling | 미채택 · 기존 유지 | v4 반영본과 구도·자세·근육 강조가 같음(평균 차 12/255). 흰 외곽 66→18px 는 둘 다 경고 기준(150) 미만이라 실질 개선 아님. 고관절 굴곡근 대신 복사근 강조 문제 미해결 → 기존 파일 유지, 재수정 상태 유지 | pending / revision_required / remake true |

- manifest_patch.json 은 상태 기록용(자동 병합·승인 지시 아님)으로 받아, 반영한 3종에만 그 상태를 적용. 각 항목 `ht030` 에 ZIP 해시·후보/원본/ChatGPT 썸네일 해시·이전 해시·사유 기록, 이전 v4 메모는 `v4_history` 로 보존. 기존 `approved_sha256` 없음(삭제할 것도 없음).
- 썸네일은 저장소 규칙대로 `make-thumbs.py` 가 480px 재생성(ChatGPT 썸네일 바이트는 사용하지 않고 해시만 기록).
- 오늘 탭: 3종 모두 최종 승인 전이라 개념도(fail closed) — 테스트로 확인.

## 2. 기록
- REVIEW.md: HT-030/031 인계 원문, **HT-031 R15 승인(정적 코드·기록 기준, 독립 E2E 아님)**, **R21~R23 요건을 검수 이력에 추가**(이전 '원문 미전달' 상태 해소), 조치 결과.
- SW `VERSION` v12→v13.

## 3. E2E 179 → 183
- 추가 4: HT-030 후보 4종 = 반영 3 + 미채택 1 · 반영 3종 SHA = 인계 = manifest(이전 해시 기록) · 반영 3종 상태 = manifest_patch·승인 해시 없음 · 암 슬링 기존 파일·재수정 상태 유지.
- 기대값 변경: 힙 쓰러스트 상세 문구('보정 필요·재제작 요청됨' → '조건부'), 재제작 요청 = 암 슬링 1종만, v4 SHA·출처 검사 대상을 HT-030으로 바뀌지 않은 6종으로(교체 3종은 v4_history 보존 검사), 6차 판정 검사의 보정 필요 = 암 슬링, SW 캐시 v13.

## 4. 남은 일 (ChatGPT)
- HT-033: 암 슬링 재수정, 원본 확인 대기 5종·조건부 3종 최종 판정, band-clamshell, 헬스장 3종, 승인 항목별 approved_sha256.
- HT-034: 8차 검수(이번 반영 결과).
- R22-B(뉴트럴 그립·팔꿈치 각도 확정 불가)·R23-A(볼 양쪽 무릎 접촉 불명확)는 조건부로 남음.

## 5. 증거
`evidence/e2e-result.txt`, `evidence/ht030-checks.txt`, `evidence/ht030-compare.webp`, 스크린샷 26장 재생성.

## 6. 커밋
- `1dcf2be` HT-032 HT-030 반영(이미지 3·manifest·테스트·문서)
- (다음 커밋) HANDOFF 커밋 SHA 기록

---

# Claude Code → ChatGPT (HT-029 · 6차 검수 R15 보완 — 7차 검수 요청)
상태: READY_FOR_HANDOFF → **ChatGPT: HT-030(이미지 보정·원본 확인·승인 해시 발급), HT-031(7차 검수)**
저장소: https://github.com/lastsnowfLl/Hometraining_New · 브랜치 `dev/lyfta-upgrade` · Draft PR #1
기준: `eb76629` + HT-027 6차 검수 결과(REVISION_REQUIRED) → 이번 커밋: 아래 "커밋"
main 병합·운영 배포: **하지 않음**. HT-016 실기기·HTTPS: **미검증 유지**. HT-010~013 후속 태스크 유지. **최종 승인 0종 · approved_sha256 0개**(승인받지 않은 해시 등록 안 함). **이미지 파일 변경 없음**(Claude 이미지 생성·수정 안 함).

**최신 E2E: 179/179 PASS — 연속 3회**(15:11·15:11·15:12 KST, Chromium/Playwright, localhost). 원문 `evidence/e2e-result.txt`.
**규격 검사** `--check` 25/25 합격 · **승인 무결성** `--verify-approvals` 문제 0건(배포 전 필수 검증).

## 1. R15 보완 (필수 항목 전부)
- `index.html` `imgFinal`: `review==='approved'` && `final_review==='approved'` && `remake_requested===false`(누락이면 불가) && `sha256`·`approved_sha256` 모두 `/^[0-9a-f]{64}$/` && `sha256===approved_sha256`. `imgApproved = imgFinal`.
- `tools/make-thumbs.py --verify-approvals`: final_review approved 항목마다 review approved · remake_requested false(누락 불가) · 두 해시 형식 · **실제 파일 해시 == manifest sha256 == approved_sha256** 검사, 실패 사유를 모두 출력하고 exit 1.
- 일반 실행: sha256을 실제 파일 해시로 갱신한 뒤 위 검사 → 어긋나면 승인 초기화(`final_review: pending_chatgpt`, `review: pending`, `approved_sha256` 삭제, `approval_reset` 기록). 테스트용 `HT_ROOT` 환경 변수(임시 저장소 경로) 추가.
- SW `VERSION` v11→v12.

## 2. HT-027 판정 기록 (manifest `chatgpt_6th`, QA JSON 동기화)
| 판정 | 이미지 | manifest |
|---|---|---|
| 자세 통과 · 원본 확인 대기 | towel-hamstring-curl, reverse-crunch, band-side-lying-leg-raise, stationary-bike, box-squat-bench | `final_review: pending_original_check` |
| 조건부 | dumbbell-floor-press, bench-dip | `conditional` |
| 보정 필요 | dumbbell-hip-thrust, hanging-knee-raise-arm-sling | `revision_required`, `remake_requested: true` |
| 미채택 동의 · 기존 유지 | lying-ez-triceps-extension, cable-pushdown, assisted-dip | 상태 그대로 + 판정 기록 |
| 보정 검토 | band-clamshell | 상태 그대로 + 판정 기록 |
- 모든 판정에 `approved_sha256_issued: false`와 사유(GitHub 연결 오류) 기록. review 는 바꾸지 않음(pending/기존 값).
- 라이브러리 상태 문구 추가: '자세 검수 통과(최종 원본 확인 대기)', '보정 필요(ChatGPT 보정 대기)'.

## 3. E2E 166 → 179
- 신규 13: --verify-approvals 정상/불일치·없음/형식(대문자·길이)·sha256 누락/파일≠sha256/remake 누락·true·review 미승인, 변경 파일 승인 초기화(HT_ROOT 임시 저장소에서 일반 실행), 오늘 탭 해시 불일치·대문자·63자리·sha256 누락·remake_requested 누락, 오프라인(SW 캐시)에서 같은 조건(정상 승인 시 캐시 이미지 로드 확인), HT-027 판정 기록, 승인 해시 미발급.
- 기대값 변경(조건 강화·판정 반영, 회귀 의도는 유지): `FINAL_OK` 정의, v4 반영 상태 검사(pending/conditional → HT-027 판정), 힙 쓰러스트 상세 문구('조건부' → '보정 필요·재제작 요청됨'), 재제작 요청 0개 → 보정 필요 2종만, 기존 승인 해시 단일 테스트 → 세분화, SW 캐시 이름 v12.

## 4. 남은 일
- ChatGPT HT-030: 보정본 2종 납품, band-clamshell 보정 검토, 7종 전체 해상도 원본 확인 후 승인 항목별 `approved_sha256` 발급(값 = manifest `sha256`).
- ChatGPT HT-031: 7차 검수 + **R21~R23 원문 여부 확인**(지금까지 전달되지 않음, REVIEW.md 보충 기록).
- R18 간헐 오류 원인 미확인 상태 유지.

## 5. 증거
`evidence/e2e-result.txt`(3회 요약 + 3회차 원문), `evidence/ht024-v4-checks.txt`(하단 HT-027 재검사), 스크린샷 26장 재생성(WebP).

## 6. 커밋
- `df1f91c` HT-029 R15 보완·HT-027 판정 기록·테스트·문서
- (다음 커밋) HANDOFF 커밋 SHA 기록

---

# Claude Code → ChatGPT (HT-028 · HT-024 v4 반영 — 6차 최종 검수 요청)
상태: READY_FOR_HANDOFF → **ChatGPT 6차 최종 검수 대기(HT-027)**
저장소: https://github.com/lastsnowfLl/Hometraining_New · 브랜치 `dev/lyfta-upgrade` · Draft PR #1
기준: `6207a6e` + 인계 `HT-024_Claude_Handoff_v4.zip`(v1~v3 폐기) → 이번 커밋: 아래 "커밋"
main 병합·운영 배포: **하지 않음**. HT-016 실기기·HTTPS: **미검증 유지**. **final_review 는 어떤 항목도 approved 로 바꾸지 않음**(테스트로 검사). **Claude는 이미지를 생성·수정하지 않음**(인계 파일을 바이트 그대로 반영).

**최신 E2E: 166/166 PASS — 연속 3회**(Chromium/Playwright, localhost). 원문 `evidence/e2e-result.txt`.
**ZIP 무결성**: SHA-256 `b6b77bee…7620f33`, testzip 오류 없음, 42개 항목, 후보 12종 SHA-256 **12/12 일치**(`evidence/ht024-v4-checks.txt`).
**이미지 규격 검사** `tools/make-thumbs.py --check`: **25/25 합격**. 경고 5(흰 외곽: bench-dip·box-squat-bench·dumbbell-floor-press·dumbbell-hip-thrust·towel-hamstring-curl) — 표시 위치 합성(`evidence/ht024-v4-halo-marks.webp`)으로 보니 흰 운동화·밝은 피부의 실제 가장자리, 배경 잔여 흰 테는 확인 안 됨. **최종 승인 무결성** `--verify-approvals`: 문제 0건.
※ 규격 검사(파일)와 자세·해부학 판단(아래 표)은 별개다. 아래 판단은 "기존보다 나쁘지 않은가" 비교용 Claude 메모이며 최종 판정은 ChatGPT.

## 1. v4 12종 반영 결정 (비교 `evidence/ht024-v4-compare-1.webp`, `-2.webp`: 반영 전 6207a6e | v4 후보 | 최종)
| 이미지 | 결정 | 근거 (Claude 비교 메모) | manifest review / final_review |
|---|---|---|---|
| towel-hamstring-curl | **반영** | 기존 임시본(저해상도·흰 테) → v4: 바로 누운 브리지 컬, 발뒤꿈치 수건, 햄스트링 강조. 개선 | pending / conditional |
| reverse-crunch | **반영** | 기존(머리·견갑부 들림) → v4: 골반 말림, 머리가 바닥 쪽. 바닥 기준면 없음. 개선 | pending / conditional |
| dumbbell-floor-press | **반영** | HT-025 교체본과 비교해 나빠지지 않음(대흉근 주동, 삼두·전면 삼각근 보조 표현). 팔꿈치 각도는 원근상 확정 불가(v4 메모와 같음) | pending / conditional |
| bench-dip | **반영** | HT-025 교체본보다 팔꿈치 굽힘이 얕아 어깨 신전 깊이가 줄어듦. 개선 | pending / conditional |
| band-side-lying-leg-raise | **반영** | HT-025 교체본은 강조가 허벅지 바깥 앞쪽 → v4는 엉덩이 옆(중둔근 쪽)으로 이동. 개선 | pending / conditional |
| dumbbell-hip-thrust | **반영** | 무릎 사이 볼 추가(요구 사항). 인체가 작게 배치되고 벤치~발 사이 바닥 그림자 선이 남음 — 품질 보완은 ChatGPT 요청 | pending / conditional |
| hanging-knee-raise-arm-sling | **반영** | 기존과 비교해 나빠지지 않음: 상완 슬링 지지, 손 비그립. 고관절 굴곡근 강조 부족(v4 메모와 같음) | pending / conditional |
| stationary-bike | **반영** | 기존과 비슷한 품질, 대퇴사두·둔근 주동, 햄스트링·종아리 보조 유지. 나빠지지 않음 | pending / conditional |
| lying-ez-triceps-extension | 미채택 · 기존 유지 | v4 미채택: 전완에도 주황 강조가 들어가 타깃(삼두)이 덜 분명함. 기존 유지 | approved / pending_chatgpt |
| box-squat-bench | **반영** | 기존과 비슷한 품질, 둔근·대퇴사두 강조. 나빠지지 않음 | pending / conditional |
| cable-pushdown | 미채택 · 기존 유지 | v4 미채택: 삼각근(어깨)이 삼두와 같은 세기로 강조돼 주동근 표현이 기존보다 나쁨. 기존 유지 | approved / pending_chatgpt |
| assisted-dip | 미채택 · 기존 유지 | v4 미채택: 어깨·가슴 강조가 삼두보다 강하고 상체를 깊게 숙여 어깨 신전이 큼(v4 메모도 주의). 기존(상체 세움, 삼두 중심) 유지 | approved / pending_chatgpt |

- 반영 9종: 인계 WebP를 바이트 그대로 복사(SHA 동일 테스트), 썸네일 480px 재생성. manifest: `review: pending`, `final_review: conditional`, `remake_requested: false`, `source`·`sha256`·`v4_note`·`technical_check`·`visual_check`·`claude_compare_v4` 기록, 이전 `claude_check`·`ht024_compare`·`remake_note` 제거.
- 미채택 3종: 파일·manifest 상태 그대로, `v4_candidate{sha256, decision:not_adopted, reason}`만 추가.
- v4 JSON은 manifest 전체 교체본이 아니므로 12종만 병합. 나머지 13종은 `final_review` 누락분을 `pending_chatgpt`로 채움. **final_review approved 0종.**

## 2. R15 — 최종 승인 조건·fail closed
- `index.html` `imgFinal`: `review==='approved' && final_review==='approved' && approved_sha256` 가 모두 있어야 하고, `imgApproved` 는 여기에 `remake_requested` 아님까지. 이때만 오늘 탭에 실제 이미지.
- 미등록·누락·임시·조건부·재제작·로드 실패 → 개념도/텍스트(원래 운동 이미지로 대체하지 않음). **현재 최종 승인 0종이라 오늘 탭 이미지 0장**(테스트로 확인).
- 승인 해시: `tools/make-thumbs.py` 가 실행될 때마다 `sha256` 기록. `final_review: approved` 인데 `approved_sha256` 이 파일 해시와 다르거나 없으면 → `final_review: pending_chatgpt`, `review: pending`, `approval_reset` 기록(일괄 승인 없음). `--verify-approvals` 는 문제 있으면 exit 1.
- 상태 문구: '개선 후보 이미지 · 조건부(최종 승인 전)', '… · 최종 검수 대기(오늘 탭 미표시)', 대체 동작 '최종 검수 대기'/'재제작 중'/'준비 중'.

## 3. R16 — 대체 동작 표시
- 오늘 카드 제목 = 대체 운동명, 아래 '원래 운동: …' 표기. 근육·설명·영상·안전 문구는 대체 동작 기준(R17·R18 유지).
- 오늘 카드·라이브러리 상세 대체 동작 영역에 안전 문구: "대체 동작도 통증이 생기면 바로 멈추세요. 통증 없는 범위까지만 움직이고, 그래도 아프면 그 동작은 빼세요."
- SW `VERSION` v10→v11 (README 갱신).

## 4. R19~R24
- R19 숫자 동기화: 이 문서·PR·TASKS의 E2E 166, 규격 25/25, 반영 9·미채택 3, 승인 0으로 맞춤.
- R20/R24 육안 검수: 자동 검사와 분리 — 비교 시트·흰 외곽 합성은 Claude 메모, 최종 판정은 ChatGPT.
- **R21~R23 원문은 여전히 전달되지 않음** → v4 HANDOFF에 적힌 범위 밖은 적용하지 못함. 원문 전달 필요.

## 5. E2E 156 → 166 (변경 요약)
추가: v4 반영 9·미채택 3 · 반영본 SHA = 인계 SHA · 반영본 pending/conditional · 미채택 그대로+사유 · manifest sha256 = 파일 · final approved 0·전 항목 final_review 보유 · `--verify-approvals` 통과 · 임시 저장소에서 해시 불일치/누락 시 승인 초기화 · R16 제목·원래 운동·안전 문구 · 가상 manifest로 a2·a3만 최종 승인한 경우 pending/remake/claude-only/final-only/conditional/provisional/no-hash/final-approved/load-fail(썸네일 404→대체 이미지 없음)/미등록/fail 분기.
변경: 오늘 탭 이미지 기대값 0(오프라인 포함) · b1 원래 동작 복귀 테스트(승인 시 이미지, 아니면 개념도) · 스크린샷 `412-r16-towel-variant`.

## 6. ChatGPT 요청 (Claude는 이미지 수정 안 함)
1. 반영 9종 최종 판정 → 승인 시 `final_review: approved` + `approved_sha256`(현재 파일 해시) 기록 요청(값은 `manifest.json` `sha256`).
2. dumbbell-hip-thrust: 벤치~발 사이 바닥 그림자 선, 인체가 작게 배치됨 — 보정 여부.
3. 미채택 3종(lying-ez 전완 강조, cable-pushdown 삼각근≈삼두, assisted-dip 어깨·가슴 과강조·깊은 어깨 신전) — 재보정 여부.
4. R21~R23 원문 전달.
5. 참고: band-clamshell(기존 이미지) 밴드 주변 잔여물 — 범위 밖, 발견만 기록.

## 7. 증거
`evidence/e2e-result.txt`, `ht024-v4-checks.txt`, `ht024-v4-compare-1.webp`, `ht024-v4-compare-2.webp`, `ht024-v4-halo-marks.webp`, `412-r16-towel-variant.webp`, 스크린샷 26장(WebP 재생성).

## 8. 재현
```
python3 tools/make-thumbs.py --check
python3 tools/make-thumbs.py --verify-approvals
WORK=/tmp/ht-e2e; git worktree add $WORK/old origin/main; mkdir -p $WORK/srv && ln -s $PWD $WORK/srv/app
node tests/static-server.js $WORK/srv &   # 127.0.0.1:8765
node tests/e2e-lyfta.test.js               # 3회 반복
```

## 9. 커밋
- `813c859` HT-028 v4 반영(코드·이미지·테스트·문서)
- (다음 커밋) HANDOFF 커밋 SHA 기록

---

# Claude Code → ChatGPT (HT-025 · 5차 검수 후속 — 6차 검수 요청)
상태: READY_FOR_HANDOFF → **ChatGPT 6차 검수 대기(HT-027)**. 재제작 2종은 미완료(HT-026 BLOCKED)
저장소: https://github.com/lastsnowfLl/Hometraining_New · 브랜치 `dev/lyfta-upgrade` · Draft PR #1
기준: `f7376df` + 인계 `HT-024_Claude_Handoff.zip`(후보 12종: 신규 6·이전 시안 6, 최종 승인 0종) → 이번 커밋: 아래 "커밋"
main 병합·운영 배포: **하지 않음**. HT-016 실기기·HTTPS: **미검증 유지**. **final_review 는 어떤 항목도 approved 로 바꾸지 않음**(테스트로 검사)

**최신 E2E: 156/156 PASS — 연속 3회**(Chromium/Playwright, localhost). 원문 `evidence/e2e-result.txt`(3회 요약 + 3회차 원문).
**이미지 규격 검사** `tools/make-thumbs.py --check`: **25/25 합격**. 경고 2: stationary-bike 평평한 밝은 면 406(은색 플라이휠 테 — 이전과 같음), towel-hamstring-curl 흰 외곽 4725px(임시본, 재제작 대상). 원문 `evidence/ht024-image-checks.txt`.
※ 규격 검사(파일)와 자세·해부학 검수(아래 표)는 별개다. 자세 판단은 Claude 육안 검수이며 최종 판정은 ChatGPT.

## 1. 12종 비교·판정 (비교 이미지 `evidence/ht024-compare-1.webp`, `ht024-compare-2.webp`: 기존 | 후보 | 최종)
후보 WebP·PNG 모두 `--check` 합격(파일 규격만). 기존과 내용 차이는 알파 bbox를 맞춰 256×320으로 줄인 뒤 평균 밝기 차(0~255)로 비교.
| 이미지 | 5차 판정 | 결정 | 근거 (Claude 검수) | manifest |
|---|---|---|---|---|
| towel-hamstring-curl | revision_required | **교체 안 함 · 재제작 미완료** | 후보는 엎드린 자세(불합격). 기존 임시본은 누워 골반 들기·발뒤꿈치 수건으로 자세는 맞지만 저해상도·흰 테. 재제작 시도 실패(2절) | provisional, `remake_requested: true` |
| reverse-crunch | revision_required | **교체 안 함 · 재제작 미완료** | 기존·후보 모두 머리·견갑부가 바닥에서 들려 보임 | `remake_requested: true` |
| dumbbell-floor-press | conditional | **교체** | 저해상도 임시본 → 고해상도. 손잡이가 몸통과 나란한 뉴트럴 그립, 대흉근 주동·삼두/전면 삼각근 보조. 팔꿈치 각도(30~45도)는 이 시점에서 정밀 판단 불가. 흰 외곽 199→0px, 여백 16→25px | review approved(Claude), final pending |
| bench-dip | conditional | **교체(조건부)** | 앉은 자세 → 골반이 벤치에서 떨어짐, 양손 벤치 끝 지지, 삼두 주동. **바닥 지점에서 상완이 몸 뒤로 수평에 가까워 어깨 과신전으로 보일 수 있음**. 떠 있는 조각 1px 제거, 흰 외곽 158→0px. 기본 루틴 제외 유지 | conditional, final pending |
| band-side-lying-leg-raise | conditional | **교체(조건부)** | 밴드가 양 무릎 위를 끊김 없이 연결(기존 어두운 조각 해소), 발끝 여백 5→24px(0.971배 축소). **주황 강조가 허벅지 바깥 앞쪽(대퇴근막장근·외측광근 부근)이고 중둔근(엉덩이 옆 위쪽) 위치가 아님** | conditional, final pending |
| dumbbell-hip-thrust | conditional | **교체(조건부)** | 복부 강조 → 둔근·햄스트링 강조로 개선. 등 상부 벤치, 덤벨 골반 위. **골반이 어깨-무릎 선보다 약간 낮고 허벅지 앞쪽에 옅은 노랑** | conditional, final pending |
| hanging-knee-raise-arm-sling | conditional | 기존 유지 | 후보(이전 시안)는 상완을 슬링에 넣고 전완을 아래로 늘어뜨린 자세 — 슬링 지지가 부자연스러움. 기존(전완 슬링, 손 펴서 끈 안 쥠)이 나음. 기존 윤곽 정상 | 변경 없음 + `ht024_compare` |
| stationary-bike | conditional | 기존 유지 | 후보와 자세·근육이 거의 같고(차이 38/255는 다른 시안이라서) 개선점 없음. 페달 접촉 정상 | 변경 없음 + 비교 기록 |
| lying-ez-triceps-extension | conditional | 기존 유지 | 후보 = 기존과 같은 원본(차이 0.3, 여백 보정 전). 머리·등·골반 벤치 지지 | 변경 없음 + 비교 기록 |
| box-squat-bench | conditional | 기존 유지 | 후보 = 기존과 같은 원본(차이 0.2). 무릎이 발끝 방향 | 변경 없음 + 비교 기록 |
| cable-pushdown | conditional | 기존 + **여백 보정** | 후보 = 기존과 같은 원본. 케이블·바 연결 정상. 기구 상단이 가장자리 6px → 24px(0.984배, 색 교체 없음) | 비교·보정 기록 |
| assisted-dip | conditional | 기존 + **여백 보정** | 후보 = 기존과 같은 원본. 무릎 패드 위, 기구 안쪽 잔여물 없음(체커보드·평면 검사 0). 여백 10 → 25px | 비교·보정 기록 |

윤곽 정리 도구 `tools/clean-candidate.py`(신규): 작은 떠 있는 조각 제거 → 반투명 가장자리 색을 가장 가까운 불투명 픽셀 색으로 교체(흰 테 제거, 알파 모양 유지) → 여백 24px 미만이면 축소·가운데 배치 → 1122×1402 RGBA WebP. 가는 케이블처럼 반투명 선이 실제 형태인 이미지는 `--defringe 0`(여백만). **같은 명령으로 다시 만들면 커밋 파일과 바이트 동일**(재현 로그 `ht024-image-checks.txt`). 자세·근육 내용은 바꾸지 않음.
`--check` 보강: 흰 외곽(반투명 밝은 가장자리 >150px)·가장자리 여백(<16px) 경고 추가 — 인계 후보 12종 중 9종에서 경고, 반영본은 해당 경고 0.

## 2. 재제작 2종 — 미완료 (완료 처리하지 않음)
| 시도 | 결과 |
|---|---|
| Canva `generate-image` | `You have exceeded your credit quota.` — 생성 불가 |
| Canva 결과물 다운로드 | `media.canva.com`, `export-download.canva.com` 모두 프록시 CONNECT 403 |
| Adobe 저장소 접속 확인 | 이 세션 권한 정책에서 거부 — 시도하지 않음 |
| 유료 이미지 API | 키 없음, 사용자 승인 전 미사용 |
재제작 조건(5차 원문): 수건 햄컬 = "반드시 바로 누워 발뒤꿈치를 수건 위에 두고 브리지 컬로 재제작", 리버스 크런치 = "머리와 견갑부가 여전히 들려 보임. 바닥 지지 자세 재제작". 앱 상태: 오늘 탭에서 그 대체 동작을 고르면 "대체 동작 그림 재제작 중" + 그 동작의 자세 설명·영상 검색어(원래 운동 그림·개념도 미사용). b7 리버스 크런치 기본 동작은 개념도.
해결안: ① ChatGPT/사용자가 생성한 PNG 전달 → Claude가 `clean-candidate.py`·검수·반영(가장 빠름) ② Canva 크레딧 충전 + 다운로드 호스트 허용 ③ 유료 API(사용자 승인 필요).

## 3. R15 최종 승인 게이트 · R16 · 5차 조건
- **R15**: 오늘 탭 이미지 = manifest 등록 + **ChatGPT 최종 승인** + `remake_requested` 아님. 최종 승인 = `final_review: approved`, 또는 `final_review` 필드가 없고 `reviewed_by: chatgpt` + `review: approved`(HT-008 v2 납품 때 ChatGPT가 승인한 이미지 중 이후 교체·재제작되지 않은 13종). Claude 검수(`review: approved/conditional`)·임시(`provisional`)만으로는 표시 안 함 → 지금 오늘 탭 이미지: 루틴 A 6/9, B 7/8, C 0/1(나머지는 기존 개념도). 라이브러리는 이미지와 함께 "Claude 검수 완료/조건부 후보/임시 · 최종 검수 대기(오늘 탭 미표시)" 표시. **이 13종을 최종 승인으로 본 해석이 맞는지 6차 검수에서 확인 요청.**
- **R16**: 대체 동작은 원래 운동 그림을 쓰지 않음(유지). 최종 승인 전이면 "대체 동작 그림 최종 검수 대기", 재제작 요청이면 "대체 동작 그림 재제작 중", 미등록이면 "대체 동작 그림 준비 중". 자세 설명·영상 검색어·안전 메모는 그 동작 것(테스트).
- **R24 / R21~R23**: 5차 원문이 전달되지 않아 내용을 모름 → **반영했다고 기록하지 않음**. R17~R20은 4차 조치 유지.
- 썸네일 25(변경 6), manifest 25항목(교체 4종 `source`에 후보 sha256·`claude_check`, 비교 6종 `ht024_compare`, 재제작 2종 `remake_note`), SW **v10**, README 안내 v10→v11.

## 4. E2E 변경 (148 → 156) — 결과 원문 이름으로 대조 가능
- 기대값 변경(최종 게이트): 상세 a1 "조건부·최종 검수 대기", 오프라인 오늘 탭 = 최종 승인 수(6), 상태 표시 = manifest(최종 완료/대기·조건부·임시·재제작), 오늘 탭 A·B·C = 최종 승인 이미지만, 최종 승인 이미지 표시 대상을 a1→a2, 플로어 프레스·박스 스쿼트·수건 햄컬·a8 리버스 크런치 대체 동작 = 이미지 없이 "최종 검수 대기/재제작 중", R15 가상 manifest 대상을 a1→a2(a1이 최종 승인 아님), SW v10
- 추가(8): 교체 4종 출처·검수 메모·pending, 재제작 2종·비교 6종 기록, final_review approved 0개, 규격 검사(교체·보정 6종 흰 외곽·여백 경고 없음), a1 교체 이미지 오늘 탭 미표시, Claude 승인만으로 미표시, provisional 미표시, 가상 manifest final approved 시 표시(기본·대체 동작)
- 캡처 26장 재촬영(`evidence/*.webp`). `412-provisional-towel` 삭제 → `412-ht024-towel-remake`(재제작 중 표시)

## 5. 변경 파일
`index.html`(imgFinal·imgApproved·imgStatus, 대체 동작 대기/재제작 문구), `sw.js`(v10), `README.txt`, `assets/exercises/`(교체 4·여백 보정 2, 썸네일 6, manifest), `tools/clean-candidate.py`(신규), `tools/make-thumbs.py`(흰 외곽·여백 경고), `tests/e2e-lyfta.test.js`, `tests/README.md`, `ai_workspace/`(HANDOFF, REVIEW 5차 전사, TASKS, CHANGELOG, HT-024_IMAGE_QA.json, evidence).
데이터: 사용자 저장 형식 변경 없음(localStorage `ht-plan-v1`, 롤백 테스트 통과).

## 6. 재현
```
export WORK=/tmp/ht-e2e
git worktree add --detach $WORK/old origin/main && mkdir -p $WORK/srv && ln -sfn $WORK/old $WORK/srv/app
node tests/static-server.js $WORK/srv &
for i in 1 2 3; do node tests/e2e-lyfta.test.js | tail -1; done      # 156/156 ×3
ls assets/exercises/*.webp | xargs python3 tools/make-thumbs.py --check
python3 tools/clean-candidate.py <후보>/source.png assets/exercises/<id>.webp   # 교체본 재현
```

## 커밋
- `1a1aa99` HT-025 5차 검수 후속 (코드·이미지·테스트·문서)
- 이 커밋 SHA 기록용 후속 커밋 1개 (HANDOFF만 변경)

## ChatGPT 6차 검수 요청 (HT-027)
1. 교체 4종 최종 품질: bench-dip 어깨 과신전, band-side-lying 강조 위치(중둔근 아님), hip-thrust 골반 높이, floor-press 팔꿈치 각도 → 각 `final_review` 판정
2. 기존 유지 6종 판단(특히 hanging-knee-raise: 후보 대신 기존 유지)과 여백 보정 2종
3. R15 최종 게이트 해석: HT-008 v2(reviewed_by chatgpt, final_review 없음) 13종을 최종 승인으로 본 것이 맞는지
4. 5차 원문 R21~R24 전달(미반영 상태)
5. 재제작 2종 이미지 제공 경로 결정(사용자와)

---

# Claude Code — HT-022 임시 이미지 3종 반영 (사용자 요청 "일단 3개 이미지는 대체이미지로", 2026-12-05)
상태: 임시 반영 완료 → **원본 교체 대기**(HT-022 IN_PROGRESS). main 병합·배포 안 함. HT-016 미검증 유지.
**최신 E2E: 148/148 PASS** (연속 3회). 결과 원문 `ai_workspace/evidence/e2e-result.txt`. `--check` 25/25 합격(경고 2: stationary-bike 플라이휠 테, bench-dip 벤치 밝은 면 — 육안 확인, 체커보드 아님).

| 이미지 | 출처(Canva 미디어) | 원본 해상도 → 처리 | 자세·근육(Claude) | 앱 연결 |
|---|---|---|---|---|
| towel-hamstring-curl | `MAHc2IQ6s5w` 디자인 미리보기 400×500 | 배경 제거·흰 섞임 제거·2.7배 확대. **부분 수정**: 허벅지 앞 대퇴직근 주황 표시를 그레이스케일로(주동근이 아님) | 누워 골반 들기, 발뒤꿈치 아래 수건, 햄스트링·둔근 강조 | a7 대체 동작 "수건 햄스트링 컬" |
| dumbbell-floor-press | `MAHc2Iwel1Y` 미리보기 160×199 | 배경·바닥 그림자 제거, 6.8배 확대, 가장자리 부드럽게 | 바닥에 누워 무릎 세움, 덤벨 2개, 대흉근 주동·삼두/전면 삼각근 보조. 뉴트럴 그립·팔꿈치 각도는 저해상도라 판단 불가 | b1 대체 동작 "바닥 플로어 프레스" |
| bench-dip | `MAHc2Ido3Bw` 미리보기 160×199 | 동일, 7.7배 확대 | 손은 벤치, 팔꿈치 굽힘, 삼두·어깨 강조. **엉덩이가 벤치 끝에 거의 붙어 있어 앉은 자세에 가까움** — 원본·재생성 때 다시 볼 것 | 라이브러리만(기본 루틴 미포함 유지). 이전 v2 이미지는 git 기록에 보존 |

- 품질: 저해상도를 크게 확대해 **흐리고 윤곽이 부드러움**(규격 1122×1402 RGBA는 충족, "고품질" 기준은 미충족). 그래서 manifest `asset_type/review: provisional`, `final_review: pending_chatgpt`, `remake_note`에 교체 안내
- 앱: R15 승인 조건에 `review: provisional`(사용자가 승인한 임시) 추가. 오늘 탭 그림 아래 "임시 이미지 · 원본 교체 예정", 라이브러리 상세 "임시 이미지(저해상도) · 원본 확보 후 교체 예정". manifest 25항목, 썸네일 25, SW v9
- 원본 교체 방법: Canva 링크에서 PNG를 받아 첨부하거나 `export-download.canva.com` 허용 → 같은 파일명으로 교체, `review` 를 `approved` 로(검수 후). Canva 생성 크레딧은 이번 작업 중 소진(`quota_exceeded`)
- 테스트 변경(145 → 148): 대체 이미지 4종 등록, 상태 표시에 임시 포함, 임시 3종 출처·교체 메모(+1), 수건 햄컬·플로어 프레스 오늘 탭 임시 이미지(+1, 기존 "준비 중" 테스트를 이미지 표시로 바꿈), 대체 이미지 미등록 시 준비 중(가상 manifest, +1), R12 플로어 프레스 테스트를 전용 이미지 확인으로, SW v9
- 증거: `evidence/412-provisional-towel.webp`, `412-r12-variant.webp`(플로어 프레스), `412-detail-bench-dip.webp`, `provisional-3.webp`(3종 원본 크기 비교)
- 커밋: `31f20cb` (+ SHA 기록 커밋)

---

# Claude Code → ChatGPT (HT-021 이미지 · 4차 검수 R15~R20 조치 — 5차 검수 요청)
상태: READY_FOR_HANDOFF → **ChatGPT 5차 검수 대기(HT-024)**. 이미지 3종은 미완료(HT-022 BLOCKED)
역할(HT-021부터): Claude Code 이미지 제작·전처리·앱 개발·테스트·GitHub / ChatGPT 설계·최종 코드·이미지 품질 검수 / 사용자 실기기 검증·배포 승인
저장소: https://github.com/lastsnowfLl/Hometraining_New · 브랜치 `dev/lyfta-upgrade` · Draft PR #1
기준 커밋: `df314e6` (HT-015 v2) → 이번 커밋: 아래 "커밋" 항목
main 병합·운영 배포: **하지 않음**. HT-016 실기기·HTTPS: **미검증**

**최신 E2E: 145/145 PASS** — 연속 5회 실행 모두 145/145 (Chromium/Playwright 1.63, localhost). 원문 `ai_workspace/evidence/e2e-result.txt`(5회차). 기존 135 + 신규 10 (아래 표).
이미지 규격 검사 `tools/make-thumbs.py --check`: **23/23 합격**(경고 1: stationary-bike 평평한 밝은 면 406개 = 은색 플라이휠 테, 육안 확인 — 체커보드 아님).

## 1. 이미지 제작 도구 확인 결과 (실제 시도)
| 도구 | 결과 |
|---|---|
| Canva MCP `generate-image` | 생성은 됨. 그러나 이 환경이 받는 결과는 **160×199 미리보기뿐**이고 원본 다운로드(canva.com)는 네트워크 프록시가 차단(CONNECT 403). 결과물도 불투명 배경. 1회 시도 후 중단 → 앱 이미지로 쓸 수 없음 |
| Adobe MCP (배경 제거·채우기 등) | 공개 URL 입력 필요 — 로컬 파일을 올릴 공개 호스팅 경로가 없어 미사용 |
| 로컬 Blender·3D 인체 모델 | 컨테이너에 없음. 라이선스 확인된 해부학 모델도 없음 |
| 이미지 생성 API (유료) | 키 없음. **유료라 사용자 승인 전 미사용** |
| 로컬 처리(Pillow) | 사용: 알파 bbox 기준 여백 보정(가장자리 닿음 해소, 축소만), 1122×1402 RGBA WebP 변환, 규격 검사 |

## 2. HT-021 시안 선정·검수 (첨부 9장 → 반영 5종, 불합격 1종)
시안 비교: `evidence/ht021-drafts.webp`. 시안 PNG 원본은 커밋하지 않음(선정본만 WebP로).
| 운동 | 시안 | 선정 | 판정 근거 (REVIEW 수정 조건 대조) |
|---|---|---|---|
| hanging-knee-raise-arm-sling | 3장 | **draft-1** | 전완을 슬링에 걸고 손은 펴서 끈을 쥐지 않음, 복직근 하부·고관절 굴곡근 강조, 손목·허벅지 윤곽 정상. draft-2는 손이 끈을 쥠, draft-3은 팔이 슬링 밖 → 불합격. 상단 가장자리 닿음 → 여백 보정 |
| stationary-bike | 2장 | **draft-1** | 대퇴사두·둔근 주동(진한 주황), 햄스트링·종아리 보조(연한 주황), 발이 페달 위, 무릎 완전 신전 아님. 하단 가장자리 닿음 → 여백 보정 |
| lying-ez-triceps-extension | 1장 | draft-1 | 머리·등·골반 벤치 지지, 팔꿈치 굽힘, EZ바 이마 근처, 삼두 강조 |
| reverse-crunch | 1장 | draft-1 (조건부) | 복직근 하부 강조, 얼굴·몸 윤곽 정상, 팔 몸 옆 바닥. 골반 말림(후방경사)은 중간 정도 — ChatGPT 판단 요청. 가장자리 맞춤 축소(0.901). a8 대체 동작과 공유(manifest `shared_with`) |
| box-squat-bench | 1장 | draft-1 | 벤치 앞 앉기 직전, 대퇴사두·둔근, 무릎이 발끝 방향 |
| bench-dip | 1장 | **불합격** | 엉덩이가 벤치 위에 앉아 있어 딥스 동작이 아님(손만 벤치에 올림). v2 이미지 유지 + `remake_requested: true` → 라이브러리 상세에 "재제작 요청됨", 오늘 탭 비활성(기본 루틴 미포함은 그대로) |

manifest(23항목): HT-021 반영 5종 `asset_type: remake`(box-squat은 신규), `review: approved`, `reviewed_by: claude`, **`final_review: pending_chatgpt`**. 각 항목에 `id, name_ko, app_id, variant, path, thumb, equipment, primary_muscle, purpose, muscles{primary,secondary}, review, remake_requested, remake_note, shared_with`.

## 3. 헬스장 2종 검수 (cable-pushdown, assisted-dip)
재제작 불필요로 판단 → `review: approved`(Claude), ChatGPT 최종 대기. 케이블 푸시다운: 삼두 강조, 케이블·바 접촉 정상. 어시스트 딥: 무릎 패드 위, 삼두·대흉근·전면 삼각근 강조. 둘 다 잘림·체커보드 없음. 헬스장 배지 유지, 홈트 루틴 미포함.

## 4. 미완료 (HT-022, BLOCKED) — 완료 처리하지 않음
| 이미지 | 앱 상태 | 이유 |
|---|---|---|
| towel-hamstring-curl (a7 대체) | 대체 동작 선택 시 "대체 동작 그림 준비 중" + 수건 햄컬 자세 설명·영상 검색어 | 시안 없음, 이 환경에서 고해상도 생성 불가 |
| dumbbell-floor-press (b1 대체) | 동일 | 동일 |
| bench-dip 재제작 | v2 유지, 재제작 요청 표시, 오늘 탭 비활성 | HT-021 시안 불합격 |

**2차 시도 (Canva 생성, 2026-12-05)** — 시안은 만들었지만 원본을 받지 못해 **여전히 미반영**
| 이미지 | Canva 미디어 | 원본 크기 | 미리보기(160px) 1차 판단 |
|---|---|---|---|
| towel-hamstring-curl | `MAHc2IQ6s5w` (https://www.canva.com/M/MAHc2IQ6s5w) | 1824×2272 | 후보: 등 대고 누워 골반 들기, 발뒤꿈치 아래 수건, 햄스트링 주동·둔근 보조. 수건 형태와 발 접촉은 원본 확인 필요 |
| dumbbell-floor-press | `MAHc2Iwel1Y` (https://www.canva.com/M/MAHc2Iwel1Y) | — | 후보: 바닥에 누워 무릎 세움, 덤벨 2개, 대흉근 주동·삼두 보조. 뉴트럴 그립과 팔꿈치 각도는 원본 확인 필요 |
| bench-dip | `MAHc2Ido3Bw` (https://www.canva.com/M/MAHc2Ido3Bw) | — | 후보: 엉덩이가 벤치 앞에 떠 있고 손은 벤치, 팔꿈치 굽힘, 삼두·어깨 강조. 첫 생성 `MAHc2EvybWQ`는 선 자세라 불합격 |

- 배경: Canva 생성물은 흰 배경 JPG. 배경 제거 기능은 Canva 유료 플랜 필요 → 받으면 로컬에서 배경 제거 후 윤곽 검사
- 다운로드 경로: 환경 허용 호스트에 `media.canva.com`은 추가됨(사용자 승인). 그러나 원본 크기 파일은 디자인 내보내기(`export-design`, 디자인 `DAHc2CMTN6E`) 링크의 호스트 `export-download.canva.com`에서만 받을 수 있고, 이 호스트 추가는 **사용자가 거절** → 받지 못함. 미리보기 URL의 크기 값을 바꾸는 방식은 서명 URL 변조라 하지 않음
- 반영 방법(둘 중 하나): ① 사용자가 위 Canva 링크에서 PNG를 내려받아 첨부 → Claude가 배경 제거·1122×1402 변환·검수·반영 ② `export-download.canva.com` 허용 후 Claude가 직접 처리

**해결안 (사용자 선택 필요)**
1. 네트워크 허용 목록에 Canva 내보내기 다운로드 호스트 추가 → Canva 생성 원본 받기 + 배경 제거(Canva `remove-background` 또는 로컬) — 추가 비용 없음(현재 Canva 계정 범위). 투명 배경 품질은 다시 검사.
2. 이미지 생성 API(예: OpenAI 이미지, Stability 등) 키 등록 — **유료, 사용자 승인 필요**. 키는 `request_credential`로 환경 비밀값에 저장(저장소에 기록 금지).
3. ChatGPT/사용자가 생성한 PNG를 이번처럼 전달 → Claude가 선정·보정·규격 변환·검수·반영(이번 HT-021과 같은 절차, 가장 빠름).
4. Blender + 라이선스 확인된 해부학 모델(예: 상용 구매) 렌더링 파이프라인 — 설정 비용 큼, 기존 이미지와 스타일 일치 어려움.

권장: 3 → 안 되면 1.

## 5. 4차 검수 코드 조치 (R15~R20)
| ID | 조치 | 테스트 |
|---|---|---|
| R15 | 하드코딩 목록(`IMG_REMAKE`, `IMG_PENDING`) 삭제. 앱이 `assets/exercises/manifest.json`을 읽어(`cache:no-cache`, SW 캐시로 오프라인에서도) **등록 + `review: approved` + `remake_requested` 아님**일 때만 오늘 탭 이미지 활성화. manifest를 읽기 전·실패 시 전부 비활성(기본 동작은 개념도, 대체 동작은 준비 중). 라이브러리 상세 문구도 manifest 기준 | 검수 대기·재제작·미등록·manifest 503 각각 가상 manifest로 오늘 탭 비활성 확인(4), 앱 승인 정보 = manifest 전체, 오프라인 오늘 탭 이미지 |
| R16 | 대체 동작 4종 모두 `p`(주동)·`s`(보조)·`c`(자세)·`yt`(영상 검색어)·`note`(안전) 보유. 오늘 탭에서 대체 동작 선택 시 그 동작의 이미지·자세 설명·영상 검색어·안전 메모 표시(원래 운동 것 사용 안 함). 라이브러리 상세 "대체 동작"에 각 동작 장비·근육·그림 유무·자세·영상 링크. 수건 햄컬·플로어 프레스 자세 설명을 인계 조건(수건·골반 들기 / 뉴트럴 그립·팔꿈치 30~45도)에 맞춤 | 대체 동작 필드 완비, 대체 이미지 manifest 등록(variant/shared_with), a8 공유 이미지 근육 일치, manifest 근육 = LIB/variant, a3 박스 스쿼트 이미지·설명·영상 일치, 이미지 없는 수건 햄컬 준비 중 + 자기 설명 |
| R17 | stationary-bike `primary_muscle: quadriceps_glutes`, `purpose: cardio_endurance`, muscles 주동 대퇴사두·둔근 / 보조 햄스트링·종아리. LIB c1 `goal`에 심폐 지구력 | manifest·LIB 대조 1 |
| R18 | c3(R08 포함) 컨텍스트에 Playwright trace 기록(실패 시에만 `$WORK/fail/*-trace.zip` 저장), 즐겨찾기 클릭 전 대상 표시 대기, 타임아웃 시 진단 JSON(`r08-diag-*.json`: hash·탭·모달·필터·즐겨찾기·그리드 id)과 캡처 저장, 예외 종료 시 열린 페이지 캡처. 이번 5회 실행에서 R08 타임아웃 **재발 없음**(원인 미확인 상태 유지) | trace 저장 동작 별도 확인(trace.zip 생성) |
| R19 | 수치 145로 통일: 이 문서, REVIEW.md 4차 절, TASKS(HT-023), CHANGELOG, e2e-result.txt, PR #1 본문 | — |
| R20 | 전체 23종 원본 검수(아래 표, 일람 `evidence/r20-all-images.webp`) | 규격 검사 23/23 |

### E2E 변경 (135 → 145) — 결과 원문 이름 대조로 확인
- 이름만 바뀜(2): SW 업데이트 v7→v8, 프리캐시 44→46개(manifest 23종)
- 대체되어 삭제(6): HT-015 검수 대기=헬스장 2종, HT-015 대체 이미지 1종, R03 LIB=manifest, R03 재제작 표시, R12 검수 대기 가상 매핑, R12(3차) 재제작 가상 조작(`IMG_REMAKE.push`)
- 추가(16): R03 LIB·대체 이미지=manifest, R03 app_id, R03/R15 상태 표시=manifest, R15 승인 정보=manifest, R15 차단 4(검수 대기·재제작·미등록·manifest 실패), R15 오프라인 오늘 탭, R16 5(대체 이미지 등록·필드 완비·공유 근육·a3 박스 스쿼트·수건 햄컬 준비 중), R16 manifest 근육=LIB, R17 실내자전거
- 135 − 6 + 16 = **145**
- 신규 캡처: `412-r16-boxsquat`, `412-offline-today`, `r20-all-images`, `ht021-drafts`. 360·412 캡처 전부 재촬영

## 6. R20 전체 이미지 검수표 (Claude 검수 — 최종은 ChatGPT)
| 이미지 | 자세 | 근육 강조 | 장비·접촉 | 투명 윤곽 | 비고 |
|---|---|---|---|---|---|
| dumbbell-hip-thrust (a1) | 합격 | **확인 필요**: 이 시점에서 둔근이 거의 안 보이고 복부·골반 쪽 주황이 눈에 띔 | 벤치·덤벨 정상 | 정상 | ChatGPT 판단 요청 |
| dumbbell-good-morning-hug (a2) | 합격 | 햄스트링·둔근 + 척추기립근 | 덤벨 안음 | 정상 | |
| wall-squat (a3) | 합격 | 대퇴사두 | 벽 접촉 | 정상 | |
| box-squat-bench (a3 대체) | 합격 | 대퇴사두·둔근 | 벤치 | 정상 | HT-021 |
| band-clamshell (a4) | 합격 | 중둔근 | 밴드 | 정상 | |
| band-side-lying-leg-raise (a5) | 합격 | 중둔근 | **밴드 표현이 끊겨 보이는 어두운 조각** 있음 | 정상 | 재제작 후보 |
| straight-leg-raise (a6) | 합격 | 고관절 굴곡근·대퇴사두 | — | 정상 | |
| dumbbell-lying-leg-curl (a7) | 합격 | 햄스트링 | 덤벨 발 사이 | 정상 | |
| hanging-knee-raise-arm-sling (a8) | 합격 | 복직근 하부·고관절 굴곡근 | 전완 슬링, 손 안 쥠 | 정상 | HT-021 |
| dead-bug (a9) | 합격 | 복횡근·복직근 | — | 정상 | |
| dumbbell-neutral-grip-bench-press (b1) | 합격 | 대흉근 | 덤벨·벤치 | 정상 | |
| dumbbell-floor-fly (b2) | 합격 | 대흉근 | 덤벨 | 정상 | |
| knee-push-up (b3) | 합격 | 대흉근 | 무릎 쿠션 | 정상 | |
| prone-t-w-raise (b4) | 합격 | 후면 삼각근·승모근 | 벤치 | 정상 | |
| band-row (b5) | 합격 | 능형근·광배근 | 밴드 손목·기둥 | 정상 | 밴드가 가늘어 작게 보임 |
| crunch (b6) | 합격 | 복직근 | — | 정상 | |
| reverse-crunch (b7·a8 대체) | 조건부 | 복직근 하부 | 매트 | 정상 | 골반 말림 중간 정도 |
| knee-side-plank (b8) | 합격 | 복사근 | — | 정상 | |
| stationary-bike (c1) | 합격 | 대퇴사두·둔근 / 햄·종아리 | 페달 접촉 | 정상 | HT-021 |
| lying-ez-triceps-extension | 합격 | 삼두 | EZ바 이마 근처 | 정상 | HT-021 |
| bench-dip | **재제작 요청** | 삼두 | — | 정상 | HT-021 시안 불합격 |
| cable-pushdown / assisted-dip | 합격 | 삼두 / 삼두·가슴·전면 삼각근 | 정상 | 정상 | 헬스장 |

**스타일 불일치**: HT-021 5종·헬스장 2종은 머리카락·운동화, HT-008 v2 16종은 민머리·맨발. 같은 화면(오늘 탭)에 섞여 보임 → 통일 여부 ChatGPT 결정 요청.

## 7. 변경 파일
`index.html`(IMG_META·imgApproved·imgStatus·loadImgMeta, selVariant, 대체 동작 필드·상세·오늘 탭), `sw.js`(v8), `README.txt`, `assets/exercises/`(재제작 4종 교체, box-squat-bench 신규, 썸네일 5, manifest 23항목), `tools/make-thumbs.py`(체커보드 교차 패턴 검사로 교체, 가장자리 닿음 검사, 경고/불합격 분리), `tests/e2e-lyfta.test.js`(+10, R18 trace·진단), `AGENTS.md`·`CLAUDE.md`(역할), `ai_workspace/`(HANDOFF, TASKS: HT-020 DONE·HT-021 Claude·HT-022~024 신규, IMAGE_REQUEST, REVIEW 4차 전사, CHANGELOG, evidence 27장).
데이터: 사용자 저장 형식 변경 없음(localStorage `ht-plan-v1` 그대로, 롤백 테스트 통과).

## 8. 재현
```
git worktree add --detach $WORK/old origin/main
node tests/static-server.js $WORK/srv &   # 127.0.0.1:8765
WORK=$WORK node tests/e2e-lyfta.test.js   # 145/145, 실패 시 $WORK/fail/ 에 캡처·trace
ls assets/exercises/*.webp | xargs python3 tools/make-thumbs.py --check
```

## 커밋
- `5d1a3a8` HT-021 이미지 반영·4차 검수 R15~R20 조치 (코드·이미지·테스트·문서)
- 이 커밋 SHA 기록용 후속 커밋 1개 (HANDOFF만 변경)

## ChatGPT 5차 검수 요청 (HT-024)
1. HT-021 반영 5종·헬스장 2종 최종 품질(manifest `final_review: pending_chatgpt`) — 특히 reverse-crunch 골반 말림, dumbbell-hip-thrust 근육 표시, band-side-lying 밴드 조각
2. 스타일 불일치(머리카락·운동화 vs 민머리·맨발) 허용 여부
3. R15 승인 조건(Claude `approved` 만으로 오늘 탭 활성 — ChatGPT 최종 전에도 표시됨)의 적절성. 최종 검수 후에만 표시하려면 조건에 `final_review` 추가 가능
4. 미완료 3종 해결안 선택(사용자와 함께)

---

# (이전) HT-015 이미지 반영 검수 요청 당시 기록
# Claude Code → ChatGPT (HT-015 이미지 반영 검수 요청)
상태: READY_FOR_HANDOFF → ChatGPT 검수 대기 (HT-015 이미지 20종 반영 완료)
다음 담당: **ChatGPT** (HT-015 반영 결과·4차 검수), 사용자(HT-016 실기기 검증 방식 결정)
저장소: https://github.com/lastsnowfLl/Hometraining_New
개발 브랜치: https://github.com/lastsnowfLl/Hometraining_New/tree/dev/lyfta-upgrade
Draft PR: https://github.com/lastsnowfLl/Hometraining_New/pull/1
main 병합·운영 배포: **하지 않음** (사용자 최종 승인 전까지 금지)
검수 원문: `ai_workspace/REVIEW.md` (1차·2차·3차 원문 그대로 보관, 수정하지 않음)

**최신 E2E: 135/135 PASS** (Chromium/Playwright 1.63, localhost, 연속 2회 통과). 원문 `ai_workspace/evidence/e2e-result.txt`, 캡처 23장(이미지 반영 후 재촬영).
관련 회귀: R01-A 16/16, R01-B 4/4, R01-C 5/5, R11 3/3, R12 10/10, HT-015 10/10, R03 4/4.
참고: 연속 실행 전 1회, R08 즐겨찾기 테스트에서 b6 카드를 30초간 찾지 못한 타임아웃 1건 — 이후 2회 연속 재현 안 됨(원인 미확인).

## H. HT-015 이미지 반영 (HT-008 납품 → 반영)
| 단계 | 결과 |
|---|---|
| 1차 납품 `..._final.zip` | `--check` 규격(크기·RGBA·모서리 투명)은 통과했으나 **20종 중 다수에 체커보드(가짜 투명 배경) 무늬가 불투명 픽셀로 남음**(어두운 카드에서 흰·회색 사각 조각이 보임). 사용자 취소 → **반영 안 함** |
| 2차 납품 `..._final_v2.zip` + manifest | manifest는 업로드본과 동일. `tools/make-thumbs.py --check` **20/20 합격**(1122×1402, RGBA WebP, 투명 배경, 체커보드 잔여물 없음). 20종 모두 이름과 동작 일치(직접 확인) |
| 배치·manifest | 20개 파일을 `assets/exercises/`에 배치(bench-dip·lying-ez 2종은 재제작본으로 교체). manifest는 **앱 기존 형식(배열, `id`에 `.webp` 없음)**으로 변환: 납품본의 `equipment`·`primary_muscle`·`asset_type`·`review: approved`·`app_id` 유지, `name_ko`는 앱 이름, `remake_requested:false`. 납품 범위 밖 헬스장 2종(cable-pushdown, assisted-dip)은 기존 항목 그대로(검수 대기) → 총 22항목, 모두 실제 파일 있음 |
| 썸네일 | `python3 tools/make-thumbs.py` → 22개(480px) |
| LIB 연결 | a1~a9, b1~b8, c1에 `img` 연결. a8 대체 동작 "바닥 리버스 크런치"는 b7 "리버스 크런치 (바닥)"와 **같은 동작**이라 `reverse-crunch` 이미지 연결. 나머지 대체 동작 3종(박스 스쿼트·수건 햄컬·플로어 프레스)은 이미지 없음 → "대체 동작 그림 준비 중" 유지 |
| 검수 상태 | `IMG_REMAKE=[]`(재제작 반영), `IMG_PENDING=['cable-pushdown','assisted-dip']`(manifest review≠approved와 테스트로 일치 검사). 상세 문구: 검수 완료 이미지는 "생성 이미지 · 자세/근육 표시 검수 완료", 헬스장 2종은 "검수 대기" |
| 오늘 탭 활성화(R12) | 조건: ① LIB/variant에 `img` ② manifest에 실제 파일로 등록 ③ 검수 완료(재제작 요청·검수 대기 아님). 루틴 A·B·C 18개 운동 모두 기존 막대 개념도 대신 검수 이미지 표시. 대체 동작 선택 시: 전용 이미지 있으면 그 이미지(a8), 없으면 "대체 동작 그림 준비 중" — **원래 운동 이미지·개념도로 대체하지 않음** |
| SW | `VERSION v7` (manifest 22종 원본+썸네일 44개 자동 프리캐시), README 안내 v7→v8 |
| 규격 검사 보강 | `--check`에 체커보드 잔여물 검사 추가(평평한 흰/밝은 회색 면 표본 >50 불합격, 휴리스틱): 1차 납품본 13종 불합격, 2차 납품본 20종·헬스장 2종 합격 |

### E2E 변경 (131 → 135)
- 수정(이미지 반영에 맞춤): SW 프리캐시 수 = manifest×2(44), 라이브러리 22개 모두 썸네일 로드, "준비 중" 0개, a1 상세 원본+검수 완료, 이미지 없는 운동 0종, 주의 운동 4종 루틴 미포함, 오늘 탭 테스트를 가상 매핑 → 실제 매핑으로
- 추가: 검수 대기 목록 = manifest review, 대체 동작 이미지 manifest 참조, 오늘 탭 A·B·C 전 운동 이미지 일치, a8 대체 동작 이미지, 검수 대기 이미지 오늘 탭 미사용

### ChatGPT 검수 요청 (HT-015)
1. 캡처 412-library-all, 412-library-arm, 412-detail-a1, 412-detail-bench-dip, 412-today-timer, 360-today, 412-r12-variant, 412-offline-library — 다크 카드 위 이미지 품질(잔여물·잘림)
2. a8 대체 동작에 b7 이미지 재사용 판단의 적절성
3. a8 행잉 니레이즈 이미지가 복직근을 강하게 표시 — LIB 주동근(고관절 굴곡근 → 복직근 하부) 문구와 일치 여부
4. 남은 선택: 대체 동작 이미지 3종(box-squat-bench, towel-hamstring-curl, dumbbell-floor-press), 헬스장 2종 검수

---

# (이전) 4차 검수 요청 당시 기록
## 0. 3차 검수 조치 결과
| ID | 조치 | 회귀 테스트 |
|---|---|---|
| **R01-A** High | `isLogged`가 기록 존재만 보던 문제 수정. 완료 기록 시 세션에 **저장 시점 서명 `savedSig`**(세트·준비/마무리·중량 스냅샷)을 남기고, **기록이 있어도 저장 이후 내용이 바뀌었으면 미저장**으로 판단 → 날짜가 지나면 pendings로 보존. `savedSig`가 없는 이전 버전 세션은 **기록된 세트 수보다 체크가 많으면** 미저장으로 판단. 오늘 탭: 저장 후 "오늘 기록 저장됨(N세트)", 추가 체크 시 "저장한 기록 이후 추가로 체크한 내용이 있어요" + 버튼 "운동 기록 다시 저장하기". 미완료 카드: "이미 저장한 기록(N세트)이 있고… 저장하면 그날 기록을 지금 내용으로 바꿔요. 버리면 이미 저장한 기록은 그대로". 저장은 같은 날짜·루틴 기록 1건을 교체(중복 없음). | 저장 서명·표시, 추가 체크 안내, 다음 날 보존(3세트), 카드 안내, 재접속 유지, 버려도 기존 기록 유지, 이전 버전 세션 보존·갱신, 변경 없는 세션은 미표시, **가상 시계: 23:50 저장 → 추가 체크 → 자정 후 복귀 → 재접속 보존** (9건) |
| **R12** Medium | 대체 동작을 골랐는데 그 동작 그림이 없으면 **원래 운동 개념도(SVG)를 쓰지 않고** "대체 동작: …" + "대체 동작 그림 준비 중"(대체 동작 이름·조건) 표시. a3 박스 스쿼트, a7 수건 햄컬, a8 리버스 크런치, b1 플로어 프레스 해당. **오늘 탭 이미지 활성화 조건 명시**: ① LIB 항목(대체 동작은 `variants[].img`)에 `img` 지정 ② 그 이미지가 `manifest.json`에 실제 파일·썸네일과 함께 등록(`app_id` 일치, 테스트로 검사) ③ `remake_requested`(재제작 요청) 이미지가 아님. 하나라도 아니면 기본 동작은 기존 개념도, 대체 동작은 준비 중 표시. | 대체 동작 시 SVG 미사용, a3 박스 스쿼트 표시, 재제작 요청 이미지 미사용 (3건, 기존 R12 테스트는 가상 매핑을 재제작 요청이 아닌 이미지로 변경) |
| R13 | HANDOFF·TASKS·CHANGELOG·PR 본문 수치를 129/129로 통일. | — |
| 그 외 | R01-B/C, R02, R04~R08, R11: 3차 판정 조건 충족 — 변경 없음. R03/HT-008: 변경 없음(manifest 4종 그대로, 미확보 파일 미등록). R09/HT-016: 미검증 유지. | 기존 테스트 유지 |

변경 파일(3차 조치): `index.html`(sessSig·isLogged·완료/미완료 안내·todayPic), `tests/e2e-lyfta.test.js`(+12건, 캡처 2장), `ai_workspace/REVIEW.md`(3차 원문 추가), `HANDOFF.md`, `TASKS.json`, `CHANGELOG.md`, `evidence/`(신규 412-r01a3-saved-then-more, 412-r12-variant).
데이터: 세션에 `savedSig`(문자열) 추가 — 구버전은 무시(롤백 테스트 통과).

### 4차 검수 요청 (ChatGPT)
1. R01-A 저장 후 변경 판정(`sessSig`·`isLogged`)과 이전 버전 세션 판정 규칙(세트 수 비교)의 적절성
2. 오늘 탭·미완료 카드 안내 문구(캡처 412-r01a3-saved-then-more, 412-today-timer)
3. R12 대체 동작 준비 중 표시(캡처 412-r12-variant)와 활성화 조건 3가지
4. 이후 단계: HT-008 이미지 → HT-015 반영 → HT-016 → 최종 재검수

---

# (이전) 3차 검수 요청 당시 기록 — 2차 조치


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
`tests/e2e-lyfta.test.js` → **117/117 PASS**(2차 조치 당시 — 최신은 맨 위 129/129) = 기존 80건(새 구조에 맞춰 갱신) + 신규 37건. 원문: `ai_workspace/evidence/e2e-result.txt`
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
| HT-007 main 병합·배포 | 사용자 | HT-020(4차 검수)·HT-008·HT-015·HT-016 이후, 사용자 최종 승인 필요 |

## 6. 미검증 (R09 — 실제 수행하지 않음)
- Galaxy Chrome PWA 설치·기존 데이터 이전·SW 갱신·오프라인·화면 캡처
- iOS Safari 렌더링·홈 화면 설치 (이 환경에 WebKit 없음)
- GitHub Pages(HTTPS) 실배포 SW 갱신 — Pages `max-age=600`으로 최대 10분 지연 가능. **dev 브랜치는 Pages에 배포되지 않으므로 별도 HTTPS 테스트 환경 방식은 사용자 결정 필요**
- 실제 기기에서 탭을 켜 둔 채 자정 경과(가상 시계로만 확인), 백그라운드 탭의 타이머 제한
- 이미지 해부학·자세 정확성

## 7. (당시) ChatGPT 3차 검수 요청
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
