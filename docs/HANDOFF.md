# 진행 상황 (HANDOFF)

## 2026-12-15 — v3.0 7일 루틴 → 축분할 12주 D1~D6 교체 (사용자 선택 "지금 7일 루틴을 축분할로 교체", Claude)
- 근거: 드라이브 02_결과물/축분할 최종본 구글 시트(12주 714행). 12주 = (스트렝스·볼륨·30회 채우기·디로딩) × 3사이클, 사이클마다 RPE 7·8·9(채우기는 9), 12주차는 쉬는 주. D5(회복+자전거)·D6(보조+니업)은 선택하는 날.
- data/routines.json(ChatGPT 파일, 사용자 요청 예외): day1~7 → axis_d1~d6. blocks = 스트렝스 주, weekBlocks.volume/effective/deload = 다른 주. 항목에 rpe(사이클 1 기준)·fill(N회 채우기)·note·weekdayAlt(D4 엎드려 로우 평일 → 벤트 오버 밴드 로우, 원암 로우 중복 방지). D1~D4·D6 끝에 존2 실내자전거 20분(finisher), SNPE 브릿지 2세트로 SNPE 습관 유지. 생성 스크립트: 프로젝트 파일 axis-split/gen_routines.py + tm.mjs(targetMinutes).
- data/exercises.json: 새 종목 ex_67~74(고블릿 박스 스쿼트·앉아 밴드 레그 익스텐션·밴드 슈러그·엎드려 밴드 레그 컬·인클라인 덤벨 컬·매트 리버스 크런치·벽 짚고 싱글레그 RDL·앉아 밴드 레그 컬)는 Claude 임시 데이터 → GPT T31-C 납품으로 바꿀 것. 그림은 Gemini T32-G(아직 없음, 화면은 GIF 없을 때 글자 대체).
- js/core/data.js(ChatGPT 파일, 사용자 요청 예외): ID 8개, AXIS_ROUTINE_IDS, axisPosition·axisMonday·resolveAxisRoutine — loadData가 settings.axisStart(시작 주 월요일, 한국 시간)로 주차를 구해 blocks를 고르고 focus 앞에 'N주차 유형', 세트 배지(label)에 RPE·채우기 표시. WEEKDAY_SWAPS ex_71→ex_35, flattenRoutine이 weekdayAlt 반영. session.js: 첫 startSession 때 axisStart 저장. 화면 파일은 바꾸지 않음.
- 검사기 v3: 루틴 id·kind, weekBlocks 각각 검사, 자전거는 finisher 블록 허용, targetMinutes 자유(20 이상), 안 쓰는 종목은 알림, ex_70 발가락 세움 허용. 스키마 2개 갱신. test.mjs: 종목 74·루틴 6, 옛 루틴에 묶인 시험을 새 루틴(D2 힙 쓰러스트→RDL 등)·시험용 슈퍼세트로 바꿈, v3 시험 3개(주차 계산·RPE/채우기 배지·평일 대체·첫 시작일 저장) 추가 → ALL PASS 44. sw ht2-21.
- 예상 시간: D1 약 97분, D2 81, D3 92~95, D4 82, D5 70, D6 78(디로딩 44). 사용자 요청대로 줄이지 않음.
- 화면 확인(크롬): 홈 '1주차 스트렝스 · 허벅지 앞·가슴·팔', 운동 화면 배지 '내리기 3~4초 · RPE 7', 시작 주를 바꾸면 '3주차 30회 채우기'·1세트 30회. pageerror 0.
- 남은 일: T31-C·T32-G 검수와 반영(GIF, 미디어 캐시 올리기), 주간 목표 '/7' 표시(stats.js)는 그대로, 시작 주를 바꾸는 화면 없음(필요하면 다음에). main 병합·배포는 사용자 "main 병합 승인" 후.

## 2026-12-14 22:10 — 그림 9장 검수·반영: 엎드려 Y 들기 + 킥백 발가락 세움 (사용자 "검수해줘", Claude)
- 작업보드 14번(ex_66 3장, 다시)·15번(ex_59·ex_60 킥백 6장) Gemini 납품 검수 통과: 매트에 닿는 발은 모두 발가락 세워 짚기(발등 안 닿음), ex_66은 다른 그림과 같은 회색 해부학 화풍·검은 머리 남성, 팔 Y자·수건 유지. 킥백 몸·밴드 위치는 이전 그림과 같고 양말이 맨발로 바뀜(9장 모두 맨발이라 일관). 밴드 킥백 start의 움직이는 발은 매트에서 떠 있음.
- 2048px → 1024px(LANCZOS)로 assets/frames에 저장, make_gif: ex_66 4.0초 277KB, ex_59 4.5초 593KB, ex_60 4.5초 479KB. 미디어 캐시 gifs-12→gifs-13.
- validate 통과(5일차 66.9분 참고 경고만), test FINAL PASS GROUPS 40·PASS 42, 동작 상세 3종 GIF 480×480 로드·pageerror 0.
- 남은 일: 사용자 "main 병합 승인" 후 어깨·발가락 변경과 함께 배포.

## 2026-12-14 21:45 — 엄지발가락 통증 방향 정정: 아래로 꺾일 때만 아픔 (사용자, Claude)
- 사용자: "발가락을 위로 올리는 건 안 아프고 엄지발가락을 아래로 꺾는 게 아파" + 엎드릴 때 발 위치 "추천해줘"(킥백 그림 질문은 답 없음 → 그림도 다시 그리는 쪽으로 가정).
- 이전 안내 '발등을 매트에 눕혀 발가락이 꺾이지 않게'는 오히려 엄지발가락을 아래로 누르는 자세 → 모두 '발가락을 세워 발가락 끝으로 매트를 짚기'로: ex_59·ex_60(버티는 발, toeLoad true + validate TOE_ALLOWED·test 조건 갱신), ex_66 엎드려 Y 들기, ex_47 SNPE 엎드려 다리 들기(return 문구), ex_06 슈퍼맨 풀 다운(toe 불편할 때 추가), ex_50 SNPE 구르기(발끝 몸 쪽으로 당기기, 바닥에 안 닿아도 됨).
- 그림: ex_66 납품(작업보드 14번)은 발등 눕힘 + 화풍 다름(살구색 피부·갈색 머리) → 반려, 지시서 v1.1(발가락 세움)로 다시. 킥백 6장 다시 그리기 T30-G(작업보드 15번).
- validate·test 통과.

## 2026-12-14 21:35 — 오른쪽 어깨 앞 통증(가벼움) 대응 (사용자 요청·선택, Claude)
- 사용자: "아픈게 오른쪽 어깨 앞, 많이는 아님" + 인스타 영상(어깨 앞 아픈 사람은 팔꿈치 붙이고 팔을 뒤로 돌리는 외회전 금지 — 굳은 가슴 때문에 팔뼈가 앞으로 밀림). 후보 4묶음 제시 후 선택: ①외회전 → 교체, ②깊은 프레스 → 그대로, ③아놀드 → (레터럴 레이즈는 예전 사용자 제외 결정이라 재확인) 리버스 플라이 세트 늘리기, ④가슴 늘리기 → 그대로.
- ① 새 종목 ex_66 엎드려 Y자 팔 들기(warmup, 매트, 10회): 1·4·6·7일차 준비운동의 ex_18 자리. 7일차 본운동의 ex_18·ex_45(앉아서 밴드 팔 바깥 벌리기) 제거.
- ③ 4일차 ex_07 아놀드 프레스 제거 → 슈퍼세트 짝이던 ex_33 로우는 단독 4세트(휴식 60초, format straight), ex_05 리버스 플라이 4→5세트. (평일 대체 ex_07→ex_65는 더 이상 쓰이지 않음)
- 검사기: UPPER_PREP ex_18→ex_66, EXCLUDED_FROM_ROUTINES에 ex_18·ex_45·ex_07. 스키마·ID 목록·library 검색어, test.mjs 종목 수 65→66·준비운동 기대값 갱신. sw ht2-20.
- 시간: 4일차 53.4분(참고 범위 아래, 제한 없음), 7일차 34.4분. validate·test 통과, 상세 화면 오류 0. ex_66 그림 T29-G(작업보드 14번).

## 2026-12-14 10:15 — 벽 가슴 스트레칭 그림이 설명과 다름 (사용자 "동작이 설명하고 안맞아", Claude)
- 확인: 그림은 팔을 곧게 펴 손끝만 벽에, 몸통 회전 없음(고개만), 장면 2장. 설명은 아래팔·손바닥을 벽에 대고 몸통을 벽 반대쪽으로 회전. 손가락으로 벽을 미는 모습이라 손가락 기준에도 어긋남.
- T28-G 납품(작업보드 13번) 통과: 아래팔·손바닥 벽, 몸통 회전(active≈peak, 회전폭 작음). 그림은 팔꿈치 어깨 높이·아래팔 세움(90/90) → 설명 '어깨 높이 아래'를 '팔꿈치는 어깨 높이를 넘지 않게'로 맞춤(phaseCues·rom·guide·alt). GIF 8초 525KB, 미디어 gifs-12, sw ht2-19. validate·test 통과, 상세 GIF 로드·오류 0.
- 배포: 사용자 'Main 병합 승인'(12-14 10:46)으로 main fast-forward(4f0c6ff), Pages 완료 확인. 실제 주소 sw ht2-19·gifs-12, ex_23 새 설명 확인.

## 2026-12-14 08:55 — ex_63을 일반 원암 로우(무릎 벤치)로 (사용자 "올려도 돼", Claude)
- 이름 '벤치 원암 덤벨 로우', 덤벨 반대쪽 무릎·손을 벤치에, 다른 발 바닥. knee safety none→moderate, 오른무릎 불편할 때(두 발 바닥 방식) 추가. 드라이브 T27-G 지시서 v1.1로 같은 내용 반영(작업보드 12번 '대기' 상태였음).

## 2026-12-14 08:45 — 인클라인 벤치는 주말에만: 평일 자동 대체 (사용자 요청·선택 "평일엔 자동 대체", "평벤치는 평일에도 가능", Claude)
- 새 종목 4개(평벤치 기준): ex_62 평벤치 덤벨 프레스(←ex_32), ex_63 벤치 원암 덤벨 로우(←ex_33, 두 발 바닥·무릎 벤치 X, perSide, dumbbell-single 10kg), ex_64 벤치에 앉아 숙여 리버스 플라이(←ex_05), ex_65 평벤치에 앉아 아놀드 프레스(←ex_07). 65종.
- data.js(ChatGPT 파일, 사용자 요청 예외): WEEKDAY_SWAPS·isWeekend·weekdaySwapOf 추가, flattenRoutine 6번째 인자 swapOf(기본 없음 → 기존 호출·테스트 영향 없음). 대체는 루틴의 횟수·세트를 그대로 두고 종목만 바꿈. session.js startSession과 home.js 미리보기에 weekdaySwapOf 전달 → 운동을 시작한 날(기기 시각) 기준, 시작 후 저장된 단계는 그대로.
- library.js: 인클라인 종목/대체 종목 상세에 평일 안내 문구, 영상 검색어 4개. ID 목록(validate·스키마 2개·data.js), 선택 종목 목록에 4개, test.mjs 종목 수 61→65·skipTo가 평일 대체 반영·'v2.14 weekday incline swap' 테스트 추가. sw ht2-18.
- 시간(예상): 1일차 주말 64.8/평일 67.4분(한 팔 로우가 좌우라 +2.6분), 4일차 56.1/58.7, 6일차 62.2/62.2.
- 확인: validate 통과, test 40+2, 1일차 실제 흐름(월요일)에 평벤치 프레스·한 팔 로우·앉아 리버스 플라이로 진행·오류 0, 상세 안내 문구 표시.
- T27-G 납품 12장(작업보드 12번) 검수 통과(작은 점: ex_64 active는 한 팔만 먼저 올라간 모습, ex_63 peak 강조색이 옅음 — 동작 전달 문제없음). GIF 4.0초 4개(555~782KB), 미디어 캐시 gifs-11. 상세 4종 GIF 로드·오류 0, validate·test 통과.
- 배포: 사용자 'Main 병합 승인'(12-14 09:05)으로 main fast-forward(a90c02e). Pages 빌드가 약 8분 걸림(진행 중 확인 후 완료). 실제 주소에서 data.js WEEKDAY_SWAPS 4쌍·weekdaySwapOf, sw.js ht2-18·gifs-11 확인.

