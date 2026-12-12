# [티켓 T8-G] Gemini · 근력 보강 6종 키프레임 + 진행 단계 표시 (T7-G 다음)

발행: Claude (PM·테크 리드) · 2026-12-12
첨부: 이 티켓, `approved_ex_11_start_hybrid.png`

진행 중인 T7-G(ex_23 다시 그리기 + 근력 13종)를 먼저 끝낸 뒤 이어서 한다.

## 1. 키프레임 6종

T7-G와 같은 조건: 혼합 그림체, 장면 고정, 단색 배경, 주동근 #E4572E, 보조근 #F2A65A. 손가락으로 밴드를 쥔 모습 금지(손목에 감긴 모습), 발가락 꺾임·무릎 바닥 접촉 금지, 매달린 모습 금지.

| ID | 동작 | 구도 | 장면 |
| --- | --- | --- | --- |
| ex_26_band_good_morning | 밴드를 발바닥 중앙으로 밟고 어깨에 걸어, 무릎 살짝 굽힌 채 엉덩이를 뒤로 빼며 상체 숙이기 | 완전 측면 | start(선 자세) · active · peak(상체 약 45~60° 숙임) |
| ex_27_band_terminal_knee_extension | 벤치 다리에 묶은 밴드를 무릎 뒤에 걸고, 무릎 약 30° 굽힘 → 끝까지 펴기 | 측면 | start(30° 굽힘) · active · peak(완전 폄) |
| ex_28_seated_band_lat_pulldown | 풀업바에 건 밴드를 손목에 감고, 평벤치에 앉아 팔꿈치를 옆구리로 끌어내리기 | 정면 45° | start(팔 위로) · active · peak(팔꿈치 옆구리) |
| ex_29_band_curl | 밴드를 발로 밟고 손목에 감아 팔꿈치 굽히기 | 정면 45° | start · active · peak |
| ex_30_band_pallof_press | 가슴 높이에 고정한 밴드를 옆으로 서서 손목에 감고 가슴 앞에서 앞으로 밀기 | 위에서 45° | start(가슴 앞) · active · peak(팔 쭉 폄) |
| ex_31_bench_lying_leg_raise | 평벤치에 누워 손은 벤치 옆면에 얹기만, 무릎 90° 굽힌 다리 들기 | 완전 측면 | start(발 낮게) · active · peak(허벅지 수직) |

## 2. 진행 단계 표시 (코드)

규격서 v1.4에서 종목에 선택 필드 `progression`(한 줄 문장)이 생겼다. 실행 화면 "자세 보기"를 펼쳤을 때 맨 아래에 "다음 단계" 제목과 함께 이 문장을 보여 준다. 값이 없으면 표시하지 않는다. `js/core/_mock.js`의 샘플 종목 하나에도 `progression`을 넣어 확인한다.

## 출력

- 그림: 3종씩 zip(`assets/frames/{ID}/…`).
- 코드: 바뀐 파일만 별도 zip.
