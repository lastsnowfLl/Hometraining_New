# 홈트 앱 검토·수정본 인계: 요청 14건 + 기존 T·W 레이즈

대상 저장소: lastsnowfLl/Hometraining_New. 앱 검증 브랜치에서 진행하고 운영 배포하지 않습니다. 재생 이상이 보였던 구버전 영상을 다시 사용하지 않습니다.

## 적용 순서
1. PACKAGE_STATUS.json 확인. verified_media_ids 목록만 적용합니다. 누락 항목이 있다면 이전 영상과 섞거나 잘못된 영상에 자동 승인 내지 말고 보류합니다.
2. 이 ZIP의 assets/exercises 하위 WebP·썸네일·MP4를 운동별로 함께 교체합니다. references는 검토용이지 앱 등록 대상이 아닙니다. IMAGE_QA.json과 VIDEO_QA.json의 해시를 실제 파일 바이트로 확인하고 manifest의 이미지 및 video.source_image_sha256을 함께 갱신합니다. 이전 approved_sha256은 재사용하지 않습니다. 이 영상 묶음은 끊김·몸 찌그러짐을 피한 두 자세 전환입니다. kind=two, 안내 버튼은 “두 자세 보기”, 반복 교육용 연속 영상으로 표시하지 않습니다.
3. 앱 루틴 설명·옵션은 app_changes.patch를 우선 사용합니다. 현재 브랜치와 문맥이 달라 안 맞으면 파일 전체를 덮어쓰지 말고 APP_CHANGES.json에 따라 수동으로 최소 수정합니다. T·W는 b4와 bench 옵션을 유지하고 앱 설명을 수정합니다.
4. 힙 쓰러스트 a1은 미디어 교체 대상이 아닙니다. 0=10kg×1, 1=10kg×2를 그대로 유지하고 2=맨몸, 3=5kg×1, 4=7kg×1을 추가합니다. 표시 순서는 2·3·4·0·1이며 신규 선택 기본은 2입니다. 이미 선택한 중량과 과거 세션의 저장된 인덱스를 다시 매핑하지 않습니다. 20kg는 기존 선택과 기록을 보존하기 위한 옵션이며 신규 추천 기본값이 아닙니다.
5. a8은 옵션 0에만 새 암 슬링 니레이즈 이미지·영상을 표시합니다. 옵션 1(편 다리 레그레이즈)은 hanging-straight-leg-raise-arm-sling (새 manifest 항목)의 전용 그림·영상만 표시합니다. 이 항목은 eq=bar를 유지하는 별도 변형, app_id=a8, 옵션 인덱스 1입니다. 등록 또는 해시 검증 실패 시 니레이즈 그림·영상 대신 준비 중 안내를 표시합니다. 옵션 2(바닥 리버스 크런치)는 기존 자산을 유지합니다. a7의 수건 햄스트링 컬과 b1의 플로어 프레스 대체 옵션도 유지합니다.
6. 이전에 전달한 HT-043 막대그림 제거 변경과 병행합니다. 재생 실패·해시 불일치·오프라인에서 해당 영상 미저장 시 새 정지 이미지로 돌아가고 막대그림은 표시하지 않습니다. 서비스워커/앱 버전을 프로젝트 규칙대로 맞춰 올립니다.
7. 갈무리: 새 WebP와 영상의 해시 대조, 모든 교체 영상 디코딩, 오늘 탭·운동 상세·준비/마무리 재생, 화면 밖 정지, 실패 시 새 정지 이미지, 갤럭시 비행기 모드의 저장/미저장 영상, 그리고 구 버전에서의 운동 기록과 중량 인덱스 보존을 검증합니다. 앱에 반영된 ID와 보류 ID, 테스트 결과, 갤럭시 확인 경로만 반환합니다. 사용자 승인 전 main 병합·운영 배포 금지.

## 검토 근거
- 굿모닝: NASM의 표준 바벨 형태 https://www.nasm.org/resource-center/exercise-library/good-mornings ; 가슴 앞에 하중을 두는 변형 https://www.goodrx.com/well-being/movement-exercise/good-mornings-benefits . 앱에서는 가슴 앞 덤벨 힙힌지로 명시.
- SLR: AAOS 무릎 운동 https://www.orthoinfo.org/bodypart/kneelower-leg/knee-conditioning-program/
- 덤벨 레그컬: NSCA 기술자료 https://doi.org/10.1519/SSC.0000000000000038 . 보조자 없이 발 사이에 덤벨을 놓거나 빼는 동작을 권하지 않으며 발가락이 불편하면 수건 대체.
- 데드버그: UCSF Sports Rehab https://sportsrehab.ucsf.edu/sites/g/files/tkssra10961/files/doc/Core_Strengthening_Intermediate_Protocol_Nov2025.pdf
- 흉추 펴기/가슴 열기: American College of Surgeons, 가로·세로 폼롤러 자세 https://www.facs.org/media/tdeemrnw/23_ed_surgicalergonomicsrecommendations_pdf_v4.pdf#page=12
- 어깨 뒤 스트레칭: AAOS 교차 팔 스트레칭 https://www.orthoinfo.org/bodypart/shoulder/rotator-cuff-and-shoulder-conditioning-program/
- 무릎 푸시업: ACE https://www.acefitness.org/resources/everyone/exercise-library/13/bent-knee-push-up/
- 크런치: Mayo Clinic https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/abdominal-crunch/vid-20084664
- T·W: 치료대에서 하는 견갑 안정화 변형 https://pmc.ncbi.nlm.nih.gov/articles/PMC12269134/

- a2 유튜브 검색 링크는 제거하고 OPEX의 고정 시범 URL(https://www.youtube.com/watch?v=Hoapumvdu5A)로 교체. 외부 영상은 케틀벨, 앱 자체 그림/영상은 가슴 앞 덤벨로 라벨 구분. 고블릿 스쿼트는 사용하지 않음.