## 2026-12-14 08:30 — 상체 날 땅콩볼 등 풀기를 준비운동으로 (사용자 승인 "네", Claude)
- 1·4·6일차 마무리의 ex_24(90초)를 준비운동 '벤치에 앉아 등 돌리기' 앞으로 옮김(준비 5.4→7.2분). 마무리가 2.8분으로 3분 규칙 미달 → 남은 ex_42 폼롤러 가슴 열기를 60→90초(마무리 3.3분). 1일차 64.8·4일차 56.1·6일차 62.2분.
- test.mjs 조건 갱신(테스트 조건 갱신 예외): 상체 날 준비운동 기대 목록에 ex_24 추가(시간형 90초 확인), nextPreview 테스트의 첫 본운동 단계 번호 5→6.
- 확인: validate 통과, test 40, 1일차 실제 흐름(시작→끝→기록) 오류 0.

## 2026-12-14 08:15 — T24-G·T25-G 그림 통합 + 새 동작 ex_61 땅콩볼 목 뒤 풀기 (Claude)
- 작업보드 9·10번 납품 검수 통과(10번은 start≈active 작은 점, 통과). 1024px frames → GIF: ex_42 5.5초 333KB, ex_24 8.0초 671KB. sw VERSION ht2-17, 미디어 gifs-10.
- 사용자가 Gemini에 땅콩볼 목 마사지 그림을 직접 요청 → ex_61_peanut_ball_neck_release 추가(cooldown, 땅콩볼·매트, 60초, 템포 5.5초, 뒤통수 아래·턱 당기기·작게 돌리기). 7일차 첫 땅콩볼 등 풀기 다음에 넣음(37.4분). painModifications는 neck 영역이 허용 목록에 없어 비움 → 어지럼·저림 중단은 keyCues에. ID 목록(data.js·validate·스키마 2개)·test 종목 수 60→61·library.js 검색어(사용자 요청 예외).
- 확인: validate 통과, test 40, 동작 상세 ex_42·ex_24 GIF 로드, ex_61은 그림 자리 비어 보임(납품 전), 오류 0.
- T26-G 납품(작업보드 11번) 검수 통과: 뒤통수 아래 땅콩볼, 중립→턱 당김→고개 작게 돌림, 무릎 세움·팔 몸 옆. GIF 5.5초 211KB. 세 동작 상세 GIF 로드·오류 0, validate·test 통과.
- 배포: 사용자 'Main 병합 승인'(12-14 08:26)으로 main fast-forward(6f35d55). 실제 주소에서 sw.js ht2-17·gifs-10, exercises.json ex_42 폼롤러·ex_24 땅콩볼·ex_61 땅콩볼 목 뒤 풀기 확인.

## 2026-12-14 — 폼롤러·땅콩볼 반영 후 루틴 점검 (사용자 "수정하거나 추가할게 있으면 반영", Claude)
- 7일차 스트레칭에 땅콩볼 등 풀기가 2번(준비·마무리), 폼롤러 가슴 열기는 없음 → 마무리 쪽 땅콩볼(90초)을 ex_42 폼롤러 가슴 열기(90초)로. 시간 변화 없음(약 36분).
- 추가하지 않음: 폼롤러 종아리·햄스트링·허벅지 굴리기(손이나 팔뚝으로 몸을 받쳐야 해 손가락·손목 부담, 근력 날 시간 이미 65분 근처). ARCHITECTURE v2.13 줄 추가.
- 확인: validate 통과, test 40.

## 2026-12-14 — 등 위쪽 풀기를 폼롤러 → 땅콩볼로 (사용자 "땅콩볼도 있어", Claude)
- ex_24: '땅콩볼 등 위쪽 풀기'(가운데 홈에 등뼈, 엉덩이는 매트, 손바닥으로 머리 받치고 말았다 젖히기, 한 칸씩 위로). 무릎 safety moderate→none(엉덩이 들지 않음). 장비 peanut-ball 추가(스키마·validate·data.js·library.js, 사용자 요청 예외). 폼롤러는 ex_42 가슴 열기에만 씀.
- 티켓 T25-G v1.1(드라이브 새 문서, 폼롤러 판은 휴지통), 작업보드 10번 줄 갱신. 확인: validate 통과, test 40, 상세 '땅콩볼 · 매트'·오류 0.

## 2026-12-14 — 폼롤러가 나은 동작 점검·변경 (사용자 요청 "폼롤러를 쓰는게 더 나은게 있으면 수정", Claude)
- 60종 장비를 훑어 바꿀 것 1개: ex_24 벽 마사지볼 등 풀기 → '폼롤러 등 위쪽 풀기'(바닥, 폼롤러 가로, 손바닥으로 머리 받침, 엉덩이 살짝 들고 굴림). ID·시간·템포 유지, 무릎 safety shallow→moderate(90° 고정), 오른무릎·손가락 불편할 때 추가. library.js 영상 검색어(사용자 요청 예외).
- 바꾸지 않음: ex_39 마사지볼 둔근(폼롤러는 손으로 몸을 받쳐야 해 손가락·손목 부담, 공이 더 정확), ex_40·41 블럭(무릎 사이 조이기·엉치 받침은 블럭이 안정적), 나머지 스트레칭.
- 확인: validate 통과, test 40, 동작 상세 표시·오류 0. 그림 T25-G(드라이브·작업보드 10번).

## 2026-12-14 — 가슴 열기(마무리)를 요가 블럭 → 폼롤러로 (사용자 요청, Claude)
- 사용자: "유튜브에 없는 동작인데 그냥 폼롤러로 하는게 맞지 않을까?" + "폼롤러 있어".
- ex_42_block_chest_opener: ID 유지(기록·루틴 3곳 유지), 이름 '폼롤러 위에 누워 가슴 열기 (마무리)', 장비 foam-roller·mat, 단계 설명·준비·핵심·실수·어깨 불편할 때 갱신. 시간·템포 변경 없음.
- 장비 foam-roller 추가: 스키마 enum, validate 장비 목록, data.js 장비 목록(ChatGPT 파일), library.js 장비 이름·영상 검색어(Gemini 파일) — 사용자 요청 예외.
- 확인: validate 통과, test 40, 390×844 동작 상세 '폼롤러 · 매트' 표시·오류 0.
- 남음: T24-G 그림(드라이브 티켓·작업보드 9번, 지금은 블럭 그림), 그림 통합 뒤 사용자 'main 병합 승인'.

## 2026-12-13 21:30 — 배포본 전체 점검 (사용자 요청, Claude)
- validate 통과(3·5일차 시간 참고 경고만), test 40, 60종 그림·첫 장면 파일 모두 있음.
- 390×844·320×700 홈·달력·동작·목표·기록 화면 가로 넘침 없음, 페이지 오류 0. 동작 상세 60개 GIF 모두 로드.
- 실제 흐름(가짜 시계): 1일차 상체 A·2일차 하체 A 시작→세트 완료→휴식 넘기기→중간 새로고침 이어하기→끝→기록 저장→기록 화면. 오류 0, 2일차에 '맨몸 글루트 킥백' 기본 확인.

## 2026-12-13 — T22-G·T23-G 그림 통합 (Gemini 납품 9장, Claude)
- 작업보드 7·8번 납품(02_결과물 › 홈트, 2048px) 검수 통과: 데드버그 양손 작은 토닝볼·반대쪽 팔다리, 킥백 버티는 발 발등 눕힘·손바닥 펴서 지지·허리 꺾임 없음, 밴드 끝은 손바닥 아래. 세 장 카메라·바닥선 동일.
- 1024px로 줄여 assets/frames/{ex_09,ex_59,ex_60}에 저장, make_gif.py로 GIF·첫 장면 JPG 조립(ex_09 4.0초 568KB, ex_59 4.5초 507KB, ex_60 4.5초 421KB). sw 미디어 캐시 gifs-8 → gifs-9(데드버그 다시 그림).
- 확인: validate 통과, test 40, 390×844 동작 상세 세 종목 GIF 480px 로드·오류 0.
- 배포: 사용자 'main 병합 승인'(19:17)으로 main fast-forward(aa2217e). 실제 주소에서 exercises.json에 '데드버그 토닝볼'·ex_59·ex_60, sw.js VERSION ht2-16·미디어 gifs-9 확인.

## 2026-12-13 — 바닥 킥백 기본값을 맨몸으로 (사용자 요청 "미선택시 맨몸이 기본", Claude)
- 2일차 자리를 ex_60(맨몸)으로, CHOICE_GROUPS 키를 ex_60(순서 맨몸→밴드), validate 선택 종목을 ex_59로, library.js CHOICE_DAYS 키 변경.

## 2026-12-13 — '요가볼' 표기를 '토닝볼'로 (사용자 요청, Claude)
- weight-ball 장비 표시 '토닝볼(0.5·1kg)'(library.js), ex_03 '토닝볼 스벤드 프레스', ex_09 '데드버그 토닝볼' 및 설명 문장 전부. ID·장비 키(weight-ball)는 그대로. validate 통과, test 40, 동작 상세 표시 확인.

