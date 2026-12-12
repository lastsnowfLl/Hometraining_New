# [티켓 T4-G v1.1] Gemini · 준비·마무리 운동 9종 키프레임 (T2-G 수정 3 다음 차례)

발행: Claude (PM·테크 리드) · 2026-12-12
첨부: 이 티켓, 승인된 기준 그림 `approved_ex_11_start_hybrid.png`

진행 중인 T2-G 수정 3(ex_11 → ex_01 → ex_16)을 먼저 끝낸 뒤 이어서 한다.

## 그림체와 공통 조건

- 그림체: 승인된 ex_11 start와 같은 A+B 혼합(DESIGN.md 6-6). 회색조 남성, 검정 반바지, 짙은 회색 운동화, 일정한 외곽선, 단색 배경 #F2F3F5, 그림자·조명 없음.
- 근육 표시: 늘어나거나 쓰이는 부위를 연한 주황 #F2A65A로(준비·마무리는 진한 주황-적색을 쓰지 않는다).
- 한 종목 안의 장면은 카메라·인물 크기·벽·벤치·매트 위치 고정, 움직이는 부위만 다르게.
- 정사각 PNG, `assets/frames/{ID}/` 아래.
- 자전거 상표 이름은 어디에도 쓰지 않는다. `js/core/_mock.js` 440행의 "실내자전거(큐브바이크2)"도 "실내자전거"로 바꾼다.

## 종목과 장면

| ID | 동작 | 구도 | 장면 |
| --- | --- | --- | --- |
| ex_17_band_pull_apart | 세라밴드를 양 손목에 감고 가슴 앞에서 좌우로 벌리기 | 정면 | start(팔 앞으로) · active · peak(양팔 옆, 밴드 가슴에 닿음) |
| ex_18_band_external_rotation | 팔꿈치 옆구리에 붙이고 손목에 감은 밴드를 바깥으로 | 정면 45° | start · active · peak |
| ex_19_seated_thoracic_rotation | 평벤치에 앉아 팔 교차, 등 위쪽 돌리기 | 정면 45° | start · active · peak |
| ex_20_standing_hip_circle | 손바닥으로 벽 짚고 한쪽 무릎을 들어 고관절 원 그리기 | 측면 | start · active · peak · return(원을 이루는 4장) |
| ex_21_supine_figure4_stretch | 누워서 발목을 반대 무릎 위에, 다리를 가슴 쪽으로 | 측면 | start · peak (2장) |
| ex_22_supine_hamstring_band_stretch | 누워서 발바닥에 밴드, 밴드 끝은 손목에 감고 다리 들기 | 측면 | start · peak (2장) |
| ex_23_wall_chest_stretch | 아래팔을 어깨 높이 아래로 벽에 대고 몸 돌리기 | 위에서 45° | start · peak (2장) |
| ex_24_massage_ball_upper_back | 서서 등 위쪽과 벽 사이에 마사지볼, 무릎 살짝 굽혀 굴리기 | 측면 | start · peak (2장) |
| ex_25_supine_heel_slide | 누워서 발뒤꿈치를 바닥에 댄 채 엉덩이 쪽으로 끌어 무릎 굽히기 | 측면 | start(다리 펴기) · active · peak(무릎 약 90°) |

- 손가락으로 밴드를 쥔 모습이 보이면 안 된다(손목에 감긴 모습이 보여야 한다).
- 발가락이 꺾이거나 무릎을 바닥에 댄 모습 금지.

## 진행과 출력

1. ex_25 start 한 장을 먼저 보여 주고 사용자 확인 후 나머지.
2. 완성분은 `assets/frames/{ID}/start.png` 구조 그대로 zip 하나로. `_mock.js` 수정본은 같은 zip에 `js/core/_mock.js`로.
