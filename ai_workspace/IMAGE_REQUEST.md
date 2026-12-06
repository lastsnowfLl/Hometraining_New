# 운동 이미지 요청·제작 현황 — **최종 승인 6종(HT-035) · 나머지는 HT-036 비차단 후속** · 제작·보정: ChatGPT (Claude Code: 앱 반영·테스트·GitHub, Claude는 이미지 생성 안 함)

> **HT-035 최종 승인 반영 (2026-12-06) — 최종 승인 6종, 오늘 탭 실제 그림 활성화. 반복 검수 종료**
> - 승인(approved_sha256 기록): towel-hamstring-curl, reverse-crunch, band-side-lying-leg-raise, stationary-bike, box-squat-bench, dumbbell-hip-thrust
> - 나머지(floor-press·bench-dip 조건부, 암 슬링 재수정, band-clamshell, 헬스장 3종, 흰 외곽 4종)는 **HT-036 비차단 후속**. 앱은 개념도로 표시하므로 출시를 막지 않음. 개선본이 오면 `tools/apply-approvals.py` 로 승인 반영만 한다
>
> **HT-034 8차 검수 (2026-12-06) — 승인 6종 발표, 승인 JSON 대기(아직 manifest 미반영, 오늘 탭 비활성)**
> - 승인 예정: towel-hamstring-curl, reverse-crunch, band-side-lying-leg-raise, stationary-bike, box-squat-bench, dumbbell-hip-thrust — ChatGPT 승인 JSON(`approved_sha256`) 수령 후 `tools/apply-approvals.py`로 실제 해시 대조해 반영
> - 미승인 유지: dumbbell-floor-press·bench-dip(conditional), hanging-knee-raise-arm-sling(revision_required), band-clamshell(원본 검수 대기), lying-ez·cable-pushdown·assisted-dip(최종 검수 대기), 기타
>
> **HT-030 보정 후보 반영 (2026-12-06, Claude) — 최종 승인 0종, approved_sha256 미발급**
> - 반영(바이트 그대로, `final_review: conditional`): dumbbell-floor-press, bench-dip, dumbbell-hip-thrust(6차 지적 그림자 선·작은 인체 해소)
> - 미채택(기존 유지): hanging-knee-raise-arm-sling — 후보가 기존과 동등, 고관절 굴곡근 강조 미해결 → `revision_required`·`remake_requested: true` 유지
> - ChatGPT 남은 작업(HT-033): 암 슬링 재수정, 원본 확인 대기 5종·조건부 3종 최종 판정, band-clamshell 보정 검토, 헬스장 3종 확인, 승인 해시 발급
> - 아래 6차 판정의 '보정 필요 2종' 중 힙 쓰러스트는 이 반영으로 조건부가 됨. 비교: `evidence/ht030-compare.webp`
>
> **HT-027 ChatGPT 6차 판정 (2026-12-06) — 최종 승인 0종, approved_sha256 미발급(원본 재조회 중 GitHub 연결 오류)**
> - 자세 검수 통과 · 최종 원본 확인 대기 5종 (`final_review: pending_original_check`): towel-hamstring-curl, reverse-crunch, band-side-lying-leg-raise, stationary-bike, box-squat-bench
> - 조건부 2종 (`conditional`): dumbbell-floor-press, bench-dip
> - **보정 필요 2종** (`revision_required`, `remake_requested: true`) — ChatGPT 보정본 납품 대기: dumbbell-hip-thrust, hanging-knee-raise-arm-sling
> - v4 미채택·기존 유지 동의 3종: lying-ez-triceps-extension, cable-pushdown, assisted-dip
> - 추가 보정 검토: band-clamshell
> - 승인 시 ChatGPT가 항목별로 `review`·`final_review: approved`, `remake_requested: false`, `approved_sha256`(64자리 소문자, 파일 해시 = manifest `sha256`)을 지정 → Claude가 그대로 기록하고 `--verify-approvals`로 확인(HT-030). 아래 v4 표의 final_review 열은 6차 판정 전 값.
>
> **HT-024 v4 반영 상태 (2026-12-06, Claude)** — 규격 검사(`tools/make-thumbs.py --check`)와 자세·해부학 판단을 따로 기록. 오늘 탭은 `review`·`final_review` 모두 `approved` + `approved_sha256` 기록 + `remake_requested` 아님일 때만 실제 이미지(R15). **현재 최종 승인 0종 → 오늘 탭은 모두 개념도/준비 중.**
>
> | 이미지 | 반영 | 규격 검사 | v4 메모(ChatGPT) | Claude 비교 메모(최종 검수 아님) | final_review |
> |---|---|---|---|---|---|
> | towel-hamstring-curl | **반영**(바이트 그대로) | 합격 | 누운 자세, 수건과 햄스트링 강조 정상. 단일 굴곡 단계; 슬라이딩 설명 유지. | 기존 임시본(저해상도·흰 테) → v4: 바로 누운 브리지 컬, 발뒤꿈치 수건, 햄스트링 강조. 개선 | conditional (승인 0) |
> | reverse-crunch | **반영**(바이트 그대로) | 합격 | 골반 말림 개선. 바닥 기준면이 없어 머리·견갑 지지 확정 불가. | 기존(머리·견갑부 들림) → v4: 골반 말림, 머리가 바닥 쪽. 바닥 기준면 없음. 개선 | conditional (승인 0) |
> | dumbbell-floor-press | **반영**(바이트 그대로) | 합격 | 가슴 주동근 및 팔꿈치 굽힘 확인. 원근상 뉴트럴 그립·30~45도 확정 불가. | HT-025 교체본과 비교해 나빠지지 않음(대흉근 주동, 삼두·전면 삼각근 보조 표현). 팔꿈치 각도는 원근상 확정 불가(v4 메모와 같음) | conditional (승인 0) |
> | bench-dip | **반영**(바이트 그대로) | 합격 | 골반 벤치 앞, 팔꿈치 굽힘. 어깨 신전 깊이 주의; 기본 루틴 제외. | HT-025 교체본보다 팔꿈치 굽힘이 얕아 어깨 신전 깊이가 줄어듦. 개선 | conditional (승인 0) |
> | band-side-lying-leg-raise | **반영**(바이트 그대로) | 합격 | 다리 윤곽 복원, 밴드 연결 확인. 발끝 방향 확인 제한. | HT-025 교체본은 강조가 허벅지 바깥 앞쪽 → v4는 엉덩이 옆(중둔근 쪽)으로 이동. 개선 | conditional (승인 0) |
> | dumbbell-hip-thrust | **반영**(바이트 그대로) | 합격 | 새 원본에 무릎 사이 볼이 표현됨. 하단 수축 자세 분리. 둔근 중심 강조 및 복부 비강조 확인. 측면 시점이라 양쪽 무릎 접촉 및 정확한 골반 중립은 확정 불가. 약한 바닥 그림자/윤곽 잔여 가능. 최종 승인 보류. | 무릎 사이 볼 추가(요구 사항). 인체가 작게 배치되고 벤치~발 사이 바닥 그림자 선이 남음 — 품질 보완은 ChatGPT 요청 | conditional (승인 0) |
> | hanging-knee-raise-arm-sling | **반영**(바이트 그대로) | 합격 | 슬링 지지, 손 비그립 자세 확인. 고관절 굴곡근 강조 부족. | 기존과 비교해 나빠지지 않음: 상완 슬링 지지, 손 비그립. 고관절 굴곡근 강조 부족(v4 메모와 같음) | conditional (승인 0) |
> | stationary-bike | **반영**(바이트 그대로) | 합격 | 둔근·대퇴사두 강조 및 페달 접촉 확인. 원근상 반대쪽 페달 일부 가림. | 기존과 비슷한 품질, 대퇴사두·둔근 주동, 햄스트링·종아리 보조 유지. 나빠지지 않음 | conditional (승인 0) |
> | lying-ez-triceps-extension | 미채택(기존 유지) | 합격 | 머리·등·골반 벤치 지지, 삼두 강조 및 굽힌 팔꿈치 확인. | v4 미채택: 전완에도 주황 강조가 들어가 타깃(삼두)이 덜 분명함. 기존 유지 | conditional (승인 0) |
> | box-squat-bench | **반영**(바이트 그대로) | 합격 | 벤치 접촉 단계, 둔근·대퇴사두 강조. 무릎 깊이는 통증 없는 범위 안내 필요. | 기존과 비슷한 품질, 둔근·대퇴사두 강조. 나빠지지 않음 | conditional (승인 0) |
> | cable-pushdown | 미채택(기존 유지) | 합격 | 케이블 연결 및 굽힌 팔꿈치 시작 자세. 삼두 강조 확인. | v4 미채택: 삼각근(어깨)이 삼두와 같은 세기로 강조돼 주동근 표현이 기존보다 나쁨. 기존 유지 | conditional (승인 0) |
> | assisted-dip | 미채택(기존 유지) | 합격 | 무릎 패드, 손잡이 지지. 깊은 어깨 신전 주의; 기본 루틴 제외. | v4 미채택: 어깨·가슴 강조가 삼두보다 강하고 상체를 깊게 숙여 어깨 신전이 큼(v4 메모도 주의). 기존(상체 세움, 삼두 중심) 유지 | conditional (승인 0) |
>
> ChatGPT 보정 요청(Claude는 수정하지 않음): ① dumbbell-hip-thrust 벤치~발 사이 바닥 그림자 선, 인체가 작게 배치됨 ② 미채택 3종(lying-ez 전완 강조, cable-pushdown 삼각근 강조, assisted-dip 어깨·가슴 과강조·깊은 어깨 신전) 재보정 여부 ③ hanging-knee-raise 고관절 굴곡근 강조 부족 ④ reverse-crunch 바닥 기준면. 흰 외곽 경고 5종은 흰 운동화·밝은 피부 가장자리로 확인(`evidence/ht024-v4-halo-marks.webp`).