## 2026-12-13 — 벤치 킥백 → 바닥 킥백(밴드/맨몸 선택) (사용자 요청, Claude)
- 사용자: "벤치가 이렇게 높지 않아. 바닥에서 밴드 이용하는 거나 맨몸으로 선택하게" + 참고 영상 2개(밴드로 하는 킥백, 맨몸 글루트 킥백).
- 새 종목 ex_59_band_quadruped_kickback(세라밴드·매트, band), ex_60_bodyweight_quadruped_kickback(매트, bodyweight). 12~15회 3세트, 템포 4.5초. 네발 자세라 무릎이 매트에 닿음 → 사용자 요청 예외, 불편할 때에 '매트 두 겹·수건' 넣음. 버티는 발은 발등을 눕혀 발가락 꺾임 없음(toeLoad false).
- 2일차 하체 A의 ex_15 자리를 ex_59로 바꾸고 CHOICE_GROUPS에 ex_59 그룹(ex_59/ex_60) 추가(data.js — ChatGPT 파일, 사용자 요청 예외). ex_15는 루틴 제외 목록(동작 탭에는 남음, 예전 기록 유지). validate IDS·선택 종목, 스키마 enum 2개, test.mjs 종목 수 58→60(테스트 조건 갱신).
- library.js: 선택 안내 문구가 '하체 날(2·5일차)'로 고정돼 있어 그룹별 문구(CHOICE_DAYS)로 나눔, 영상 검색어 2개(Gemini 파일, 사용자 요청 예외).
- 확인: validate 통과(2·3·5일차 시간 경고는 기존, 2일차 65.7→66.4분), test 40. 390×844 ex_59 상세에 '루틴에서 할 종류' 두 버튼·'하체 A 날(2일차)' 문구, 벽 스쿼트 그룹은 '하체 날(2·5일차)' 유지, 오류 0.
- 남음: T23-G 그림 6장(지금은 그림 자리 비어 보임), T22-G 데드버그 그림. 사용자 'main 병합 승인' 후 배포.

## 2026-12-13 — 데드버그를 덤벨 → 양손 요가볼로 변경 (사용자 요청 "반영해줘", Claude)
- 사용자: 덤벨 홀드 대신 요가볼(토닝볼)로, 참고 영상(리부트필라테스 토닝볼 데드버그)과 같은 방식.
- data/exercises.json ex_09_dead_bug_hold: ID는 그대로(기록·루틴 유지), 이름 '데드버그 요가볼', 장비 weight-ball·mat, load none/null, 단계 설명·준비·핵심·주의·불편할 때(손가락·무릎·어깨)·출처 갱신. 손가락 안전 low → none. 횟수·세트·휴식·템포 변경 없음.
- js/ui/library.js 영상 검색어 '토닝볼 데드버그'(Gemini 파일, 사용자 요청 예외). sw ht2-16.
- 확인: validate 통과(day5 시간 경고는 기존), test 40. 390×844 동작 상세 '데드버그 요가볼 · 요가볼(0.5·1kg) · 매트' 표시, 오류 0.
- 남음: 그림이 아직 덤벨 버전 → T22-G Gemini 키프레임 재작업 후 GIF 조립. 사용자 'main 병합 승인' 후 배포.

## 2026-12-13 — 이어하기 후 걸린 시간 이어서 세기 (사용자 요청 "고쳐줘", Claude)
- 원인: 걸린 시간은 app.js 메모리 값이라 새로고침·앱 재실행 뒤 0부터 셈. 운동 화면에서 새로고침하면 시간 표시가 아예 멈춰 있었음(앱 시작 때 세션만 되살리고 시계는 안 켬).
- 수정: session.js에 읽기 전용 startedAt 추가(사용자 요청 예외), app.js syncElapsedFromSession()으로 시작 시각부터 다시 계산 + 앱 시작 때 되살린 세션도 일시정지 상태 맞추고 시계 켬. 일시정지했던 시간은 새로고침 뒤엔 포함됨(기록 시간과 같은 기준). sw ht2-15.
- 확인: 4초 운동 후 운동 화면 새로고침 → 00:06, 홈에서 이어하기 → 00:10, 일시정지 중 멈춤. validate 통과, test 40, 1·7일 끝까지 오류 0, B4·B6 유지, 저장·인바디·내보내기 정상.

## 2026-12-13 — 홈트-15~18 Gemini 화면 v3 통합 (홈트-19 Claude)
- 납품 4개 ZIP(홈트-15 홈은 07:41 마지막 판)을 각자 맡은 파일만 바뀐 것 확인 후 반영: home.js/css, run.js/css, done.js/css, history·library·goals·insights.js + history·progress.css. index.html·app.js·core 변경 없음. confirm/alert 없음, 토큰 밖 색 없음, innerHTML에 템플릿 값 없음.
- 통합 중 고침(Claude 파일): 동작 상세 '내 목표'가 운동 화면 세트 카드 규칙(rep-card-*·rep-round-btn)을 빌려 쓰는데 v3 run.css에서 사라져 버튼이 깨짐 → style.css 끝에 .lib-target 안에서만 쓰는 규칙 추가. sw ht2-14.
- 확인: validate 통과, test 40. Playwright 1~7일 390 + 1·3·7일 320·360·430 끝까지 오류 0·가로 넘침 0. 운동·휴식·시간형 화면은 320×700에서도 세로 스크롤 없음. 기록 있는 홈: 다음 차례(하체 A)·주간 줄(월1·수2·토1, 이번 주 3/7) 맞음. B3 data-day·B4 배너·B6 '재개' 유지. 완료 저장 → 기록 1건(세트·메모·통증) 후 홈 '하체 A 시작'. 인바디 시트 입력 6칸, 기록 내보내기 파일 받기 정상.
- 알려진 기존 문제(v3 전부터): 이어하기 후 걸린 시간 표시가 0부터 다시 셈. 시트가 열린 채 주소가 바뀌면 시트가 남음.
- 남음: PR → 사용자 'main 병합 승인' → 배포·실제 주소 확인.

## 2026-12-13 — 홈트-13 화면별 파일 나누기·v3 토큰 (Claude) + 홈트-14 core 통합 (ChatGPT 납품)
- 홈트-13: js/ui/views.js(1,928줄)를 home·run·done·history·calendar.js와 공통 날짜 함수 common.js로 옮김(views.js는 다시 내보내기만, app.js 수정 없음). css/style.css는 공통만 남기고 css/screens/home·run·done·history·progress.css로 옮김(원래 순서 유지, index.html 링크 5줄). sw ht2-13(캐시 목록에 새 파일 11개).
- 확인(나누기): 나누기 전 커밋을 다른 포트로 띄워 22개 화면 상태(홈·펼침·운동 6단계·메뉴·완료·7일차 시간형·취소 시트·기록·달력·동작 목록·상세 3탭·벽 스쿼트·목표)의 모든 요소 계산된 스타일을 비교 → 390×844·320×700 모두 차이 0. 줄 단위로도 빠진 CSS 0.
- v3 토큰: --n-timer min(128px,30vw)('10:00'이 320폭에서도 안 넘치게, 390폭 117px), --n-reps 88px, --n-weight 40px, --r-card 20px, --line-card, --touch-thumb 64px, --gif-max-h 34vh, --thumb-zone 40vh. DESIGN.md 맨 앞에 v3 절.
- 홈트-14(GPT, 홈트-14_GPT_coreAPI.zip): session.js restInfo·nextPreview·steps()·current().restInfo/nextPreview, stats.js doneSummary·sameWeightSeries·weekStrip, index.js 내보내기, test.mjs. 저장 형식 변경 없음, 홈트-12 줄 유지. ARCHITECTURE 5.9절에 계약 추가안 반영.
- 확인(통합): validate 통과, test FINAL PASS GROUPS 40, Playwright 1~7일 390·3일 320 끝까지 오류 0, B1·B3·B4·B6 재확인 통과. 실제 데이터로 1일차 46단계 → 전환 switch 19·round 13·block 13, 덤벨 '한 손', 요가볼 '무게'(무게 값 없음 → 화면에서 숫자·라벨 함께 숨김), weekStrip 월~일 7칸.
- 남음: Gemini 홈트-15~18(시작 가능), 홈트-19 통합.

## 2026-12-13 — 홈트-12 UI v3 앞 오류 6건 수정 (사용자 요청 예외, Claude)
- 사용자: "ChatGPT가 발견한 오류 우선 검증 및 수정". T21 검수 문서 B1~B6을 코드로 재현해 확인 후 수정. 다른 담당 파일(views.js·session.js·style.css·app.js)을 고쳤으므로 사용자 요청 예외로 기록.
- B1 다음 차례: records[0](가장 옛 기록) 대신 endedAt이 가장 늦은 기록 기준(views.js pickNextRoutine).
- B2 기록 날짜: UTC 날짜 대신 끝난 시각의 한국 날짜, 기록 목록 최신 순(views.js 기록·달력).
- B3 완료 화면 제목·색: session에 routineId getter 추가(session.js) → 완료 화면이 그날 이름·색으로 나옴.
- B4 좌우 바꾸기 배너: CSS .visible → .show(app.js가 붙이는 이름과 맞춤, style.css).
- B5 무게 버튼: 끝에서 순환하지 않고 멈춤, 끝에서 버튼 비활성(views.js).
- B6 이어하기 일시정지: session.isPaused() 추가, 이어하기 때 화면 상태를 세션에 맞춤(session.js·app.js).
- 확인: validate 통과, test 33, Playwright 1~7일 390×844·1·7일 320×700 끝까지 오류 0·넘침 0. B1 다음 차례 '유산소와 코어'(1·2일 기록 후), B2 06:00 KST 운동 날짜 정상·최신 순, B3 1·3·7일 제목·data-day 일치, B4 7일차 좌우 바뀔 때 배너 표시 후 2.5초 뒤 사라짐, B5 7→10→10kg·+ 비활성, B6 휴식 중 일시정지→새로고침→이어하기 후 메뉴 '재개'.
- 남음: 홈트-13(토큰·파일 분리), 홈트-14(GPT core) 시작 가능.

## 2026-12-13 — sw.js 새 버전 설치 때 HTTP 캐시 건너뛰기 (ht2-12)
- 사용자: v2.11.1 배포 후 "안보이는데". 원인: 설치 때 c.add()가 브라우저 HTTP 캐시(GitHub Pages max-age 10분)를 거쳐, 10분 안에 연속 배포하면 옛 views.js가 새 캐시(ht2-11)에 저장됨.
- 수정: 설치 저장과 앱 파일 첫 저장을 cache:'reload'로 받음. VERSION ht2-12.
- 확인: validate 통과, Playwright(localhost)로 서비스워커 설치·새로고침 후 빈 기록 화면 그래프 표시·오류 0. HTTP 캐시 재현은 못 함(로컬 서버는 캐시 헤더 없음).

## 2026-12-13 — v2.11.1 기록이 없을 때도 사용 근육 그래프 표시
- 사용자 화면(기록 0개)에서 그래프가 안 보여 혼동 → 빈 기록 화면에도 그래프 틀(모두 0세트)을 보여 줌. sw ht2-11.
- 확인: validate 통과, Playwright 390 빈 기록 화면 그래프 표시·오류 0.

## 2026-12-13 — v2.11 사용 근육 그래프 · 동작 상세 기록/통계 탭 (사용자 요청, Claude)
- 사용자: 다른 운동 기록 앱 화면 3장을 보내며 "이 사진들을 참고해서 앱을 업데이트" → 이어서 "마지막 사진은 제외"(주간 부위별 비교 막대는 넣지 않음).
- 기록 화면 위: '사용 근육' 6각 그래프(등·어깨·팔·가슴·하체·코어, 7일·30일·90일·전체). 세트 수 기준, 주 근육 1·보조 근육 0.5.
- 동작 상세: GIF 아래 '설명 · 나의 기록 · 통계' 탭. 설명 탭 맨 위에 항목 바로가기(준비·동작 순서·핵심·주의사항·불편할 때·영상). 나의 기록 = 날짜별 세트, 통계 = 한 날·총 세트·최고 무게/횟수/시간·총 들어 올린 무게, 날짜별 최고값 선 그래프(최근 12일).
- 새 파일 js/ui/insights.js, stats.js에 BODY_PARTS·muscleUsage·exerciseHistory·exerciseStats(사용자 요청 예외). sw ht2-10(insights.js 캐시 추가).
- 확인: validate 통과, test 33, Playwright 390·320 기록·동작 탭 넘침 0·오류 0, 1일차 흐름 정상.

