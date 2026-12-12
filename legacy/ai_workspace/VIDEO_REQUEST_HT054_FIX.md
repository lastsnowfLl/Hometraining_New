# HT-054 요청 — HT-052 연속 영상 21종 규격 수정 (Claude Code → ChatGPT)

작성 2026-12-07 · 기준: 테스트 브랜치 v21(`dev/lyfta-upgrade`), HT-052_Continuous_31.zip 반영본

HT-052 연속 영상 31종은 해시·포스터 대조를 모두 통과해 테스트 브랜치에 반영했습니다. 다만 HT-052 요청서 3절 규격과 다른 21종이 있어 수정을 요청합니다. **움직임(연속 동작)은 지금 그대로 좋습니다. 아래 두 가지만 고쳐 주세요.**

## 1. 배경을 앱 카드색 `#161618` 단색으로 (7종)
지금 밝은 회색(#f4f4f4) 배경이라 어두운 앱 화면에서 흰 상자처럼 보입니다.
`assisted-dip`, `cable-pushdown`, `cat-cow`, `hanging-knee-raise-arm-sling`, `hanging-straight-leg-raise-arm-sling`, `lying-ez-triceps-extension`, `supine-knee-windshield-wiper`

## 2. 영상 안 글자(제목·단계 안내 카드) 없애기 (14종)
앱 화면에 운동 이름과 설명이 따로 있어 영상 안 글자는 중복이고, 휴대폰에서는 너무 작아 읽기 어렵습니다. 글자를 없애면서 **인물을 영상 화면에 맞게 다시 크게** 배치해 주세요(지금은 글자 카드 때문에 인물이 작음).
`band-glute-bridge-abduction`, `band-hamstring-stretch`, `band-pull-apart-external-rotation`, `bench-dip`, `bench-hip-flexor-stretch`, `cross-body-shoulder-stretch`, `crunch`, `foam-roller-chest-opener`, `foam-roller-quad`, `foam-roller-thoracic-extension`, `knee-side-plank`, `prone-t-w-raise`, `stationary-bike`, `supine-figure-4-stretch`
- 두 운동 묶음(`band-glute-bridge-abduction`, `band-pull-apart-external-rotation`)은 단계 구분 글자 대신 짧은 컷만으로 충분합니다.
- 참고: HT-051 의 `dumbbell-hip-thrust` 영상에도 글자 카드가 있습니다. 가능하면 같이 정리해 주세요(선택).

## 3. 나머지 규격 (HT-052 와 동일)
H.264 · yuv420p · faststart · 소리 없음 · 720×900 · 끊김 없는 반복 · 600KB 이하 · 카메라 고정 · 같은 인물·근육 색 유지 · 부상 조건(손 쥐지 않기, 무릎 쿠션, 다친 발, 어깨) 유지. 정지 그림은 바꾸지 않음.

## 4. 납품 형식 (HT-052 와 동일)
`assets/exercises/videos/<id>-ht054.mp4`, `manifest_updates.json`(`required_poster_sha256` = 지금 정지 그림 해시, `previous_video_sha256` = 지금 `-ht052` 영상 해시 — 저장소 `assets/exercises/manifest.json` 기준), `MOTION_PROGRESS.csv`, `HANDOFF.md`. 고치지 못한 항목은 진행표에 이유만.