---

# (이전 기록) 운동 이미지 요청·제작 현황 — **HT-021부터 제작 담당: Claude Code** (최종 품질 검수: ChatGPT)

> **HT-021 상태 (2026-12-05, Claude)** — 파일 규격 검사(`tools/make-thumbs.py --check`)와 자세·해부학 검수를 따로 기록. manifest의 `review`가 `approved`이고 `remake_requested`가 아닌 이미지만 오늘 탭에 표시(R15).
>
> | 파일명 | 구분 | 상태 | 규격 검사 | 자세·근육 검수(Claude) | ChatGPT 최종 |
> |---|---|---|---|---|---|
> | hanging-knee-raise-arm-sling | 재제작 | **반영** (HT-021 draft-1) | 합격 | 합격: 전완을 슬링에 걸고 손은 펴서 끈을 쥐지 않음, 복직근 하부·고관절 굴곡근 | 대기 |
> | stationary-bike | 재제작 | **반영** (draft-1) | 합격(평평한 밝은 면 경고 = 은색 플라이휠 테, 육안 확인) | 합격: 대퇴사두·둔근 주동, 햄스트링·종아리 보조, 발이 페달 위, 무릎 완전 신전 아님 | 대기 |
> | lying-ez-triceps-extension | 재제작 | **반영** (draft-1) | 합격 | 합격: 머리·등·골반 벤치 지지, 팔꿈치 굽힘, EZ바 이마 근처, 삼두 강조 | 대기 |
> | reverse-crunch (a8 공유) | 재제작 | **반영** (draft-1) | 합격 | 조건부 합격: 복직근 하부 강조·얼굴 윤곽 정상, 골반 말림은 중간 정도 | 대기 |
> | box-squat-bench (a3 대체) | 신규 | **반영** (draft-1) | 합격 | 합격: 벤치 앞 앉기 직전, 대퇴사두·둔근, 무릎이 발끝 방향 | 대기 |
> | bench-dip | 재제작 | **임시 반영**(Canva 160px 미리보기 확대, provisional) — 원본 교체 대기 | 합격 | 조건부: 손 벤치·팔꿈치 굽힘·삼두 강조, 엉덩이가 벤치 끝에 가까움. 흐림 | 대기 |
> | towel-hamstring-curl (a7 대체) | 신규 | **임시 반영**(Canva 400px 미리보기 확대, 대퇴직근 표시 부분 수정) — 원본 교체 대기 | 합격 | 합격: 골반 들기·수건·햄스트링/둔근. 흐림 | 대기 |
> | dumbbell-floor-press (b1 대체) | 신규 | **임시 반영**(Canva 160px 미리보기 확대) — 원본 교체 대기 | 합격 | 조건부: 대흉근 주동·삼두/전면 삼각근 보조, 그립·팔꿈치 각도 판단 불가. 흐림 | 대기 |
> | cable-pushdown, assisted-dip | 헬스장 검수 | **승인**(재제작 불필요) | 합격 | 합격: 삼두(어시스트 딥은 삼두·대흉근·전면 삼각근) 강조, 잘림·잔여물 없음 | 대기 |
>
> 임시 3종(review: provisional)은 오늘 탭·라이브러리에 "임시 이미지" 표시와 함께 사용. 원본 확보 방법: `HANDOFF.md` 상단·HT-022 절. 스타일 차이: HT-021·헬스장 이미지는 머리카락·운동화가 있고 HT-008 v2 18종은 민머리·맨발 — 통일 여부는 ChatGPT 최종 검수에서 결정.