## 2026-12-13 — 홈트-3i 그림 반영 (ex_55~58)
- Gemini 납품 12장(05:41, ex_58은 05:48 판) 검수 통과 → 1024로 줄여 assets/frames, GIF 4종, 미디어 캐시 gifs-8. ex_58 start는 근육 색 없이 그려져 내려가며 색이 생김(허용).
- 확인: validate 통과, test 33, Playwright 2·4일차 끝까지 오류 0·그림 404 없음.

## 2026-12-13 — 인바디 기록에 선택 칸 2개 (사용자 선택 '두 칸 더 넣기')
- 목표 페이지 인바디 기록에 복부지방률(0.5~1.5)·내장지방레벨(1~30 정수) 선택 칸. 비워도 저장. 두 기록 모두 값이 있으면 변화 분석에 복부지방률(표준 0.90 미만)·내장지방 변화 안내.
- storage.js 검사(선택 값 허용), program.js analyzeChange, goals.js 화면. 사용자 요청 예외.
- 확인: validate 통과, test 33, Playwright 390·320 저장·분석·목록 표시 정상, 오류 0.

## 2026-12-13 — 사이드 레터럴 레이즈 루틴에서 빼기 (사용자 요청)
- 사용자: "사레레는 부상위험이 있으니까 빼줘" → 4일차 ex_08+ex_05 슈퍼세트를 ex_05 리버스 플라이 4세트(12~15회)로. ex_08은 동작 탭에만 남김, 검사기 EXCLUDED_FROM_ROUTINES에 추가(루틴에 넣으면 오류).
- 목표 페이지 어깨 목표: 아놀드 프레스 7kg×12회, 단계 적용 대상은 아놀드 프레스·리버스 플라이·푸시업. '+2회' 기준을 루틴 상한 중 큰 값으로(리버스 플라이 15→17) 고침.
- 확인: validate 통과, test 33, Playwright 4일차 끝까지 정상, 목표 화면 390·320 정상.

