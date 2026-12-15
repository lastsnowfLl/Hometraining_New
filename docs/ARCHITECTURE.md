# HT2 공통 규격서 v1.4 (홈트 PWA 재제작)

> **v3.0-a (2026-12-13): UI v3 준비. 화면별 파일 나누기(js/ui/home·run·done·history·calendar·common.js, css/screens/*.css — 홈트-13), core 계약 추가 restInfo·nextPreview·session.steps()·doneSummary·sameWeightSeries·weekStrip(홈트-14, 5.9절). 담당은 docs/tickets/T21_UI_v3_검수와방향.md 4장.**

> **v2.5.1 (2026-12-13): 실제 상품 구성 반영(블럭은 같은 크기·색으로 구분, 밴드는 6단계 고리형, 스트랩은 245cm 사각 버클). 7장 참고.**
> **v2.11 (2026-12-13): 기록 화면 '사용 근육' 그래프, 동작 상세 '설명·나의 기록·통계' 탭 (stats.js muscleUsage·exerciseHistory·exerciseStats, js/ui/insights.js).**
>
> **v2.10 (2026-12-13): 목표 페이지 #/goals(하단 메뉴 '목표'). 인바디 2주 기록 ht2.body, 12주 6단계 계획(js/core/program.js), settings.programStart·programApplied.**

> **v2.16 (2026-12-15): 12주 계획 탭 #/plan(하단 메뉴 '12주', js/ui/plan.js·css/screens/plan.css, Claude 소유·사용자 요청 예외). 핵심 목표 운동을 아놀드 → 리버스 플라이(ex_05/ex_64)+벤치 덤벨 프레스(ex_32/ex_62)+푸시업으로(program.js FOCUS_GROUPS, twelveWeekTarget, lastSetOfAny).**
> **v2.15 (2026-12-14): 오른쪽 어깨 앞 통증 → 외회전 ex_18·ex_45 루틴 제외, 준비운동은 ex_66 엎드려 Y 들기. 4일차 아놀드 ex_07 제외·리버스 플라이 5세트. 66종.**
> **v2.14 (2026-12-14): 인클라인 벤치는 주말 전용 → data.js WEEKDAY_SWAPS로 평일 시작 운동은 ex_32→62, ex_33→63, ex_05→64, ex_07→65 자동 대체(flattenRoutine swapOf). 65종.**
> **v2.13 (2026-12-14): 장비 foam-roller·peanut-ball 추가. ex_42 가슴 열기 → 폼롤러, ex_24 등 위쪽 풀기 → 땅콩볼(ID 유지). 7일차 마무리의 두 번째 땅콩볼을 폼롤러 가슴 열기로(중복 제거). ex_61 땅콩볼 목 뒤 풀기 추가(7일차) → 61종. 상체 날(1·4·6) 땅콩볼 등 풀기는 준비운동으로, 마무리 폼롤러 가슴 열기 90초.**
> **v2.12 (2026-12-13): 데드버그 ex_09를 양손 요가볼 버전으로(ID 유지). 벤치 킥백 ex_15를 루틴에서 빼고 바닥 킥백 ex_59(밴드)·ex_60(맨몸) 중 사용자가 고름(2일차, CHOICE_GROUPS) → 60종.**
> **v2.9 (2026-12-13): 바닥 푸시업 ex_55(발끝 지지 허용 예외) 4·6일차, 벽 스쿼트 3종 ex_56~58 중 사용자가 동작 상세에서 골라 2·5일차에 함(settings.choices, data.js CHOICE_GROUPS) → 58종.**

> **v2.7 (2026-12-13): 사용자 요청으로 ex_49(SNPE 골반 벨트 벽 바른 자세)를 루틴에서 뺌 → 상체 날 '자세' 블록은 ex_47 + ex_44. 검사기에 '루틴 제외 종목' 목록 추가. 새 종목 ex_50_snpe_spine_rock(SNPE 구르기: 사용자 제공 영상대로 허벅지·발목 벨트, 팔로 정강이 감싸 무릎 가슴까지, 발끝 머리 뒤 바닥까지 구르고 앉아 균형 — 사용자 선택 '영상 그대로'로 무릎·범위 제약 예외) 7일차에 10회 2세트 → 50종.**
>
> **v2.5 (2026-12-13): 요가 블럭 240g·420g, 요가 스트랩, 스트레칭 밴드, SNPE 자세교정벨트 종목 10개(ex_40~ex_49) 추가 → 49종. 근력·유산소 날마다 SNPE·자세 블록(약 5분), 스트레칭 날은 새 종목 5종 이상. 장비 값 4개 추가. 검사 규칙 12. 자세한 내용은 7장.**

작성: Claude (PM·테크 리드) · 2026-12-12 · v1.1: 디자인 기준(`docs/DESIGN.md`, `css/tokens.css`) 추가, 루틴 이름 형식 정리 · v1.2: 통합 검증 결과 반영(완료 세트 조회 함수, 비율 단위, 출처 URL null 허용) · v1.3: 준비·마무리 운동 9종(ex_17~ex_25) 추가, 준비운동은 하체·고관절 가동성 → 바이크 → (상체 날) 어깨 준비 순서, 스트레칭 마무리 필수 · **v2.4: `Session.undoLastSet()`·`canUndo()`, 운동 취소(기록 없이)** · **v2.3: 종목 `shortName`(8자 이내, 슈퍼세트 짝 표시용)** · **v2.2: 월간 달력 화면 `#/calendar`, `monthCalendar()`** · **v2.1: 실내자전거는 유산소 날(Day 3)에만. 다른 날 준비운동은 가동성·밴드 동작으로** · **v2.0: 주 7일 순환(근력 5 · 유산소 1 · 스트레칭 1), 회당 약 60분, 종목 39종(ex_32~ex_39 추가), 루틴 `kind` 필수, 주간 목표 7칸 고정** · v1.5(폐기): 추가 루틴 '가벼운 유산소' · v1.4.1: 사용자 허용으로 루틴 시간 상한 42 → 45분 · v1.4: 근력 보강 6종(ex_26~ex_31: 햄스트링·허벅지 앞·위에서 당기기·이두·코어 2, ex_31은 암 슬링 행잉 니 레이즈) 추가, 장비에 암 슬링 추가, `progression` 필드 추가
이 문서는 Gemini·ChatGPT가 함께 따르는 단일 기준이다. 우선순위: **작업 티켓 > 이 규격서 > ArielYu_Fit 분석 자료**.
분석 자료 5장의 "AI별 작업 지시서"는 이 규격서로 대체되었으니 따르지 않는다.

---

## 1. 프로젝트 요약

- 목표: 체지방 감량 + 근비대. **v2.0부터 7일 순환**: 상체 A → 하체 A → 유산소와 코어 → 상체 B → 하체 B → 상체 C → 스트레칭과 회복. 근력·유산소 날 55~65분, 스트레칭 날 30~40분. 우선 부위: 가슴·어깨, 등, 팔, 둔근·복근. 실내자전거는 유산소 날(Day 3)에만 탄다(v2.1). 다른 날은 준비운동에도 넣지 않는다.
- 기술: 빌드 도구 없는 HTML·CSS·JavaScript(ES 모듈) PWA, 외부 라이브러리·CDN 없음, GitHub Pages 배포
- 저장: 휴대폰 브라우저 localStorage + JSON 백업 파일
- 저장소: `Hometraining_New`, 작업 브랜치 `rebuild/v2` (main 병합·배포는 사용자 승인 후에만)

### 신체 제약 (모든 산출물에 적용)

| 부위 | 넣지 않는 동작 | 대신 쓰는 방식 |
| --- | --- | --- |
| 손가락 | 손으로 매달리기(풀업·바 잡고 행잉·어시스트 풀업), 강한 악력, 무거운 덤벨 오래 들기 | 밴드·세라밴드는 손목에 감기, 원판은 손바닥으로 얹기·누르기, 매달리는 동작은 팔꿈치를 거는 암 슬링으로만 |
| 오른쪽 무릎 | 깊은 스쿼트, 런지, 불가리안 스플릿 스쿼트, 점프·충격, 무릎을 바닥에 직접 대는 자세 | 힙 쓰러스트·브리지, 벤치에 엎드린 킥백, 무릎 90° 이하 |
| 발가락 | 카프 레이즈, 발끝 지지 플랭크·푸시업 | 발바닥 전체 지지, 벤치·벽 높이를 올린 푸시업 |
| 어깨 | 통증 나는 가동 범위 | 워밍업 필수, 머리 위 동작은 주의 표시 |

## 2. 역할과 파일 담당

한 파일은 한 담당만 수정한다.

| 담당 | 하는 일 | 수정하는 파일 |
| --- | --- | --- |
| Claude | 설계·규격·티켓, 디자인 기준, 통합·코드 리뷰, GIF 조립·압축, GitHub | `docs/`, `css/tokens.css`, `assets/fonts/`, `data/schema/`, `data/samples/`, `tools/`, `assets/gifs/`, `assets/icons/`, `sw.js`, `manifest.webmanifest`, `js/pwa.js` |
| Gemini | 운동 키프레임·GIF 화풍, 모바일 UI 화면·컴포넌트 | `index.html`, `css/style.css`, `js/app.js`, `js/ui/`, `assets/frames/` |
| ChatGPT | 운동·루틴 JSON, 타이머·세트 기록·통계 로직, 데이터 검수 | `data/exercises.json`, `data/routines.json`, `js/core/` |

```text
Hometraining_New/                   ← 브랜치 rebuild/v2
├─ index.html                       [Gemini]
├─ manifest.webmanifest             [Claude]
├─ sw.js                            [Claude]
├─ css/tokens.css                   [Claude] 디자인 토큰 (색·글꼴·크기)
├─ css/style.css                    [Claude] 공통 스타일(버튼·탭바·시트·PlateBar). 화면별은 css/screens/*.css (토큰만 사용)
├─ js/
│  ├─ app.js                        [Gemini] 시작·화면 전환
│  ├─ ui/views.js                   [Claude] 화면 다시 내보내기만(v3.0-a). 화면은 ui/home·run·done·history·calendar.js, 공통 날짜 함수 ui/common.js
│  ├─ ui/components.js              [Gemini] GIF 플레이어·휴식 타이머·± 입력·통증 시트
│  └─ core/
│     ├─ data.js                    [ChatGPT]
│     ├─ timer.js                   [ChatGPT]
│     ├─ session.js                 [ChatGPT]
│     ├─ storage.js                 [ChatGPT]
│     └─ stats.js                   [ChatGPT]
├─ data/exercises.json              [ChatGPT] 16종
├─ data/routines.json               [ChatGPT] Day 1~5
├─ assets/frames/{ID}/*.png         [Gemini] 키프레임
├─ assets/gifs/{ID}.gif · {ID}.jpg  [Claude] 완성 GIF · 첫 장면
├─ assets/fonts/                    [Claude] 숫자 글꼴(Archivo Black, OFL)
├─ tools/                           [Claude] make_gif.py, validate.mjs
└─ docs/                            [Claude] 규격서·디자인 가이드·시안·티켓
```

화면 이동은 해시 라우팅: `#/home`, `#/run`, `#/done`, `#/calendar`(v2.2), `#/history`. 모든 경로는 상대경로(앞에 `/` 없이).

보안·개인정보: 기존 앱과 같은 CSP(외부 접속 차단)와 `noindex`를 유지한다. 기록은 휴대폰 밖으로 나가지 않는다. 디자인 기준은 `docs/DESIGN.md`와 `css/tokens.css`.

## 3. 종목 ID 매핑 (39종)

| ID | 종목 | 장비 | 기록 | 주의 |
| --- | --- | --- | --- | --- |
| ex_01_floor_press | 플로어 체스트 프레스 | 덤벨 1쌍 | 횟수 | 어깨 주의, 손가락 낮음 |
| ex_02_close_grip_floor_press | 클로즈 그립 플로어 프레스 | 덤벨 1쌍 | 횟수 | 손가락 낮음 |
| ex_03_standing_squeeze_press | 원판 스벤드 프레스 (v2.8 이름 변경, 옛 이름 스탠딩 체스트 스퀴즈 프레스) | 원판 5kg 또는 덤벨 1개 | 횟수 | 손바닥 압박 |
| ex_04_bent_over_band_row | 벤트 오버 밴드 로우 | 저항밴드(손목 감기) | 횟수 | 무릎 얕게 굽힘 |
| ex_05_incline_reverse_fly | 인클라인 리버스 플라이 | 인클라인 벤치 + 덤벨 5kg 또는 세라밴드 | 횟수 | 어깨 주의 |
| ex_06_superman_pull_down | 슈퍼맨 풀 다운 | 맨몸(매트) | 횟수 | 없음 |
| ex_07_seated_arnold_press | 시티드 아놀드 프레스 | 덤벨 5~7kg + 벤치 | 횟수 | 어깨 주의(머리 위) |
| ex_08_alternating_lateral_raise | 얼터네이팅 레터럴 레이즈 | 덤벨 5kg 또는 세라밴드 | 횟수, 좌우 | 어깨 주의 |
| ex_09_dead_bug_hold | 데드버그 덤벨 홀드 | 덤벨 5kg 또는 맨몸 | 횟수, 좌우 | 손가락 낮음 |
| ex_10_incline_push_up | 인클라인 푸시업 | 인클라인·평벤치 | 횟수 | 발가락 꺾임 확인 |
| ex_11_banded_plate_hip_thrust | 힙업밴드 원판 힙 쓰러스트 | 평벤치 + 힙업밴드 + 원판 10~20kg | 횟수 | 무릎 90° 고정 |
| ex_12_banded_glute_bridge | 힙업밴드 글루트 브릿지 | 힙업밴드(+원판 선택) | 횟수 | 무릎 90° |
| ex_13_single_leg_glute_bridge | 원레그 글루트 브릿지 | 맨몸 | 횟수, 좌우 | 오른무릎 통증 시 ex_12 |
| ex_14_banded_clamshell | 사이드 라잉 클램쉘 | 힙업밴드 | 횟수, 좌우 | 없음 |
| ex_15_prone_bench_kickback | 프론 벤치 글루트 킥백 | 평벤치 + 힙업밴드 | 횟수, 좌우 | 허리 꺾임 주의 |
| ex_16_stationary_bike | 실내자전거 | 실내자전거 | 시간 | 발바닥 중앙, 안장 높이 |
| ex_17_band_pull_apart | 밴드 풀어파트 (준비) | 세라밴드(손목 감기) | 횟수 | 어깨 주의, 손 쥐지 않음 |
| ex_18_band_external_rotation | 밴드 어깨 외회전 (준비) | 세라밴드(손목 감기) | 횟수, 좌우 | 어깨 주의, 팔꿈치는 옆구리에 |
| ex_19_seated_thoracic_rotation | 벤치에 앉아 등 돌리기 (준비) | 평벤치 | 횟수, 좌우 | 팔은 가슴 앞에 교차, 손 부담 없음 |
| ex_20_standing_hip_circle | 벽 짚고 고관절 원 그리기 (준비) | 맨몸(벽) | 횟수, 좌우 | 지지하는 다리 무릎 곧게, 발바닥 전체 |
| ex_21_supine_figure4_stretch | 누워서 4자 둔근 스트레칭 (마무리) | 매트 | 시간, 좌우 | 오른무릎 당김 느끼면 범위 줄이기 |
| ex_22_supine_hamstring_band_stretch | 누워서 밴드 햄스트링 스트레칭 (마무리) | 저항밴드(손목 감기) | 시간, 좌우 | 발목 중립, 발가락 꺾지 않음 |
| ex_23_wall_chest_stretch | 벽 가슴 스트레칭 (마무리) | 맨몸(벽) | 시간, 좌우 | 어깨 높이 아래, 손바닥만 벽에 |
| ex_24_massage_ball_upper_back | 벽에 기대 마사지볼 등 풀기 (마무리) | 마사지볼 | 시간 | 서서 진행, 손 부담 없음 |
| ex_25_supine_heel_slide | 누워서 발뒤꿈치 미끄러뜨리기 (준비) | 매트 | 횟수, 좌우 | 무릎 관절 데우기, 통증 없는 범위까지만 굽힘 |
| ex_26_band_good_morning | 밴드 굿모닝 | 저항밴드(발바닥 중앙으로 밟고 어깨에 걸기) | 횟수 | 손으로 쥐지 않음, 무릎 15~20°만, 허리 중립 |
| ex_27_band_terminal_knee_extension | 밴드 무릎 끝 펴기(TKE) | 저항밴드(벤치 다리에 고정, 무릎 뒤) | 횟수, 좌우 | 무릎 30°→0° 범위만, 발바닥 전체 |
| ex_28_seated_band_lat_pulldown | 앉아서 밴드 랫 풀다운 | 풀업바(밴드 고정점) + 저항밴드(손목 감기) + 평벤치 | 횟수 | 매달리지 않음, 어깨 주의 |
| ex_29_band_curl | 밴드 컬 | 저항밴드(발로 밟고 손목 감기) | 횟수 | 손 쥐지 않음 |
| ex_30_band_pallof_press | 밴드 팔로프 프레스 | 저항밴드(가슴 높이 고정, 손목 감기) | 횟수, 좌우 | 서서, 발바닥 전체 |
| ex_31_strap_hanging_knee_raise | 암 슬링 행잉 니 레이즈 | 풀업바 + 암 슬링(복근 스트랩) | 횟수 | 손 대신 팔꿈치를 슬링에 걸기, 흔들지 않기, 뛰어오르고 내리기 금지(받침대 이용), 어깨 주의 |
| ex_32_incline_db_press | 인클라인 덤벨 프레스 | 인클라인 벤치(30°) + 덤벨 1쌍 | 횟수 | 어깨 주의(팔꿈치 45°, 잠그지 않음), 손가락 낮음 |
| ex_33_chest_supported_db_row | 인클라인 벤치 엎드려 덤벨 로우 | 인클라인 벤치 + 덤벨 1쌍 | 횟수 | 가슴을 벤치에 기대고 발바닥 전체 지지, 손가락 낮음 |
| ex_34_lying_db_triceps_extension | 누워서 덤벨 트라이셉스 익스텐션 | 평벤치 또는 매트 + 덤벨 1쌍 | 횟수 | 중립 그립, 팔꿈치 고정, 어깨 주의, 손가락 낮음 |
| ex_35_seated_db_hammer_curl | 앉아서 덤벨 해머 컬 | 평벤치 + 덤벨 1쌍 | 횟수 | 중립 그립 가볍게 쥠, 반동 없음, 손가락 낮음 |
| ex_36_db_romanian_deadlift | 덤벨 루마니안 데드리프트 | 덤벨 1쌍 | 횟수 | 무릎 15~20°만, 허리 중립, 발바닥 전체, 손가락 중간(통증 시 ex_26) |
| ex_37_side_plank | 사이드 플랭크 | 매트 | 시간, 좌우 | 팔꿈치와 발 옆면 지지(무릎·발끝 지지 아님), 어깨 주의 |
| ex_38_supine_spinal_twist | 누워서 척추 비틀기 (스트레칭) | 매트 | 시간, 좌우 | 무릎 90° 이하, 오른무릎 불편하면 다리 펴고 한쪽만 넘김 |
| ex_39_massage_ball_glute | 누워서 마사지볼 둔근 풀기 (회복) | 마사지볼 + 매트 | 시간, 좌우 | 누워서 무릎 세우고 볼 위에 둔근, 손으로 짚지 않음 |

파일 이름: 완성 GIF `assets/gifs/{ID}.gif`, 첫 장면 `assets/gifs/{ID}.jpg`, 키프레임 `assets/frames/{ID}/start.png · active.png · peak.png` (ex_16은 `return.png`까지 4장).
바이크 구간(워밍업 앞부분·인터벌)은 ex_16으로 하고 루틴에서 시간과 `label`만 바꾼다. ex_17~ex_20과 ex_25는 준비운동(category warmup), ex_21~ex_24는 마무리운동(category cooldown)이다. 하체 가동성 준비운동은 ex_20, ex_25이고 바이크보다 먼저 한다.

## 4. JSON 스키마 v1

### 4-1. data/exercises.json

```json
{
  "schemaVersion": 1,
  "updatedAt": "2026-12-12",
  "exercises": [
    {
      "id": "ex_11_banded_plate_hip_thrust",
      "name": "힙업밴드 원판 힙 쓰러스트",
      "nameEn": "Banded Plate Hip Thrust",
      "category": "strength",
      "pattern": "bridge",
      "muscles": { "primary": ["glutes", "hamstrings"], "secondary": ["core"] },
      "equipment": ["flat-bench", "hip-band", "barbell-plate"],
      "mode": "reps",
      "perSide": false,
      "load": { "type": "plate", "suggestedKg": 10 },
      "defaults": { "sets": 4, "reps": [10, 12], "durationSec": null, "restSec": 60 },
      "tempo": { "startHoldSec": 0.5, "activeSec": 1, "peakHoldSec": 1, "returnSec": 3 },
      "phaseCues": {
        "start": "등 상부를 벤치에 기대고 발바닥 전체를 바닥에 붙인다.",
        "active": "발바닥 전체로 바닥을 밀며 골반을 들어 올린다.",
        "peak": "어깨-골반-무릎 일직선에서 엉덩이를 1초 조인다.",
        "return": "3초 동안 천천히 골반을 내린다."
      },
      "rom": "고관절 굴곡 60° ↔ 신전 0°, 무릎 90° 고정",
      "safety": { "finger": "none", "knee": "moderate", "impact": false, "toeLoad": false, "shoulder": "none" },
      "painModifications": [
        {
          "area": "rightKnee",
          "action": "발 위치를 조정해 무릎을 90°로 맞추고, 통증이 남으면 원판 없이 한다.",
          "alternativeId": "ex_12_banded_glute_bridge"
        },
        {
          "area": "finger",
          "action": "원판은 쥐지 말고 손바닥으로 위에서 눌러 고정만 한다.",
          "alternativeId": null
        }
      ],
      "guide": {
        "setup": ["평벤치 옆면에 견갑골 아래를 걸치고 무릎 위에 힙업밴드를 건다."],
        "keyCues": ["턱은 살짝 당기기", "무릎은 밴드를 밀어 바깥으로"],
        "mistakes": ["정점에서 허리를 꺾음"]
      },
      "media": {
        "gifUrl": "assets/gifs/ex_11_banded_plate_hip_thrust.gif",
        "posterUrl": "assets/gifs/ex_11_banded_plate_hip_thrust.jpg",
        "loopDurationSec": 5.5,
        "camera": "완전 측면",
        "alt": "벤치에 등을 기대고 골반 위 원판을 손바닥으로 누른 채 엉덩이를 들어 올리는 동작"
      },
      "source": {
        "title": "Day 1 - 40-Min Glutes & Legs Workout",
        "url": "https://www.youtube.com/watch?v=bgRMiUtF1fs"
      }
    }
  ]
}
```

| 필드 | 뜻 |
| --- | --- |
| `tempo` | GIF 4단계(start·active·peak·return) 순서의 초 단위 시간. 1회 반복 시간 = activeSec + peakHoldSec + returnSec |
| `phaseCues` | GIF 4단계마다 한 줄 큐. 실행 화면에 그대로 나온다 |
| `painModifications` | 통증 부위별 대처법과 대체 종목. "통증 있음" 버튼이 이 목록을 보여준다 |
| `safety` | 부위별 부담 등급. 검사기가 금지 동작을 걸러낸다 |
| `media.loopDurationSec` | GIF 한 바퀴 길이 = tempo 네 값의 합 |
| `media.posterUrl` | GIF 첫 장면. 로딩 중·일시정지 때 보여준다 |
| `rom`, `media.camera` | GIF 제작 기준(관절 각도, 촬영 구도) |
| `progression` | (선택, v1.4) 다음 단계로 올리는 기준 한 줄. 예: ex_11 "원판 20kg로 12회를 2번 연속 하면 EZ바에 원판을 끼워 골반에 얹는다(수건 덧대기, 손은 균형만)". 자세 보기에 표시 |

### 4-2. data/routines.json

```json
{
  "schemaVersion": 1,
  "updatedAt": "2026-12-12",
  "routines": [
    {
      "id": "day1_upper_a",
      "day": 1,
      "name": "상체 A",
      "focus": "가슴·등·어깨 + 바이크 피니셔",
      "targetMinutes": 40,
      "blocks": [
        {
          "type": "warmup",
          "format": "straight",
          "items": [
            { "exerciseId": "ex_16_stationary_bike", "sets": 1, "durationSec": 240, "restSec": 30, "label": "가볍게" }
          ]
        },
        {
          "type": "main",
          "format": "superset",
          "rounds": 4,
          "restAfterRoundSec": 60,
          "items": [
            { "exerciseId": "ex_01_floor_press", "reps": [10, 12], "restSec": 15 },
            { "exerciseId": "ex_04_bent_over_band_row", "reps": [12, 15], "restSec": 0 }
          ]
        },
        {
          "type": "finisher",
          "format": "superset",
          "rounds": 6,
          "restAfterRoundSec": 0,
          "items": [
            { "exerciseId": "ex_16_stationary_bike", "durationSec": 30, "restSec": 0, "label": "강하게" },
            { "exerciseId": "ex_16_stationary_bike", "durationSec": 60, "restSec": 0, "label": "가볍게" }
          ]
        }
      ]
    }
  ]
}
```

- `straight`: 한 종목의 세트를 모두 끝내고 다음 종목으로. 항목마다 `sets`.
- `superset`: 블록의 `rounds`만큼 바퀴. 한 바퀴에 항목마다 1세트, 항목 `restSec` = 다음 종목까지 휴식, 바퀴 끝에 `restAfterRoundSec`.
- 휴식이 0이고 다음 스텝이 시간형이면 자동으로 이어서 시작(`autoStart`).
- 항목에 없는 `sets`·`reps`·`durationSec`·`restSec`는 종목 `defaults`에서 채운다. `weightKg`, `label`은 선택.
- 루틴 ID와 이름: `day1_upper_a` 상체 A, `day2_lower_glutes` 하체와 둔근, `day3_cardio_core` 유산소와 코어, `day4_upper_b` 상체 B, `day5_full_circuit` 전신 서킷. 이름에 "Day 1 ·"를 붙이지 않는다(화면이 Day 숫자를 따로 그린다). `focus`는 14자 이내.
- **루틴 7개와 `kind`(v2.0, 필수):** `day1_upper_a` 상체 A(strength), `day2_lower_a` 하체 A(strength), `day3_cardio_core` 유산소와 코어(cardio), `day4_upper_b` 상체 B(strength), `day5_lower_b` 하체 B(strength), `day6_upper_c` 상체 C(strength), `day7_stretch` 스트레칭과 회복(recovery). `day`는 1~7. `targetMinutes`는 strength·cardio 60, recovery 35.
- **순환:** 요일에 묶지 않고 순서대로 돈다. 마지막 기록의 `day` 다음 루틴이 "오늘 할 차례"(7 다음은 1). 기록이 없으면 Day 1.

### 4-3. 허용 값

| 필드 | 허용 값 |
| --- | --- |
| `category` | warmup, strength, conditioning, cooldown |
| `pattern` | push-horizontal, push-vertical, pull-horizontal, pull-vertical, raise, curl, bridge, hinge, knee-extension, hip-abduction, hip-extension, core, anti-rotation, cardio, mobility, stretch, release |
| `muscles.primary` / `secondary` | chest, back, shoulders, rear-delts, triceps, biceps, glutes, hamstrings, quads, core, cardio |
| `equipment` | dumbbell, barbell-plate, ez-bar, flat-bench, incline-bench, pullup-bar, pushup-bar, pullup-band, resistance-band, thera-band, hip-band, massage-ball, bike, mat, ab-straps, bodyweight |
| `load.type` | dumbbell-pair, dumbbell-single, plate, band, bodyweight, none |
| `safety.finger` | none, low, medium (high 금지) |
| `safety.knee` | none, shallow(45° 이하), moderate(90° 안팎) (deep 금지) |
| `safety.shoulder` | none, caution |
| `painModifications[].area` | finger, rightKnee, toe, shoulder |
| `block.type` | warmup, main, finisher, cooldown |
| `block.format` | straight, superset |

### 4-4. 검사 규칙 (어기면 반려)

1. 종목은 3장의 39개 ID와 정확히 같다(추가·누락 없음).
2. `gifUrl`·`posterUrl`은 `assets/gifs/{id}.gif`·`.jpg`.
3. 모든 값은 4-3 목록 안에서만.
4. `safety.impact`, `safety.toeLoad`는 항상 `false`.
5. `finger`·`knee`가 none이 아니거나 `shoulder`가 caution이면 그 부위의 `painModifications` 1개 이상. ex_10과 ex_16은 `toe` 항목도 필수.
6. `mode`가 reps면 `defaults.reps`는 [최소, 최대], `durationSec`는 null. time이면 반대.
7. `suggestedKg`: 덤벨 5·7·10, 원판 5·10·20 중 하나, 나머지 null.
8. `loopDurationSec` = tempo 네 값의 합(±0.5초), 2~8초.
9. `phaseCues` 4개 모두 있고 각 60자 이내. `guide`는 setup 1~2개, keyCues 1~3개, mistakes 1~2개.
10. 루틴의 `exerciseId`, `painModifications[].alternativeId`는 실제 있는 ID.
11. 루틴 예상 시간: `kind`가 strength·cardio면 55~65분, recovery면 30~40분. 첫 블록은 warmup(4분 이상)이고 **ex_25와 ex_20으로 시작**한다. 실내자전거(ex_16)는 cardio 루틴에만 있고, 그 준비운동에서는 ex_25·ex_20 뒤에 둔다. 상체 날(Day 1·4·6)은 준비에 ex_17·ex_18·ex_19 중 어깨·등 준비 1종 이상을 더한다. 마지막 블록은 cooldown(3분 이상)이고 ex_21~ex_24 중 2종 이상을 담는다.

**예상 시간 계산:** 횟수형 1세트 = 평균 횟수 × (activeSec + peakHoldSec + returnSec). 시간형 1세트 = `durationSec`. 좌우(`perSide`) 동작은 2배. 여기에 모든 휴식을 더하고, straight 블록에서 종목이 바뀌거나 블록이 바뀔 때마다 20초를 더한다.

### 4-5. 기록 저장 (localStorage)

| 키 | 내용 |
| --- | --- |
| `ht2.records` | 끝낸 운동 기록 전체 (아래 형식) |
| `ht2.active` | 진행 중 운동: `{ routineId, startedAt, stepIndex, phase, phaseEndsAt, paused, pausedRemainingMs, steps, sets }` |
| `ht2.settings` | `{ "sound": true, "vibrate": true }` (v2.0: `weeklyTarget` 없음. 남아 있는 옛 값은 무시) |

```json
{
  "schemaVersion": 1,
  "sessions": [
    {
      "id": "s-20261212-0730",
      "routineId": "day1_upper_a",
      "startedAt": "2026-12-12T07:30:00+09:00",
      "endedAt": "2026-12-12T08:11:00+09:00",
      "sets": [
        {
          "exerciseId": "ex_01_floor_press",
          "setIndex": 1,
          "weightKg": 7,
          "reps": 12,
          "durationSec": null,
          "swappedFrom": null,
          "completedAt": "2026-12-12T07:36:10+09:00"
        }
      ],
      "pain": { "finger": 0, "rightKnee": 0, "toe": 0, "shoulder": 0 },
      "memo": ""
    }
  ]
}
```

`phaseEndsAt`은 끝나는 시각(epoch 밀리초). 화면이 꺼졌다 켜져도 남은 시간을 다시 계산한다.

## 5. 모듈 연결 규격 (Gemini 화면 ↔ ChatGPT 로직)

ChatGPT는 아래 함수를 이 이름 그대로 `export`하고, Gemini는 이 함수만 `import`해 쓴다.

```text
// js/core/data.js
loadData() → Promise<{ exercises, exercisesById, routines }>
flattenRoutine(routine, exercisesById, lastSetOf) → Step[]
estimateMinutes(steps, exercisesById) → number

Step = { index, exerciseId, blockType, label, setIndex, setTotal,
         mode, reps: [min,max] | null, durationSec | null, weightKg | null,
         perSide, restAfterSec, autoStart }

// js/core/timer.js
createTimer({ onTick(remainingMs), onDone() })
  → { start(ms), pause(), resume(), add(sec), stop(), state() }

// js/core/session.js
startSession(routineId) → Promise<Session>
resumeSession() → Promise<Session | null>
Session.current() → { step, phase: "ready"|"work"|"rest"|"done",
                      remainingMs, progress: { done, total }, next }
Session.completeSet({ weightKg, reps, durationSec })  // 기록 저장 후 휴식 시작
Session.startWork()                                   // 시간형 시작
Session.addRest(sec) / skipRest() / skipStep()
Session.swapExercise(alternativeId)                   // 통증 대처
Session.pause() / resume()
Session.finish({ pain, memo }) → SessionRecord
Session.abandon()
Session.on("change" | "tick" | "beep" | "done", callback) → 구독 해제 함수
Session.completedSets() → SetRecord[]          // v1.2 추가: 지금까지 끝낸 세트 (완료 화면용)

// js/core/storage.js
getRecords(), addRecord(rec), getActive(), saveActive(a), clearActive(),
getSettings(), saveSettings(s), exportBackup() → Blob,
importBackup(file) → Promise<{ added, skipped }>

// js/core/stats.js
weeklyProgress(records, now) → { done, target, rate, days }   // v2.0: target은 항상 7(이번 주 월~일). done = 이번 주에 끝낸 기록 수(같은 날 2개면 2). rate = done/7(0~1)
lastPerformed(records, routineId) → Date | null
lastSetOf(records, exerciseId) → { weightKg, reps } | null
monthCalendar(records, routines, year, month, now) → {   // v2.2. month는 1~12. 날짜는 한국 시간(+09:00) 기준
  year, month,
  weeks: [ [ { date: "2026-12-01", inMonth: true, isToday: false, isFuture: false,
               sessions: [ { id, routineId, day, kind, name, endedAt, setCount } ] } × 7 ] ],   // 월요일 시작, 앞뒤 달 날짜로 주를 채움
  summary: { total, strength, cardio, recovery, activeDays, longestStreak }   // 이 달 안의 기록만. activeDays = 기록 있는 날 수, longestStreak = 이 달 안 연속 기록일 최댓값
}
// routines에 없는 routineId(옛 기록)는 day: null, kind: null, name: "이전 루틴"으로 넣고 summary.total에만 센다
```

- 주(週)는 월요일 0시(Asia/Seoul) 시작.
- Step에는 위 필드 외에 `blockIndex`, `blockFormat`이 더 있을 수 있다(v1.2, ChatGPT 구현 기준). 화면은 써도 되고 무시해도 된다.
- 시각(`startedAt` 등)은 UTC ISO 문자열로 저장하고, 주간 집계와 세션 ID만 한국 시간 기준이다.
- `source.url`은 확인된 출처가 없으면 `null`(허위 출처 금지).
- `beep`은 휴식·시간형 종료 3·2·1초 전에 한 번씩. 소리·진동은 화면 쪽이 낸다.
- `weightKg` 자동 채움 순서: 루틴 항목 `weightKg` → `lastSetOf` → `load.suggestedKg`.

### 5.9 UI v3 추가 계약 (홈트-14, ChatGPT, 2026-12-13)
기준은 feat/ui-v3의 ccda5c2입니다. 기존 ht2.* 저장 형식과 홈트-12의 routineId, isPaused()를 유지합니다.

#### session.js

- `restInfo(step, next)` → { kind, round, totalRounds }. 같은 바퀴 내 동작 전환은 switch, 다음 바퀴 또는 같은 일반 운동 다음 세트는 round, 블록 전환 또는 일반 운동 종목 변경은 block입니다. round와 totalRounds는 다음 단계 기준이며 다음 단계가 없으면 end와 null 두 개를 반환합니다.
- `nextPreview(next, exercisesById)` → { exerciseId, name, shortName, gifUrl, posterUrl, mode, reps, durationSec, perSide, weightKg, weightLabel } 또는 다음 동작이 없으면 null입니다. 중량이 있는 덤벨은 ‘한 손’, 원판과 요가볼은 ‘무게’, 나머지는 null입니다. weightKg가 null이면 숫자와 라벨을 함께 숨깁니다.
- `session.current()`에 restInfo와 nextPreview를 추가합니다. restInfo는 휴식 중에만 값을 가지며 nextPreview는 다음 단계가 있으면 준비와 운동 중에도 사용할 수 있습니다.
- `session.steps()` → Step[]. 대체 운동을 반영한 사본이며 횟수 배열도 복사합니다.
- `session.isPaused()` → boolean. 기존 홈트-12 구현 그대로이며 복구한 세션에서도 실제 정지 상태를 읽습니다.

#### stats.js

- `doneSummary(session.completedSets(), session.steps())` → { warmup, main, cooldown, exercises: [{ exerciseId, sets }] }. 실제 완료된 세트만 집계합니다. finisher는 main에 더하고 대체 운동은 수행한 종목명 기준입니다.
- `sameWeightSeries(records, exerciseId)` → { weights, defaultWeight, byWeight }. 유효한 중량과 횟수가 있는 날만 한국 날짜별 최고 횟수로 집계합니다. weights는 사용 일수 내림차순, 동률은 최근 사용순입니다. defaultWeight는 최근 유효 중량 또는 null입니다. byWeight[kg]는 { date, maxReps } 오름차순 배열입니다.
- `weekStrip(records, now)` → 월요일부터 일요일까지 { date, dayOfMonth, isToday, routineIds } 일곱 칸입니다. 날짜는 한국 시간 YYYY-MM-DD이며 하루의 routineIds는 종료 시각 순입니다.

#### 통합 참고

- 위 다섯 함수는 js/core/index.js에서 가져올 수 있습니다. 완료 집계에는 completedSets()의 결과를 그대로 전달합니다. 같은 동작이 여러 블록에 등장하면 세트 사본의 비열거 속성 stepIndex로 구별합니다. 이 값은 저장하거나 내보내지 않습니다.
- 기존 저장 형식에는 모든 세트의 단계 번호가 없습니다. 재접속 후 위치를 알 수 없는 과거 세트는 종목과 세트 번호를 순서대로 매칭합니다. 동일한 번호와 종목이 반복되고 앞 구간을 건너뛴 경우에는 복구된 과거 구간의 정확한 구분에 한계가 있습니다.

## 6. 7일 루틴 배치 (v2.0 시작값)

슈퍼세트 안 종목 사이 휴식 15초, 표의 휴식은 한 바퀴 뒤 휴식. 예상 시간(v2.1, 검사기 기준): 상체 A 58.9 · 하체 A 59.0 · 유산소와 코어 61.5 · 상체 B 59.7 · 하체 B 57.3 · 상체 C 56.3 · 스트레칭과 회복 31.1분. 시간 범위를 벗어나면 본 운동 마지막 블록 라운드부터 조정한다. 암 슬링 행잉 니 레이즈(ex_31)는 주 3회(Day 3·5·6)까지.

| Day | 블록 | 종목 (횟수·시간) | 라운드 · 휴식 |
| --- | --- | --- | --- |
| 1 상체 A | 준비 | ex_25 좌우 8회 → ex_20 좌우 8회 → ex_19 좌우 8회 → ex_17 15회 → ex_18 좌우 12회 | 1 |
| 1 상체 A | 본1 | ex_32 8~12 + ex_33 10~12 | 4 · 75초 |
| 1 상체 A | 본2 | ex_01 10~12 + ex_28 12~15 | 4 · 60초 |
| 1 상체 A | 본3 | ex_03 12~15 + ex_05 12~15 | 3 · 60초 |
| 1 상체 A | 본4 | ex_29 12~15 + ex_34 10~12 | 3 · 45초 |
| 1 상체 A | 본5 | ex_30 좌우 10 + ex_09 좌우 8 | 3 · 45초 |
| 1 상체 A | 마무리 | ex_23 좌우 45초 → ex_24 1분 30초 | 1 |
| 2 하체 A | 준비 | ex_25 좌우 10회 → ex_20 좌우 10회 → ex_12 12회 → ex_27 좌우 10회 | 1 |
| 2 하체 A | 본1 | ex_11 10~12 + ex_14 좌우 15 | 4 · 75초 |
| 2 하체 A | 본2 | ex_36 10~12 + ex_27 좌우 15 | 3 · 60초 |
| 2 하체 A | 본3 | ex_13 좌우 10~12 + ex_15 좌우 12~15 | 3 · 60초 |
| 2 하체 A | 본4 | ex_09 좌우 8 + ex_37 좌우 30초 | 3 · 45초 |
| 2 하체 A | 마무리 | ex_21 좌우 45초 → ex_22 좌우 45초 | 1 |
| 3 유산소와 코어 | 준비 | ex_25 좌우 8회 → ex_20 좌우 8회 → ex_16 가볍게 5분 | 1 |
| 3 유산소와 코어 | 본1 | ex_16 강하게 40초 + ex_16 가볍게 1분 20초 | 7 · 0초 |
| 3 유산소와 코어 | 본2 | ex_16 대화 가능한 강도 22분 | 1 |
| 3 유산소와 코어 | 본3 | ex_31 8~12 + ex_30 좌우 10 + ex_06 12 | 3 · 45초 |
| 3 유산소와 코어 | 마무리 | ex_22 좌우 30초 → ex_21 좌우 30초 → ex_24 1분 | 1 |
| 4 상체 B | 준비 | ex_25 좌우 8회 → ex_20 좌우 8회 → ex_19 좌우 8회 → ex_17 15회 → ex_18 좌우 12회 | 1 |
| 4 상체 B | 본1 | ex_07 8~10 + ex_33 10~12 | 4 · 75초 |
| 4 상체 B | 본2 | ex_08 좌우 10~12 + ex_05 12~15 | 4 · 60초 |
| 4 상체 B | 본3 | ex_02 10~12 + ex_35 10~12 | 3 · 60초 |
| 4 상체 B | 본4 | ex_34 10~12 + ex_29 12~15 | 3 · 45초 |
| 4 상체 B | 본5 | ex_10 10~15 + ex_30 좌우 10 | 3 · 45초 |
| 4 상체 B | 마무리 | ex_23 좌우 45초 → ex_24 1분 30초 | 1 |
| 5 하체 B | 준비 | ex_25 좌우 10회 → ex_20 좌우 10회 → ex_12 12회 → ex_27 좌우 10회 | 1 |
| 5 하체 B | 본1 | ex_36 10~12 + ex_14 좌우 15 | 4 · 75초 |
| 5 하체 B | 본2 | ex_11 12~15 + ex_27 좌우 15 | 3 · 60초 |
| 5 하체 B | 본3 | ex_26 12~15 + ex_12 15 | 3 · 60초 |
| 5 하체 B | 본4 | ex_31 8~12 + ex_30 좌우 10 | 3 · 45초 |
| 5 하체 B | 마무리 | ex_21 좌우 45초 → ex_22 좌우 45초 | 1 |
| 6 상체 C | 준비 | ex_25 좌우 8회 → ex_20 좌우 8회 → ex_19 좌우 8회 → ex_17 15회 → ex_18 좌우 12회 | 1 |
| 6 상체 C | 본1 | ex_01 10~12 + ex_04 12~15 | 4 · 75초 |
| 6 상체 C | 본2 | ex_32 10~12 + ex_28 12~15 | 4 · 60초 |
| 6 상체 C | 본3 | ex_10 10~15 + ex_06 12 | 3 · 60초 |
| 6 상체 C | 본4 | ex_35 10~12 + ex_34 10~12 | 3 · 45초 |
| 6 상체 C | 본5 | ex_31 8~12 + ex_37 좌우 30초 | 3 · 45초 |
| 6 상체 C | 마무리 | ex_23 좌우 45초 → ex_24 1분 30초 | 1 |
| 7 스트레칭과 회복 | 준비 | ex_25 좌우 10회 → ex_20 좌우 10회 → ex_19 좌우 10회 → ex_18 좌우 12회 | 1 |
| 7 스트레칭과 회복 | 본1 | ex_24 1분 30초 → ex_39 좌우 1분 → ex_18 좌우 12회 → ex_17 15회 | 1 |
| 7 스트레칭과 회복 | 본2 | ex_21 좌우 1분 + ex_22 좌우 1분 + ex_38 좌우 45초 + ex_23 좌우 45초 | 2 · 20초 |
| 7 스트레칭과 회복 | 마무리 | ex_24 1분 30초 → ex_21 좌우 45초 | 1 |

준비운동은 하체·고관절 가동성(ex_25·ex_20) → 상체 날은 등·어깨 준비(ex_19·ex_17·ex_18), 하체 날은 가벼운 브릿지와 무릎 끝 펴기(ex_12·ex_27). 실내자전거는 Day 3에만. 근력 날은 피니셔 없이 끝낸다.


## 7. v2.5 소도구·SNPE 종목 (2026-12-13, 사용자 요청)

사용자가 가진 도구: 요가 블럭 240g(가벼운 것)·420g(단단한 것), 스트레칭 밴드(긴 납작 라텍스 밴드), 요가 스트랩(고리·버클 달린 긴 끈), SNPE 자세교정벨트(허벅지·종아리·발목 벨트, 골반 벨트).
**v2.5.1 실제 상품(홈트-4 Gemini 확인, 비슈누 공식몰 교차 확인):** 요가 블럭 240g·420g은 크기가 같다(약 22×15×7.5cm, EVA). 240g은 가볍고 420g은 고밀도라 더 단단하다 → 두께가 아니라 색으로 구분(240g 마블 블루/베이지, 420g 브라운/올리브). 스트레칭 밴드는 '6단계 고리형(마디 나눔) 요가밴드'(직물 탄력, 마디 고리에 손목·발을 끼움). 요가 스트랩은 245cm, 끝에 **사각 버클**(고리가 따로 있지 않음 → 버클로 고리를 만들어 손목·발에 건다). SNPE는 바른 자세 벨트(허벅지·종아리·발목 벨크로)와 골반밴드.

**신체 제약 적용:** SNPE 기본 동작 중 '무릎 꿇고 다리 묶어 뒤로 눕기'(오른무릎 깊은 굽힘·바닥 접촉)와 '척추 구르기'(무릎 끌어안고 쥐기, 충격)는 넣지 않는다. '손 뒤로 깍지'는 손가락 부담 때문에 요가 스트랩을 손목에 걸어 대신한다. 스트랩·밴드는 손으로 세게 쥐지 않고 손목·팔뚝·발바닥에 건다. 블럭은 손바닥으로 누르거나 몸 아래 받치는 용도로만 쓴다.

| ID | 종목 | 장비 | 기록 | 주의 |
| --- | --- | --- | --- | --- |
| ex_40_block_pelvic_tilt | 누워서 블럭 끼고 골반 말기 | 요가 블럭 240g(무릎 사이) + 매트 | 횟수 | 허리를 바닥에 눌러 붙이기, 무릎 90° |
| ex_41_block_supported_bridge | 블럭 받친 브릿지 휴식 (마무리) | 요가 블럭 420g(천골 아래, 낮은 높이) + 매트 | 시간 | 허리 불편하면 블럭 높이 낮춤, 무릎 90° |
| ex_42_block_chest_opener | 블럭 위에 누워 가슴 열기 (마무리) | 요가 블럭 240g(날개뼈 아래) + 420g(머리 아래) + 매트 | 시간 | 팔은 어깨 높이 아래로 벌려 내려놓기 |
| ex_43_strap_supine_leg_open | 누워서 스트랩 다리 옆으로 벌리기 (마무리) | 요가 스트랩(버클로 만든 고리를 발바닥에, 끝은 팔뚝에 감기) + 매트 | 시간, 좌우 | 손으로 쥐지 않음, 반대쪽 골반 바닥에 |
| ex_44_strap_behind_back_chest_open | 스트랩 등 뒤로 가슴 열기 | 요가 스트랩(등 뒤, 버클로 만든 고리와 끝을 양 손목에) | 횟수 | 팔은 아래로만, 어깨 주의 |
| ex_45_band_seated_no_money | 앉아서 밴드 팔 바깥 벌리기 | 6단계 고리형 밴드(마디 고리에 손목 끼우기) + 평벤치 | 횟수 | 팔꿈치 옆구리 고정, 손 쥐지 않음 |
| ex_46_snpe_belt_bridge | SNPE 허벅지 벨트 브릿지 | SNPE 벨트(허벅지) + 매트 | 횟수 | 무릎 90°, 무릎을 벨트에 맞대고 모으기 |
| ex_47_snpe_prone_leg_lift | SNPE 엎드려 다리 들기 | SNPE 벨트(허벅지·발목) + 매트 | 횟수 | 무릎 90° 이하 굽힘, 발등이 바닥(발끝 지지 아님), 허리 꺾지 않기 |
| ex_48_snpe_chair_pose | SNPE 벨트 의자 자세 | SNPE 벨트(허벅지) + 요가 스트랩(등 뒤 손목) | 시간 | 무릎 45° 이하(shallow), 목은 통증 없는 범위만 |
| ex_49_snpe_wall_posture_hold | SNPE 골반 벨트 벽 바른 자세 | SNPE 골반 벨트 + 벽 | 시간 | 뒤통수·날개뼈·엉덩이 벽에, 턱 당기기 |

- 장비 값 추가: `yoga-block`, `yoga-strap`, `stretch-band`, `snpe-belt`. ex_40~ex_43은 마무리(cooldown) 범주로 쓸 수 있고, 검사기 마무리 종목 목록에 ex_41~ex_43을 더했다.
- 무게: 블럭·스트랩·SNPE는 `load.type: "none"`, 스트레칭 밴드는 `"band"`, `suggestedKg: null`.

**루틴 배치 원칙(사용자 선택: 매일 짧게 + 7일차 확대):**

| Day | 넣는 곳 | 종목 |
| --- | --- | --- |
| 1·4·6 상체 | 본 운동 끝 '자세' 슈퍼세트 2바퀴 | ex_47 + ex_44 (v2.7: ex_49는 사용자 요청으로 루틴에서 뺌, '동작' 탭에만 남음) |
| 1·4·6 상체 | 마무리 | ex_42 추가(ex_23·ex_24 중 1개와 함께) |
| 2·5 하체 | 본 운동 끝 'SNPE' 슈퍼세트 2바퀴 | ex_46 + ex_47 |
| 2·5 하체 | 마무리 | ex_43 추가 |
| 3 유산소와 코어 | 본3(코어) 뒤 | ex_48 + ex_40 2바퀴 |
| 7 스트레칭과 회복 | 본1·본2 | ex_40·ex_41·ex_43·ex_44·ex_45·ex_46·ex_47 중 5종 이상, 30~40분 유지 |

시간이 범위를 넘으면 각 날 본 운동 마지막 근력 블록(예: 상체 본5, 하체 본4)의 라운드를 1 줄인다. 상체 날의 ex_45는 준비(ex_17 자리 대체 가능)로 넣어도 된다.

검사 규칙 12 (v2.5): 근력·유산소 날은 ex_46~ex_49 중 1종 이상, 스트레칭 날은 ex_40~ex_49 중 5종 이상. 새 종목 설명에 '깍지'·'무릎 꿇'이 들어가면 반려. ex_48은 `knee: "shallow"`.