---

# (이전 기록) 추가 운동 이미지 요청 (Claude Code → ChatGPT) — 총 20종 (신규 18 + 재제작 2), ChatGPT 제작 담당

> **납품 상태 (2026-12-05, HT-015 반영 완료)**: 신규 18종 + 재제작 2종 = 20종 **반영 완료**(`HT-008_exercise_images_20_webp_final_v2.zip`). 1차 납품본(v1)은 체커보드(가짜 투명 배경) 잔여물로 반영하지 않음.
> 남은 선택 항목: 아래 "대체 동작 이미지" 중 box-squat-bench, towel-hamstring-curl, dumbbell-floor-press (floor-reverse-crunch는 b7 reverse-crunch와 같은 동작이라 그 이미지를 사용).
> 헬스장 2종(cable-pushdown, assisted-dip)은 기존 샘플·검수 대기 유지.

(원 요청) 현재 라이브러리 22개 중 이미지 4개만 확보. 아래 18개는 앱에서 "이미지 준비 중"으로 표시 중입니다.
저품질 벡터로 대체하지 않았습니다. 기존 4종과 같은 스타일로 제작을 요청합니다.

## 공통 규격 (기존 4종과 동일하게)
- 1122×1402 px, **투명 배경 RGBA WebP** (다크 카드 위에 바로 올라감). 투명 표시용 체커보드 무늬가 픽셀로 남으면 안 됨 — `python3 tools/make-thumbs.py --check <파일>`로 검사
- 회색 톤 해부학 인체 + 주동근 주황-적색, 보조근 연한 주황
- 파일명 = 아래 `파일명`. `assets/exercises/manifest.json` 항목: `id`(파일명), `app_id`(아래 앱 id), `path`, `equipment`, `primary_muscle`, `asset_type`, `review`, `home_equipment`. 썸네일(`thumb`)은 Claude가 `tools/make-thumbs.py`로 생성, SW는 manifest를 자동으로 읽음
- 타사 원본 이미지·로고 사용 금지, 사람 얼굴은 특정인이 아니어야 함
- 사용자 부상 조건(가이드 탭)과 맞는 자세여야 함 — 아래 "자세 조건" 필수 반영