## 2026-12-13 — v2.10 목표 페이지 (Claude, 브랜치 feat/pushup-wallsquat)
- 사용자: "2주에 한번 인바디 수치를 넣으면 복근이 보일 정도고 어깨가 넓어지려면 주기별로 운동량이나 중량 증가 방법도 별도 페이지로 만들어줘."
- 하단 메뉴에 '목표'(#/goals) 추가. js/ui/goals.js(화면), js/core/program.js(계산: 체지방률 12% 목표까지 뺄 지방, 2주 변화 분석, 12주 6단계 계획). 인바디 기록은 localStorage ht2.body(이 기기만, 백업 내보내기·가져오기에 포함). 시작일 settings.programStart, 단계 목표 적용은 settings.programApplied로 한 번만(어깨 3종·푸시업 내 목표 +2회, 2·5단계).
- index.html 메뉴 한 줄, app.js 경로, storage.js, style.css 추가는 사용자 요청 예외. sw ht2-9(새 파일 2개 캐시 목록 추가).
- 확인: validate 통과, test 33, Playwright 390·320 목표 화면 넘침 0·오류 0(그림 404만), 기록 저장·분석·시작·적용·재적용 막힘 확인, 1일차 흐름 정상.

## 2026-12-13 — v2.9 바닥 푸시업·벽 스쿼트 3종 고르기 (Claude, 브랜치 feat/pushup-wallsquat)
- 사용자: "푸쉬업 다 가능해" → ex_55_floor_push_up(발끝 지지 허용, toeLoad true는 이 종목만 예외), 4·6일차 인클라인 푸시업 자리를 바닥 푸시업으로 교체. ex_10은 '아플 때 바꾸기' 대체 종목으로 남김.
- 사용자: "벽스쿼트는 3개 중 내가 선택할 수 있게", "하는 날은 하체하는 날" → ex_56 얕게 버티기(30초×3, 기본), ex_57 얕게 앉았다 일어나기(10~12회×3), ex_58 90° 버티기(30초×3). 2·5일차 SNPE 블록 앞에 '벽 스쿼트' 블록. 동작 상세의 '루틴에서 할 종류'에서 고르면 ht2.settings.choices에 저장, flattenRoutine 5번째 인자(choiceOf)로 바꿔 넣음(data.js CHOICE_GROUPS). data.js·session.js·views.js·library.js·style.css는 사용자 요청 예외로 Claude가 수정.
- 검사기: TOE_ALLOWED, 루틴에 없어도 되는 종목(OPTIONAL_IN_ROUTINES: ex_10·57·58), 58종. test.mjs 58종·ex_55 toeLoad. sw ht2-8.
- 확인: validate 통과(5일차 약 67분 참고 알림), test 33, Playwright 2·4·5·6일차 끝까지 오류 0(새 그림 404만), 선택 저장·적용 확인(고른 종목의 기본 횟수·시간 사용). 남음: 그림 Gemini 홈트-3i(T20-G8).

## 2026-12-13 — 그림 검수: ex_50 구르기 새 판·니업 ex_52~54 (Claude)
- 각 파일의 마지막 판 사용(사용자 규칙). ex_50 05:18 판(벨트, 앉아 균형→뒤로 구르기→발끝 머리 뒤) 통과. ex_52 05:18 판, ex_53 start 05:04·active/peak 05:10, ex_54 05:04 판 통과. ex_52 peak는 손뼉이 허벅지 뒤에 가려 잘 안 보임(사소).
- GIF: ex_50 템포 0.5/1.5/0.5/1.5, 니업 0.5/0.5/0.3/0.7. 미디어 캐시 gifs-7. 54종 모두 GIF 있음.
- 확인: validate 통과, test 33, Playwright 3일차·7일차 390×844 끝까지 오류 0.

## 2026-12-13 — 니업 4종 이름을 영상 자막대로 (사용자 요청)
- ex_51 스탠딩 바이시클 크런치(짧은 이름 '바이시클 크런치'), ex_52 니업 언더클랩, ex_53 '만세 니업' → '니업 만세 동작'(짧은 이름 '니업 만세'), ex_54 오버헤드 니업. 영상 검색어도 맞춤. validate 통과, test 33.

## 2026-12-13 — ex_50 구르기 그림 교체 (사용자 지시)
- 사용자: "마지막 판으로 해야돼 / 손이 스트랩에 걸린게 잘못된거" → Gemini 04:35 판(허벅지·발목 SNPE 벨트, 손은 정강이에 얹음)으로 교체. 04:22 스트랩 판 폐기.
- ex_50 장비 yoga-strap → snpe-belt, 준비·자세 문구·alt 수정. 미디어 캐시 gifs-6.
- 확인: validate 통과, test.mjs FINAL PASS GROUPS 33. 남음: 니업 ex_52~54 그림.
- 이어서 사용자 영상(인스타 SNPE 구르기) 제공 → 카드 선택 '영상 그대로': ex_50 이름 'SNPE 구르기', 팔로 정강이 감싸 무릎 가슴까지, 발끝 머리 뒤 바닥까지, 돌아와 앉아 균형. 무릎·범위 제약은 이 동작만 사용자 선택 예외. 그림은 Gemini 홈트-3h(티켓 T20-G7) 대기, 그동안 04:35 판 GIF 유지.

## 2026-12-13 — v2.8 내 목표 횟수·세트 표시 정리·영상 검색어 (Claude, 브랜치 feat/remove-ex49-add-roll)

- 사용자 요청: "모든 운동의 횟수는 내가 따로 변경", "세트 표시가 지저분, 제미나이·canva 중 잘할 애한테 디자인", "인클라인 푸시업에 벤치 필요 없음", "스탠딩 체스트 스퀴즈 프레스는 없는 운동 같고 유튜브 영상도 다름". **사용자 요청 예외**로 Gemini 소유 UI·ChatGPT 소유 core 파일을 Claude가 고침.
- 디자인: Canva(Claude가 직접 다룰 수 있어 사용자 전달 불필요)로 시안 DAHdk_TjPeU → 세트 진행 줄(가로 칸 + 'n / N 세트') 하나, 횟수 카드(− 큰 숫자 +, 아래 '목표 …회 · 좌우 각각') 하나로 정리. 큰 숫자·원판 바·스테퍼가 숫자를 두 번 보이던 것 없앰. 덤벨 날은 카드 안에 '무게 − 7kg +' 작은 줄. 시간형은 타이머 가운데 + 목표 문구.
- 내 목표: 동작 상세에 '내 목표' 카드(−/+ 저장, '기본값으로'). 저장 위치 ht2.settings.targets[exerciseId] = {reps} 또는 {durationSec}(기록과 따로라 기록 초기화에도 남음). core: storage.getTarget/saveTarget, data.flattenRoutine 4번째 인자 targetOf, session.startSession·홈 미리보기에 연결. 진행 중인 운동에는 다음 운동부터 적용.
- ex_10 도구 'incline-bench' 삭제(맨몸). ex_03 이름 '원판 스벤드 프레스'(Svend press)로. 참고 영상 검색어를 library.js VIDEO_QUERIES(23종, 널리 쓰는 이름)로.
- ex_03을 사용자 요청으로 '요가볼 스벤드 프레스'로(원판 → 요가볼 0.5·1kg, 손바닥으로 누름, finger none, load none). 장비 값 weight-ball 추가(스키마·검사기·data.js·library 라벨). 그림은 Gemini 티켓 T20-G5(보드 홈트-3f) 대기 — 그전까지는 옛 원판 그림이 보임.
- 사용자 평소 맨몸운동(영상): 제자리 니업 4종 각 50회 → ex_51 스탠딩 바이시클 크런치, ex_52 니업 언더클랩, ex_53 만세 니업, ex_54 오버헤드 니업(54종). 사용자: '어깨가 호전돼 통증 없이 가능' → 53·54는 손이 머리 위(shoulder caution + 아프면 어깨 높이까지·언더클랩으로). 3일차에 '니업' 슈퍼세트 1바퀴(각 50회, 사이 15초), 대신 실내자전거는 그대로 22분(사용자 요청 "시간에 너무 제한을 두지마" → 검사기·test.mjs의 55~65분·30~40분 범위를 오류에서 참고 알림으로, 20분 미만만 오류). 3일차 약 68분. 그림 Gemini T20-G6(홈트-3g).
- 그림 검수(2026-12-13 13:5x): ex_03 요가볼 3장 통과(손바닥 펴서 끼움, 볼 가슴 높이). ex_50은 Gemini가 4벌 올림 → 04:22 판 채택(스트랩이 허벅지 뒤→팔뚝, 손 펴짐, 머리 들림, 날개뼈 아래까지). 마지막 04:35 판은 손으로 정강이를 쥐고 스트랩 없음이라 반려. ex_51 3장 통과(active·peak는 나중 판). ex_52~54는 아직 없음. GIF 캐시 gifs-5.
- 확인: validate 통과, test 33 PASS, Day1·7(390), Day3·4(320) #/done 오류 0(ex_50 그림 404만), 목표 15→17 저장 후 홈 미리보기·운동 화면 '목표 17회' 확인.

## 2026-12-13 — v2.7 벽 자세 빼기·SNPE 구르기 변형 추가 (Claude, 브랜치 feat/remove-ex49-add-roll)

- 사용자 요청: "이 운동(ex_49 SNPE 골반 벨트 벽 바른 자세)은 루틴에서 빼 주고, SNPE 구르기를 어떤 루틴에 넣을지 추천", "구르기 횟수는 웹 검색 참고". **사용자 요청 예외**로 GPT 소유 data/*.json, js/core/data.js(ID 한 단어), test.mjs(종목 수 49→50)를 Claude가 고침.
- ex_49: 상체 날(1·4·6) '자세' 슈퍼세트에서 ex_47(엎드려 다리 들기 10~12회)로 바꿈. 종목 데이터와 그림은 남겨 '동작' 탭에서는 보임. 검사기에 '루틴 제외 종목' 목록(EXCLUDED_FROM_ROUTINES) 추가.
- ex_50_snpe_spine_rock(새, 50종): 원래 SNPE 구르기(무릎 끌어안고 쥐기, 다리 머리 위로)를 몸 제약에 맞게 바꿈 → 스트랩을 허벅지 뒤에 걸어 팔뚝에 감기, 무릎 90° 안팎, 날개뼈 아래까지만 작게 구르기. 7일차 본1 ex_47 뒤, 10회 2세트(체험기 '처음에 제자리구르기 10회'를 참고, 2주 뒤 15회까지). 7일차 33.9분→36분.
- 그림: Gemini 티켓 T20-G4(보드 홈트-3e) 대기. 그림이 없으면 앱은 그림 자리만 비고 흐름은 정상(로컬 Day7 끝까지 확인, 404 2건뿐).
- 확인: validate 통과, test.mjs FINAL PASS GROUPS 33, Playwright Day1·4·6(390), Day4(320), Day7(390) #/done까지 pageerror 0. sw.js VERSION ht2-6.

## 2026-12-13 — v2.6 동작 사전·참고 영상 (Claude, 브랜치 feat/exercise-library)

- 사용자 요청: "각 동작을 운동시작을 안해도 볼 수 있게, 자세별로 참고할 수 있는 영상도". 사용자 선택: 'Claude가 바로 만들기'(AI팀 분담 대신) → Gemini 소유 UI 파일을 Claude가 고친 **사용자 요청 예외**.
- 추가: 하단 탭 '동작'(#/exercises, 49종을 준비·근력·유산소·마무리로 묶음, 이름·도구 검색), 상세(#/exercise?id=: GIF, 목표, 근육, 도구, 준비, 동작 순서, 핵심, 하지 말 것, 불편할 때, 참고 영상). 새 파일 js/ui/library.js. 홈 루틴 미리보기의 운동 이름을 누르면 상세로, 운동 중 '자세 보기' 안에 참고 영상 링크.
- 참고 영상은 특정 영상이 아니라 유튜브 검색 결과(`{이름} 운동 방법`)를 새 창으로 연다: 영상 삭제로 링크가 깨지지 않고, 몸 제약에 맞는 영상을 Claude가 확인할 수 없어서. 화면에 '내 몸에 맞지 않는 부분은 앱 안내를 따르세요' 안내. 나중에 특정 영상을 넣으려면 media.videoQuery(검색어) 또는 직접 URL 필드를 데이터에 추가(스키마 변경 필요).
- 고친 파일: index.html(탭 1줄), js/app.js(경로 2개·import), js/ui/views.js(미리보기 링크·영상 링크), css/style.css(lib-* 추가, 토큰만 사용), sw.js(library.js 캐시, VERSION ht2-5). CSP 변경 없음(외부 링크는 새 창 이동이라 CSP 대상 아님).
- 확인: 390×844·320×700에서 목록 49개, 검색(SNPE 4, 블럭 3), 상세 GIF 표시, 뒤로가기, 홈 미리보기→상세, 운동 중 영상 링크, pageerror 0, 가로 넘침 0.

## 2026-12-13 — 배포 후 사용자 피드백: ex_40·ex_43 그림 (Claude, 브랜치 fix/ex40-ex43)

- 사용자: "두개는 이미지랑 연결동작이 이상한거 같아". 원인: ex_43은 start(다리 위)·peak(다리 옆) 2장 크로스페이드라 다리가 겹쳐 사라짐, ex_40은 옆모습이라 블럭이 무릎 위에 얹힌 듯 보이고 움직임 없음.
- 조치: Gemini 재작업 티켓 T20-G3(ex_43 active 추가, ex_40 3/4 시점으로 새로). 사용자 요청 예외로 data/exercises.json ex_43 문구 수정(시작 자세 '다리를 천장 쪽으로 든다' 명시). validate 통과, test 33 PASS.
- T20-G3 검수: ex_40 통과(3/4 시점, 블럭이 무릎 사이에 보임, 근육 강조가 옆구리→복근→복근+둔근으로 바뀌어 움직임 표시). ex_43 active는 카메라가 위에서 본 시점으로 달라 반려 → ex_43은 45초 유지 스트레칭이라 peak(다리 옆으로 벌린 자세) 한 장짜리 정지 GIF로 바꿈(겹침 없음).
- 배포 준비: sw.js VERSION ht2-4, GIF 캐시 gifs-4.

## 2026-12-13 — v2.5 소도구·SNPE 10종 (Claude, 브랜치 feat/props-snpe, 푸시함·PR 전)

- 사용자 요청: 요가 블럭 240g·420g, 요가 스트랩, 스트레칭 밴드, SNPE 벨트 운동을 루틴에 추가. 선택: '매일 짧게 + 7일차 확대'.
- 적용: 규격 v2.5·v2.5.1(ARCHITECTURE 7장, 실제 상품 반영), 검사 규칙 12, 스키마·test.mjs 49종(d2b9c60) → GPT T20-C 데이터·루틴(c49753b) → GPT T20-C1 문구 보정(e209460) → Gemini 그림 1차 중 통과 5종 GIF(4b2f83d).
- 확인(실제 결과): validate.mjs 통과, test.mjs FINAL PASS GROUPS 33, 기존 39종 변화 없음, 예상 시간 Day1~6 61.6~64.3분·Day7 33.9분. GIF 5종 접촉 시트로 확인.
- 통합 예외: Gemini 그림이 2048px로 와서 assets/frames/ex_4*/ 를 1024px로 줄여 저장(내용 변경 없음, 저장소 용량 때문).
- 2차 그림(T20-G1) 통합: ex_42·47·48 통과, ex_40·ex_49는 움직임이 거의 없는 임시 GIF로 넣음(자세는 맞음). 이제 10종 모두 GIF 있음.
- T20-G2 통합(2026-12-13): ex_49 start 통과(머리 앞으로, 차이 2.2%). ex_40은 3번째에도 골반 각도 변화가 거의 없음(차이 1.3%, 시작 장면 엉덩이 근육 강조만 다름) → 몸 제약은 지켜서 조건부 통과로 넣음. 동작 설명은 문구(phaseCues)가 맡음.
- 화면 확인(2026-12-13, Playwright): 1~7일 전체 흐름(390×844 전부, 320×700 3·7일) #/done 도착, pageerror 0, 실패 요청 0, 가로 넘침 0, 새 종목 10종 GIF 표시. PR #2.
- 사용자 'main 병합 승인'(2026-12-13): sw.js VERSION ht2-2 → ht2-3, GIF 캐시 gifs-2 → gifs-3(새 GIF 10종이 옛 캐시에 막히지 않게). main 병합·배포.

## 2026-12-12 — main 병합·운영 배포 (Claude, 사용자 'main 병합 승인')

- 사용자: "이전 버전은 완전히 지우고 main 병합 승인". legacy/ 폴더(v21 앱, 19MB) 삭제. 참조 정리: sw.js(legacy 경로 예외 제거, 옛 legacy 캐시도 정리 대상), README, CLAUDE.md, ARCHITECTURE 폴더 구조. 예전 코드는 git 72679b2에서 찾을 수 있음.
- 예전 앱의 휴대폰 기록(localStorage `ht-plan-v1`)은 지우지 않았다(사용자 데이터, 되돌릴 수 없음). 새 앱은 읽지 않는다.
- 병합 전 검사: validate.mjs 통과, FINAL PASS GROUPS 33, 서비스워커 오프라인 홈 정상, 운동 흐름 오류 0.
- 병합: main 72679b2 → b9cbc8f(fast-forward, 저장소가 얕은 복제라 전체 기록을 받은 뒤 병합). 배포 확인(https://lastsnowfll.github.io/Hometraining_New/): 제목 'HT2 홈트레이닝', robots noindex, 하단 탭 홈·달력·기록, routines.json 7개(day7_stretch 포함), /legacy/ 404.

## 2026-12-12 — 배포 준비 (Claude)

- sw.js VERSION ht2-1 → ht2-2, GIF 캐시 이름 gifs → gifs-2(다시 그린 GIF가 옛 그림으로 남지 않게). 전체 검사: validate.mjs 통과, 스키마 오류 0, test.mjs FINAL PASS GROUPS 33, 서비스워커 등록·오프라인 새로고침 홈 정상, 상표명 0.
- main 병합은 사용자 'main 병합 승인' 대기.

## 2026-12-12 — v2.4.2 홈에서 취소 (Claude, 사용자 요청)

- 홈 '진행 중인 운동' 줄에 '취소' 버튼(확인 시트 → 기록 없이 삭제). 줄 제목이 '진행 중인 운동' 대신 루틴 이름으로 나오게 고침(session.routineId가 없을 때 getActive 사용). 확인(390·320, 오류 0).

## 2026-12-12 — v2.4.1 버튼을 화면에 꺼냄 (Claude, 사용자 요청)

- 사용자: 취소·이전 단계·초기화가 안 보임(메뉴 안에 있었음). → 운동·휴식 화면 종목 이름 아래 늘 보이는 줄 '← 이전 단계 · 처음부터 · 운동 취소'(첫 단계에서는 이전 단계 비활성). 기록 화면 위 버튼 '내보내기 · 가져오기 · 초기화'(기록이 없어도 보임, 2단계 확인), 좁은 화면 줄바꿈.
- core session.js `canGoBack`/`goBack`: 방금 세트가 있으면 되돌리고, 건너뛴 단계도 앞 단계 준비로 돌아감.
- 확인(390·320, 오류 0): 건너뛰기 → 이전 단계로 복귀, 세트 완료 → 이전 단계(세트 0), 처음부터 → 첫 동작·세트 0, 운동 취소 → 홈·active 없음.

## 2026-12-12 — v2.4 취소·초기화 직접 구현 (Claude, 사용자 요청)

- 사용자가 "현재 버전에서 추가해 줘"라고 요청해 담당 규칙 예외로 Claude가 직접 수정. **T19-C, T19-G 티켓은 폐기**(보내지 않음). 다음 작업은 이 파일들 위에서 한다.
- core: js/core/session.js(`canUndo`, `undoLastSet`, 상태에 `lastSetStepIndex` — 기록에는 안 들어감), js/core/storage.js(`clearAllRecords` — 기록·진행 중 삭제, 설정 유지).
- 화면: js/ui/components.js(`openConfirmSheet`, 운동 메뉴: 일시정지/방금 세트 되돌리기/이 종목 건너뛰기/저장하고 끝내기/처음부터 다시/운동 취소 — confirm() 제거), js/ui/views.js(휴식·준비 화면 '방금 세트 되돌리기', 기록 화면 맨 아래 '모든 기록 초기화' 2단계 확인), js/app.js(handleUndoSet·handleRestartWorkout·handleCancelWorkout·handleResetAll), css/style.css(2개 규칙).
- 확인(390·320, 오류 0, 브라우저 대화상자 0): 되돌리기 → 같은 세트 준비 + 토스트, 처음부터 다시 → 첫 동작·기록 없음, 운동 취소 → 홈·active/records 없음, 저장하고 끝내기 → 완료 → 저장 → 기록 1, 모든 기록 초기화 → 기록 없음. validate.mjs 통과, FINAL PASS GROUPS 33.

## 2026-12-12 — T18-G 통합 (Claude)

- js/ui/views.js(getSupersetDisplayName). 확인(390·320, 오류 0): '슈퍼세트 · 인클라인 프레스 ↔ 엎드려 로우 · 1/4바퀴', 휴식 다음 '엎드려 로우', Day 3 '서킷 · 행잉 니 레이즈 → 팔로프 프레스 → 슈퍼맨 풀다운 · 1/3바퀴'. T19-G는 이 views.js 위에서 작업해야 함.

## 2026-12-12 — T18-C 통합 (Claude)

- data/exercises.json: 39종 shortName만 추가(다른 값 변화 없음 확인). validate.mjs 경고 0, FINAL PASS GROUPS 33. 화면은 아직 name 6자 자르기 → T18-G 대기.

## 2026-12-12 — v2.4 되돌리기·취소 설계 (Claude)

- 사용자: 잘못 눌렀을 때 취소 방법? 현재는 '운동 종료'가 기록 저장, 세트 되돌리기 없음. → T19-C(`undoLastSet`, `canUndo`), T19-G(휴식 화면 되돌리기, 메뉴 '저장하고 끝내기'/'운동 취소' 시트, 완료 화면 '저장하지 않고 나가기', confirm 사용 금지).

## 2026-12-12 — T17-G 통합 + v2.3 shortName (Claude)

- js/ui/views.js, css/style.css 적용. 확인(390·320, 오류 0): 상체 A '슈퍼세트 · … ↔ … · 1/4바퀴', PlateBar '/ 4 바퀴', 휴식 '짝 운동으로 넘어가요' → '2바퀴째 시작', 새로고침 후 유지, Day 3 '인터벌 · 1/7회', 코어 '서킷 · … · 1/3바퀴'.
- 6자 자르기로 짝 구분이 안 됨 → v2.3 `shortName`(스키마·검사기 경고). T18-C(39종 shortName 값 지정), T18-G(짧은 이름 사용). **T18-C 전까지 검사기 shortName 경고 39건(정상).**

## 2026-12-12 — T17-G 발행 (Claude)

- 사용자: 슈퍼세트 번갈아 진행이 헷갈림 → 설명 후 '슈퍼세트 유지 + 화면 표시' 선택. T17-G(운동 화면 짝·바퀴 줄, PlateBar '바퀴', 휴식 안내, 자세 보기 안내). core 변경 없음.

## 2026-12-12 — T16-G 통합 (Claude)

- js/app.js(시작 가드 시트, try/catch, 토스트, 실제 core만 로드), css/style.css. index.html 변경 없음(CSP·pwa.js 유지 확인).
- 확인(390·320, 오류 0): 상체 A 진행 중 → 하체 A 시작 → 시트 '상체 A · 1세트 완료' / '이어서 하기' → 상체 A 다음 동작으로 복귀 / 같은 루틴 시작 → 바로 이어하기 / '버리고 하체 A 시작' → 하체 A 시작, 버린 운동은 기록에 남지 않음 / 옛 버전 진행 상태 → 홈 정상, 이어하기 배너 없음.
- 작은 점: 이어서 하기 후 상단 경과 시간이 00:00부터 다시 셈(동작 위치·세트는 그대로). 필요하면 다음 UI 티켓에서.
- 미리보기 전용 보정(preview-shim의 옛 진행 상태 정리)은 이제 필요 없지만 해가 없어 둠.

## 2026-12-12 — T16-C 통합 (Claude)

- js/core/storage.js·session.js·index.js(discardActive), test.mjs. validate.mjs 통과, FINAL PASS GROUPS 33.
- 브라우저(저장소 앱, 미리보기 보정 없이): 옛 버전 active(없어진 루틴·빈 steps) → 홈 정상 표시, 오류 0. 정상 active가 있을 때 다른 루틴 시작은 아직 무반응 — T16-G 대기.

## 2026-12-12 — '시작이 안 됨' 원인 (Claude)

- 재현: ① 진행 중 운동이 있으면 startSession throw → 버튼 무반응(오류 처리 없음). ② 옛 버전 active(없어진 루틴·빈 steps)가 남으면 홈 빈 화면(`reading 'durationSec'`). → T16-C(core: 무효 active 정리, discardActive), T16-G(시작 전 확인 시트, try/catch).

## 2026-12-12 — T15-G 통합 (Claude)

- 적용: index.html(하단 탭 홈·달력·기록), js/app.js(#/calendar, #/history?id=), js/ui/views.js(renderCalendarView, 날짜 시트, 기록 자동 펼침), css/style.css, js/core/_mock.js.
- **통합 수정(Claude):** ① index.html에서 빠진 CSP·robots noindex 메타 복구. ② app.js `loadCoreModule`이 실패 시 _mock.js로 바꾸던 부분 제거(가짜 데이터로 저장된 것처럼 보일 위험). Gemini는 다음 납품에서 이 두 가지를 유지해야 함.
- 확인(390·320, 오류 0): 빈 달 문구, 기록 5개 → 요약 '5회 · 근력 2 · 유산소 1 · 회복 1 · 최장 연속 4일', 날짜별 원판 색·같은 날 '2'·이전 루틴 테두리 원, 오늘 밑줄, 오늘 누르면 시트(2개), 항목 → #/history?id=s2 해당 기록 펼침, 다음 달 비활성, 이전 달 이동, 하단 탭 3칸.

## 2026-12-12 — T14-G 통합 (Claude)

- ex_33(인클라인 벤치 가슴 지지, 발바닥 전체), ex_37(골반 단계적 상승, 팔꿈치·발 옆면 지지) 통과 → GIF. **39종 GIF 모두 완료.**
- 배포 전 할 일(Claude): sw.js VERSION을 올리고, 다시 그린 GIF(ex_03, 15, 23, 33, 37)가 옛 GIF 캐시에 남지 않도록 MEDIA 캐시 이름도 바꾼다.

## 2026-12-12 — T15-C 통합 (Claude)

- js/core/stats.js(monthCalendar), js/core/index.js(공개), docs/handoff/T1-C/test.mjs. validate.mjs 통과, FINAL PASS GROUPS 29.
- 직접 확인: 2026-12 → 5주, 첫 칸 11-30, UTC 16:30 기록 → 12-13 칸·isToday, 이전 루틴 → name '이전 루틴'·day null·종류별 미집계, 잘못된 월(13) → 빈 요약. 반환 형식 규격서 v2.2와 일치.
- 달력 화면 연결 검증은 T15-G 대기.

## 2026-12-12 — v2.2 월간 달력 설계 (Claude)

- 사용자 요청: 별도 달력에서 운동 완료 여부 표시. 규격서 v2.2(`#/calendar`, core `monthCalendar(records, routines, year, month, now)`, 한국 시간 기준, 월요일 시작). 티켓 T15-C(core), T15-G(화면·하단 탭 3칸).

## 2026-12-12 — T12-G v1.2 통합 (Claude)

- 화면 코드 통과: css/style.css, js/ui/views.js, js/core/_mock.js. 확인(390×844, 320×700, 오류 0): 홈 7줄·종류 꼬리표·`n / 7`·4/5 토글 없음, Day 3 접힘 '실내자전거 41분', 펼침 '실내자전거 합계 41분'·준비 5분·인터벌 (14분)·22분, 펼치면 하단 버튼이 그 루틴으로 바뀜, Day 7 기록 → 다음 Day 1, Day 3 기록 → 다음 Day 4, 22분 스텝 목표 '22 분'.
- 키프레임 6종 통과 → GIF(ex_32, 34, 35, 36, 38, 39). GIF 총 37종. 반려 2종 → T14-G: ex_33(가슴 지지 안 됨·무릎 깊게 굽힘), ex_37(골반이 안 올라옴).
- 참고: Day 7처럼 같은 시간형 종목이 여러 블록에 나오면 접힘 줄에 합계가 여러 줄(마사지볼 3분, 4자 6분) 나온다 — 티켓 규칙대로라 그대로 둠.

## 2026-12-12 — T13-C 통합 (Claude)

- data/routines.json 적용(Claude 초안 그대로). validate.mjs 통과(58.9/59.0/61.5/59.7/57.3/56.3/31.1분).
- 통합 예외: docs/handoff/T1-C/test.mjs 수정 — 준비운동 검사(첫 2종 ex_25·ex_20, 실내자전거는 cardio만), 소리·자동 완료 테스트 대상 Day 1 → Day 3. FINAL PASS GROUPS 22.

## 2026-12-12 — v2.1 실내자전거 유산소 날만 (Claude)

- 사용자 요청: 실내자전거가 모든 날에 들어가 있음 → Day 3에만. 규격서 v2.1, validate.mjs(cardio 외 ex_16 금지). 초안 docs/handoff/routines_v2.1_draft.json 검사기 통과(58.9/59.0/61.5/59.7/57.3/56.3/31.1분).
- **T13-C 통합 전까지 현재 routines.json은 검사기 오류 6건(정상).**

## 2026-12-12 — T8-G 키프레임 6종 통합 (Claude)

- ex_26~ex_31 18장 통과 → GIF 6종(0.4~0.63MB). GIF 총 31종(ex_01~ex_31 전부), 남은 그림은 ex_32~ex_39(T12-G).
- 참고: ex_31은 손이 슬링 줄을 가볍게 감싸고, ex_26은 손이 어깨 위 밴드를 받치는 모양. 체중·저항은 팔꿈치·어깨에 실리는 구도라 통과(ex_31은 사용자 확인 구도).

## 2026-12-12 — T12-C 통합 (Claude)

- 적용: data/exercises.json(39종), data/routines.json(7개), js/core/data.js·stats.js·storage.js, docs/handoff/T1-C/test.mjs.
- Claude 수정: routine.schema.json exerciseId 목록에 ex_32~ex_39 누락(ChatGPT 보고) → 추가. 스키마 오류 0.
- 검사: validate.mjs 통과(61.1/60.4/61.5/61.6/58.7/58.5/35.1분), 테스트 FINAL PASS GROUPS 22. 새 8종 safety·대체 동작 검토 이상 없음.
- 브라우저(옛 화면 코드 + 새 데이터): 홈 7줄 표시, 페이지 오류 0. Day 3을 빠른 시계로 진행 → 22분 스텝 21:59에서 시작, 끝나면 다음 종목(ex_31)으로 넘어감.
- Gemini T12-G 전까지 남은 화면 문제: 주간 '/4회'·4/5 토글, 다음 차례가 Day 1~4만 돎, 목표 표시 '1320 초'(→ '22분'), 새 종목 GIF 14종(ex_26~ex_39) 없음(404, 썸네일 글자 대체).

## 2026-12-12 — v2.0 주 7일 순환 설계 (Claude)

- 사용자 결정(질문 11개): 근력 5일(상체 3·하체 2 번갈아), 유산소 1일(인터벌 + 가볍게 + 코어 10분), 스트레칭 1일(30~40분), 순서대로 순환, 근력·유산소 55~65분, 근력 날 바이크 피니셔 없음, 우선 부위 가슴·어깨·등·팔·둔근·복근, 덤벨 무게 충분, 몸 상태 "조금 나아짐"(부위 미지정 → 제약 유지).
- 규격서 v2.0, 스키마(루틴 7개·kind 필수·day 1~7, 종목 39), validate.mjs(39종, 7루틴, kind별 시간, 근력 날 피니셔 금지, ex_31 주 3회까지, 상체 준비 Day 1·4·6), tokens.css(data-day 1~7: 상체 빨강·하체 파랑·유산소 노랑·스트레칭 초록), DESIGN.md.
- 초안 `docs/handoff/routines_v2_draft.json`: 새 8종을 임시 값으로 채워 검사기 통과(61.1/60.1/61.5/61.6/58.3/58.5/35.1분).
- **현재 저장소 데이터는 v1.x라 검사기가 실패한다(정상). T12-C 통합 후 통과해야 함.**
- 티켓: T12-C(새 종목 8, 루틴 7, weeklyProgress target 7, settings weeklyTarget 제거), T12-G(T11 포함 화면, 7일 순환, 4/5 토글 제거, 새 종목 키프레임 22장). v1.5 '가벼운 유산소'와 그 티켓은 폐기.

## 2026-12-12 — v1.5 추가 루틴 '가벼운 유산소' (Claude, 폐기됨)

- 사용자 결정: 실내자전거를 따로 20~30분(대화 가능한 강도), 쉬는 날·근력 뒤. 주 4~5회 목표·Day 순서 밖.
- 규격서 v1.5(4-2 추가 루틴, weeklyProgress.extraDays), routine.schema.json(id extra_easy_ride, day 0~5, targetMinutes 40|30, kind main|extra), validate.mjs(extra는 day 0, 25~35분; 준비·마무리 규칙은 동일).
- 초안 루틴(준비 3분 + 본 22분 자전거, 약 31.4분)으로 검사기 통과, 현재 core가 읽고 펼치는 것 확인. 현재 weeklyProgress는 extra도 세므로 T12-C에서 수정.
- 티켓: T12-C(routines.json, stats.js, 테스트), T12-G(홈 '추가 운동' 줄, pickNextRoutine extra 무시, 주간 달력 점, data-day 0).

## 2026-12-12 — T11-G 발행 (Claude)

- 사용자 제보: 홈 펼침 목록에서 Day 3 실내자전거가 180초 한 줄만 보임. 원인 views.js `seen` Set이 exerciseId당 한 줄만 그려 인터벌·마무리 인터벌이 숨음. 하단 고정 버튼이 펼친 루틴과 다름. → T11-G.

## 2026-12-12 — T10-G 재작업 3종 + T8-G UI 통합 (Claude)

- 키프레임 8장 통과: ex_23(손끝 어깨 아래), ex_03(손바닥 평면 압박), ex_15(지지발 발바닥 전체, 무릎 바닥 안 닿음). GIF 3종 조립(0.4~0.5MB), ex_23 이전 GIF 교체. GIF 총 25종.
- T8_Gemini_UI_Progression: css/style.css(끝에 .progression-* 추가), js/ui/views.js(자세 보기 패널 안 '다음 단계', textContent 사용), js/core/_mock.js. 사용하는 토큰 모두 tokens.css에 있음.
- 브라우저 확인(390×844): Day 1 플로어 프레스 '자세 보기' → 다음 단계 문구 표시, 페이지 오류 0. validate.mjs 통과.
- 남은 GIF: ex_26~ex_31 6종(T8-G 키프레임 대기).

## 2026-12-12 — T7-G 키프레임 검수·GIF 조립 (Claude)

- 41장 중 11종 33장 통과 → assets/frames/ 반영, GIF·첫 장면 JPG 11쌍 조립(0.36~0.8MB): ex_02, 04, 05, 06, 07, 08, 09, 10, 12, 13, 14. GIF 총 23종.
- 반려 3종 → T10-G: ex_23(손이 또 머리 위, 두 번째), ex_03(손가락으로 원판 감아 쥠), ex_15(두 다리가 공중에 뜸). ex_23은 이전 GIF가 그대로 남아 있음(재작업 오면 교체).
- T8_Gemini_UI_Progression.zip은 미도착. T10-G에서 함께 요청.
- make_gif.py의 --out은 폴더를 받는다(파일명 아님).

## 2026-12-12 — T9-C v1.1 통합 (Claude)

- data/routines.json 교체: Day 1 SS3에 ex_29 밴드 컬, Day 5 서킷 B ex_30 → ex_27. 피니셔 유지.
- 검사: validate.mjs 통과(43.9/40.6/39.2/41.6/42.6분), ChatGPT 테스트 FINAL PASS GROUPS 20, 홈 화면 오류 0.
- 통합 예외 1줄: docs/handoff/T1-C/test.mjs 5행 시간 상한 42 → 45.
- 주간 주동근 세트(바이크 제외): 가슴 20, 둔근 19, 등 13, 어깨 10, 코어 9, 햄스트링 9, 후면 어깨 6, 이두 6, 대퇴사두 6, 삼두 4.
- 미리보기 artifact에 반영.

## 2026-12-12 — 루틴 시간 상한 45분으로 (사용자 허용)

- 규격서 v1.4.1·검사기: 38~42분 → 38~45분. T9-C v1.1: Day 1 피니셔를 줄이지 않음.

## 2026-12-12 — T8-C v1.1 통합 (Claude)

- ChatGPT T8-C 4개 파일 반영: `data/exercises.json`(31종), `data/routines.json`, `js/core/data.js`(ID·허용값만 변경), `docs/handoff/T1-C/test.mjs`.
- 검사기 v1.4 통과(오류 0): 40.8 / 40.6 / 39.2 / 41.6 / 41.9분. 스키마 오류 0. 테스트 20개 그룹 통과.
- ex_31: 장비 pullup-bar·ab-straps, finger none·shoulder caution, 어깨 통증 시 ex_09 대체. 브라우저에서 자세 보기에 받침대 안내 표시, 통증 시트 → 데드버그 교체 확인. progression 21종(ex_11 EZ바 단계 포함). progression 화면 표시는 Gemini T8-G 대기.
- 주 5회 주동근 세트: 가슴 20, 둔근 19, 등 13, 코어 12, 어깨 10, 햄스트링 9, 후면 삼각 6, 삼두 4, 대퇴사두 3, 이두 3. 대퇴사두·이두·삼두 여전히 낮음 → 사용자 승인으로 T9-C 발행(Day 5 팔로프 → TKE, Day 1 데드버그 → 밴드 컬).

## 2026-12-12 — 운동 구성 보강 결정, 규격서 v1.4 (Claude)

- PM 검토: 주 5회 기준 주간 세트 허벅지 앞 0, 햄스트링 6, 이두 0, 위에서 당기기 없음, 코어 데드버그 반복.
- 사용자 결정: 보강안 전부 + 행잉 레그레이즈. 사용자가 암 슬링(복근 스트랩) 보유 사진 제공 → ex_31을 암 슬링 행잉 니 레이즈로 확정(손 대신 팔꿈치 걸기, 받침대로 오르내리기·뛰기 금지, 어깨 주의, 대체 ex_09). 장비 값 `ab-straps` 추가, 금지어 '행잉' 해제, 검사기에 ex_31 전용 안전 규칙 5개.
- 규격서 v1.4: ex_26 밴드 굿모닝, ex_27 밴드 무릎 끝 펴기(TKE), ex_28 앉아서 밴드 랫 풀다운, ex_29 밴드 컬, ex_30 밴드 팔로프 프레스, ex_31 벤치 레그 레이즈. Day 2·3·4·5 블록 교체. 선택 필드 `progression`(ex_11은 EZ바 단계 필수).
- 검사기 v1.4: 31종, 새 pattern 값, 금지어(행잉·스퀀즈 추가), progression 검사, 모든 종목이 한 루틴 이상에서 쓰였는지 검사. 현재 데이터 14건 걸림(정상).
- 발행: `docs/tickets/T8_ChatGPT_Strength_Additions.md`, `docs/tickets/T8_Gemini_Strength_Frames.md`(T7-G 다음).

## 2026-12-12 — 키프레임 12종 + T6-G 통합, GIF 12개 조립 (Claude)

- Gemini 그림: ex_01·ex_11·ex_16(10장), 준비·마무리 ex_17~ex_25(24장) → `assets/frames/`. `js/core/_mock.js` 상표 이름 제거본 반영.
- `tools/make_gif.py`: 오른쪽 아래 워터마크(✦) 자리를 배경색으로 덮도록 수정. GIF 12개 조립(0.3~0.9MB, 총 6.6MB), 첫 장면 JPG 12개.
- 검수: 장면 고정 양호(파일럿의 튐 해소), 전환 구간은 겹침 효과로 약간 잔상. **ex_23 손이 머리 위(어깨 조건 위반) → 다시 그리기.**
- T6-G 반영(`css/style.css`, `js/ui/views.js`): 320×700·360×780·390×844에서 카운트다운과 하단 버튼 겹침 없음, 가로 스크롤 없음.
- 발행: `docs/tickets/T7_Gemini_Remaining_Frames.md`(ex_23 재작업 + 근력 13종).

## 2026-12-12 — T5-G + T2-G 작은 수정 통합 (Claude)

- Gemini 코드 4개 반영: `css/style.css`, `js/app.js`, `js/ui/components.js`, `js/ui/views.js`. `index.html`은 변경 없음(pwa.js 줄 유지).
- 확인(브라우저 시계 빨리감기): 좌우 스트레칭 시작 전 "좌우 각 45초 · 1:30", 진행 중 "왼쪽" → 남은 0:45 지점에서 "오른쪽" 전환·진동 1회, 새로고침 후에도 "오른쪽" 유지. "8 회" 단일 표시. 머리줄에 루틴 이름. color-mix 0개, 320px에서 가로 스크롤 없음.
- 발견: 320×700에서 시간형 시작 전 화면의 큰 카운트다운이 하단 버튼에 가려짐 → `docs/tickets/T6_Gemini_SmallScreen.md`.

## 2026-12-12 — T4-C v1.1 통합 (Claude)

- ChatGPT T4-C 두 zip 반영: `data/exercises.json`(25종), `data/routines.json`, `docs/handoff/T1-C/test.mjs`, 호환 패치 `js/core/data.js`(25종·새 pattern 허용, 좌우 시간형 예상 시간 2배), `js/core/session.js`(좌우 시간형 타이머 = 양쪽 합).
- 검사기 v1.3 통과: 40.8 / 40.0 / 38.7 / 41.0 / 40.7분, 준비 5.3~6.7분, 마무리 3.3~3.7분. 스키마 오류 0, 테스트 19개 그룹 통과. 상표 이름은 Gemini `_mock.js`에만 남음(T4-G에 포함).
- 브라우저: 준비 순서 발뒤꿈치 미끄러뜨리기 → 고관절 원 → 실내자전거 → 밴드 확인. 좌우 스트레칭은 시작 전 0:45, 시작 후 1:30으로 표시 불일치, 좌우 전환 안내 없음, "8–8 회" 표시 → `docs/tickets/T5_Gemini_UI_SideSwitch.md` 발행.
- ChatGPT 보고 조정 사항: Day 1 피니셔 4→2, Day 4 피니셔 3→2·SS3 3→2, 마무리 스트레칭 좌우 각 45초(Day 3은 30초). 새 9종의 각도는 실측이 아닌 제안값, source.url null.

## 2026-12-12 — 준비·마무리 운동 추가 결정, 상표 이름 삭제 (Claude)

- 사용자 지적 2건: 준비·마무리가 바이크뿐, 하체·고관절 준비는 바이크 전에 해야 함. 규격서 v1.3에서 ex_17~ex_25 9종 추가(ex_25 누워서 발뒤꿈치 미끄러뜨리기 = 무릎 데우기), 준비 순서 ex_25 → ex_20 → 바이크 → (상체 날) 어깨 준비. 이전 8종(준비 4: 밴드 풀어파트, 밴드 외회전, 앉아서 등 돌리기, 벽 짚고 고관절 원 / 마무리 4: 4자 둔근, 밴드 햄스트링, 벽 가슴, 마사지볼 등).
- 규칙 11 변경: 첫 블록 warmup 4분 이상 + ex_17~ex_20 중 2종, 마지막 블록 cooldown 3분 이상 + ex_21~ex_24 중 2종. 6장 Day 표 갱신.
- 검사기 v1.3(24종, 준비·마무리 규칙, 상표 이름 금지)과 스키마 갱신. 현재 데이터는 22건 걸림 — T4-C로 해결 예정.
- 사용자 요청: 자전거 상표 이름 삭제. Claude 문서 4곳 수정, ChatGPT 데이터(ex_16 name·alt)와 Gemini `_mock.js`는 각 티켓에 포함.
- `tools/make_gif.py`: 장면 2장(start·peak) 종목 지원.
- 발행: `docs/tickets/T4_ChatGPT_Warmup_Cooldown.md`, `docs/tickets/T4_Gemini_Warmup_Cooldown_Frames.md`(T2-G 수정 3 다음).

## 2026-12-12 — T3-C 통합 (Claude)

- ChatGPT T3-C: `js/core/` 6개 파일 가독성 정리(26줄 압축 → 796줄, 120자 넘는 줄 0개, 함수별 한국어 주석). 다른 파일 변경 없음.
- 재검증: 문법 검사 6/6, 데이터 검사기 통과, ChatGPT 테스트 17개 그룹 통과, 브라우저 전체 흐름(시작·메뉴·통증 대체·휴식·종료·저장·기록·주간 집계) 결과가 교체 전과 동일, 휴식 중 새로고침 복구 확인.
- 미리보기 링크(비공개)도 같은 파일로 갱신: https://claude.ai/artifact/PN3Uhc5NV2Ymn5ZAFDkN2f

## 2026-12-12 — T2-G 1차 통합 (Claude)

- Gemini T2-G 5개 파일 반영(index.html, css/style.css, js/app.js, js/ui/views.js, js/ui/components.js). `index.html`에 `js/pwa.js` 등록 줄 다시 추가(통합 예외).
- `css/tokens.css`에 Gemini 요청 토큰 2개 추가: `--c-scrim`, `--c-overlay-pill`. (style.css의 color-mix 임시 처리는 다음 차수에 토큰으로 교체 요청)
- 브라우저(360px) 확인: 홈 → 시작 → 메뉴(일시정지·이 종목 건너뛰기·운동 종료) → 통증 시트·대체 → 세트 완료 → 휴식 메뉴에서 운동 종료 → 완료 화면 "완료한 세트 1세트" → 저장 → 기록 → 홈 "1 / 4회", 다음 차례 Day 2. 콘솔 오류 없음(아직 없는 GIF 404 제외).
- 버그 B1~B4 해결 확인. CSS에 # 색 코드 0개, 이모지 0개.
- 남은 작은 점: 실행 화면 머리줄이 루틴 이름 대신 "운동", `min-width: 360px`로 더 좁은 화면에서 가로 스크롤.
- 혼합 그림체 시안(ex_11 start) 승인, 기준 이미지로 `docs/design/references/approved_ex_11_start_hybrid.png` 저장.

## 2026-12-12 — T2-C 통합, 오프라인 캐시 (Claude)

- ChatGPT T2-C 4개 파일 반영(`data/exercises.json`, `data/routines.json`, `js/core/session.js`, `docs/handoff/T1-C/test.mjs`).
- 검사기 통과(오류 0), JSON 스키마 오류 0, ChatGPT 테스트 17개 그룹 통과(Claude 환경 재실행).
- 루틴 이름 5개 수정 확인, Day 2 라운드 3/3/2(39.3분), "커프" 0건, 같은 부위 동일 통증 문구 0건.
- 브라우저: 통증 시트에 종목별 문구 표시 확인. `Session.completedSets()`가 실제 세트 3개를 돌려줌 확인. 완료 화면은 아직 "0세트" — Gemini 화면이 이 함수를 쓰지 않아서이며 T2-G B2에서 해결 예정.
- 새 파일(Claude): `sw.js`(ht2-1), `manifest.webmanifest`, `js/pwa.js`. 오프라인 새로고침 동작, 이전 캐시 `hometraining-v21@/` 삭제·`legacy/` 캐시 보존 확인.
- 통합 예외 1줄: `index.html`에 `<script type="module" src="js/pwa.js">` 추가. **T2-G로 새 index.html이 오면 이 줄을 다시 넣는다.**
- 발행: `docs/tickets/T3_ChatGPT_Readable.md`(압축된 js/core 코드 정리, 급하지 않음).

## 2026-12-12 — T1 산출물 통합·검수 (Claude)

- Gemini T1-G(v1 기준)와 ChatGPT T1-C 납품본을 `rebuild/v2`에 반영. 원본 인수인계는 `docs/handoff/`.
- 통합 예외 수정 1줄: `js/app.js` 3행 import를 `./core/_mock.js` → `./core/index.js` (Gemini 파일, 티켓에서 허용한 한 줄).
- 검사기: `node tools/validate.mjs` → 루틴 이름 규칙 오류 5건 외 통과. 예상 시간 39.0 / 40.3 / 39.6 / 40.8 / 41.5분(ChatGPT 표와 일치).
- ChatGPT 자체 테스트 `docs/handoff/T1-C/test.mjs` 16개 그룹 통과(Node 22, Claude 환경 재실행).
- 브라우저(Chrome 헤드리스, 360px) 실제 연결 테스트: 시작 → 세트 완료 → 휴식 → 새로고침 복구 → 통증 대체 → 종료 → 저장 → 기록 → 홈 주간 집계까지 동작. 콘솔 오류는 아직 없는 GIF 13종의 404뿐.
- 발견 버그: 완료 화면 세트 수 0, 주간 비율 0.25% 표시, 휴식 중 종료 불가, 워밍업·인터벌을 세트로 셈 → 티켓 T2-G, T2-C.
- GIF 조립기 `tools/make_gif.py` 추가, 파일럿 3종 조립: ex_01 사용 가능, ex_11·ex_16은 장면 간 위치 불일치로 사용 불가.
- 규격서 v1.2: `Session.completedSets()` 추가, `rate`는 0~1, `source.url` null 허용(스키마 반영).
- 수정 티켓: `docs/tickets/T2_ChatGPT_Fix.md`, `docs/tickets/T2_Gemini_Fix.md`.

## 대기 중

| 담당 | 작업 | 상태 |
| --- | --- | --- |
| 사용자 | GIF 화풍 결정 | 완료: A+B 혼합(DESIGN.md 6-6) |
| ChatGPT | T2-C | 완료·통합 |
| ChatGPT | T3-C: js/core 가독성 정리 | 완료·통합 |
| Gemini | T2-G 수정 1·2 | 완료·통합 |
| Gemini | T2-G 수정 3: 혼합 그림체 키프레임(ex_11 나머지 → ex_01 → ex_16) | 진행 |
| ChatGPT | T4-C v1.1 | 완료·통합 |
| Gemini | T5-G + T2-G 작은 수정 3건 | 완료·통합 |
| Gemini | T6-G, T2-G 수정 3, T4-G | 완료·통합 |
| Gemini | T7-G: ex_23 다시 그리기 + 근력 13종 키프레임 | 대기 |
| ChatGPT | T8-C v1.1 | 완료·통합 |
| ChatGPT | T9-C v1.1: 세트 균형 맞바꾸기 2건 | 완료·통합 |
| Gemini | T8-G v1.1: 보강 6종 키프레임 + 진행 단계 표시(T7-G 다음) | 대기 |
| Gemini | T4-G v1.1: 준비·마무리 9종 키프레임(T2-G 다음) | 대기 |
| Claude | T2-G 통합, 나머지 GIF 조립, 미리보기 링크 | T2-G 도착 후 |

## 다음에 확인할 것

- 기존 앱의 기록(`ht-plan-v1`)과 인바디 기능을 새 앱으로 가져올지 사용자 결정 필요(2단계 후보).

## 이전 기록

## 2026-12-12 — rebuild/v2 뼈대 생성 (Claude)

- `main`(v21) 기준으로 `rebuild/v2` 브랜치 생성. 기존 앱은 `legacy/`로 이동(아이콘은 `assets/icons/`로 옮겨 재사용, legacy에도 사본).
- 규격서 v1.1 `docs/ARCHITECTURE.md`, 디자인 가이드 `docs/DESIGN.md`, 디자인 토큰 `css/tokens.css`, 숫자 글꼴 `assets/fonts/` 추가.
- 화면 시안 `docs/design/mock-*.jpg`(홈·실행·휴식), GIF 파일럿 참고 이미지 `docs/design/references/` 추가.
- 티켓 v1.1: `docs/tickets/T1_Gemini_UI_GIF.md`, `docs/tickets/T1_ChatGPT_Data_Logic.md`.
- JSON 스키마 `data/schema/`, 샘플 `data/samples/`, 검사기 `tools/validate.mjs`(샘플 통과, 오류 파일로 반려 동작 확인).