## 요청 목록 (우선순위 순: 루틴 A/B 본운동 → 유산소)
| 앱 id | 파일명 | 운동 | 장비 | 주동근 / 보조근 (index.html `LIB`와 동일, 테스트로 검사) | 자세 조건 |
|---|---|---|---|---|---|
| a1 | dumbbell-hip-thrust.webp | 덤벨 힙 쓰러스트 | 벤치·덤벨 | 둔근 / 햄스트링·코어 | 등 윗부분 벤치, 골반 위 덤벨, 무릎 사이 작은 볼, 상단 자세 |
| a2 | dumbbell-good-morning-hug.webp | 덤벨 굿모닝(가슴에 안고) | 덤벨 | 햄스트링·둔근 / 척추기립근 | 덤벨을 양팔로 가슴에 안음(쥐지 않음), 무릎 살짝 굽힘 |
| a3 | wall-squat.webp | 벽 스쿼트 | 맨몸 | 대퇴사두 / 둔근 | 무릎 45~60도(깊지 않게), 무릎이 안으로 모이지 않게 |
| a4 | band-clamshell.webp | 밴드 클램쉘 | 미니밴드 | 중둔근 / — | 옆으로 누움, 무릎 위 밴드 |
| a5 | band-side-lying-leg-raise.webp | 밴드 옆으로 누워 다리 들기 | 미니밴드 | 중둔근 / 대퇴근막장근 | 발끝이 위를 향하지 않게, 살짝 뒤로 |
| a6 | straight-leg-raise.webp | 누워서 다리 들기(SLR) | 맨몸 | 고관절 굴곡근(다리 들기) / 대퇴사두(무릎을 편 채 유지) | 반대 무릎 세움, 편 다리를 반대 무릎 높이까지 |
| a7 | dumbbell-lying-leg-curl.webp | 덤벨 레그컬(벤치 엎드려) | 벤치·덤벨 | 햄스트링 / — | 두 발 사이 덤벨 |
| a8 | hanging-knee-raise-arm-sling.webp | 행잉 니레이즈(암 슬링) | 철봉·암 슬링 | 고관절 굴곡근·복직근(하부 강조) / — | **손으로 매달리지 않고 팔꿈치를 슬링에 걸기**, 어깨 내림. 무릎을 든 뒤 골반을 살짝 말아 올린(후방경사) 상단 자세 — 고관절 굴곡근 주황, 복직근 하부 강조 |
| a9 | dead-bug.webp | 데드버그 | 맨몸 | 복횡근·복직근 / — | 허리 바닥 밀착, 팔은 귀 높이 전까지 |
| b1 | dumbbell-neutral-grip-bench-press.webp | 덤벨 벤치프레스(뉴트럴 그립) | 벤치·덤벨 | 대흉근 / 삼두·전면 삼각근 | 손바닥 마주봄, 팔꿈치 45도, 벤치 높이 아래로 안 내림 |
| b2 | dumbbell-floor-fly.webp | 덤벨 플로어 플라이 | 덤벨 | 대흉근 / 전면 삼각근 | 바닥에 누움, 팔꿈치 살짝 굽힘 |
| b3 | knee-push-up.webp | 무릎 푸시업 | 맨몸 | 대흉근 / 삼두·코어 | 무릎 쿠션, **발은 들어 교차**, 가슴이 바닥 주먹 하나 위에서 멈춤, 푸쉬업바 없음 |
| b4 | prone-t-w-raise.webp | 엎드려 T·W 레이즈(벤치) | 벤치 | 후면 삼각근·중·하부 승모근 / 능형근 | T자 또는 W자(머리 위 Y자 금지), 엄지 위 |
| b5 | band-row.webp | 세라밴드 로우 | 세라밴드 | 능형근·광배근 / 후면 삼각근·팔꿈치 굴곡근(이두·상완근) | 밴드를 **손목에 감음(쥐지 않음)**, 기둥에 걸기 |
| b6 | crunch.webp | 크런치 | 맨몸 | 복직근 / — | 목 당기지 않음 |
| b7 | reverse-crunch.webp | 리버스 크런치(바닥) | 맨몸 | 복직근(하부 강조) / — | 팔은 몸 옆 바닥 |
| b8 | knee-side-plank.webp | 무릎 대고 사이드 플랭크 | 맨몸 | 복사근 / 중둔근·어깨 안정근 | 팔뚝 지지, 무릎 대고 |
| c1 | stationary-bike.webp | 실내자전거 | 실내자전거 | 대퇴사두·둔근 / 햄스트링·종아리 | 페달 최하단에서 무릎 거의 펴짐. (목적: 심폐 지구력 — 근육 하이라이트 아님) |

## 대체 동작 이미지 (선택, 후순위)
오늘 탭은 무게 옵션에서 대체 동작을 고르면 **그 동작의 이미지**를 보여줍니다(없으면 기존 개념도). 원래 운동 이미지를 대신 쓰지 않습니다.
| 앱 id | 파일명(제안) | 대체 동작 |
|---|---|---|
| a3 | box-squat-bench.webp | 벤치 박스 스쿼트 |
| a7 | towel-hamstring-curl.webp | 수건 햄스트링 컬 |
| a8 | floor-reverse-crunch.webp | 바닥 리버스 크런치 (b7과 같은 동작이면 b7 이미지 공유 가능) |
| b1 | dumbbell-floor-press.webp | 바닥 플로어 프레스 |

## 선택(후순위)
준비운동 w1–w5, 마무리 스트레칭 s1–s7 (현재 라이브러리 미포함, 오늘 탭에서 기존 개념도 사용 중).

## 기존 4종 재검토 요청
- **bench-dip**: 주황 하이라이트가 삼두보다 전면 삼각근·대흉근 쪽이 더 강하게 보임 → 삼두(상완 뒤쪽) 주동근 강조 필요.
- **lying-ez-triceps-extension**: 팔을 완전히 편 락아웃 자세라 클로즈그립 프레스처럼 보임 → 팔꿈치를 굽혀 바가 이마 근처에 온 자세가 동작 식별에 더 적합. 하이라이트가 삼두 쪽인지 확인 필요.
- **cable-pushdown / assisted-dip**: 헬스장 장비라 홈트 루틴 미포함(라이브러리에는 "헬스장" 배지로만 표시).
