홈트 앱 — GitHub Pages에 올리는 방법

[올리기 전에: 개인정보 보호 설정]
A. GitHub 아이디는 실명·회사명·생년이 드러나지 않는 것으로 만드세요. 앱 주소에 아이디가 그대로 들어갑니다.
B. 로그인 후 오른쪽 위 프로필 → Settings → Emails 에서
   - "Keep my email addresses private" 체크
   - "Block command line pushes that expose my email" 체크
   (안 하면 파일 올린 기록에 이메일 주소가 남을 수 있어요)
C. 프로필(Settings → Public profile)에 이름·회사·사진을 넣지 마세요.

[올리는 순서]
1. 오른쪽 위 + → New repository → 이름 hometraining, Public 선택 → Create repository
2. "uploading an existing file" 링크 → 이 폴더의 파일을 모두 끌어다 놓기
   (압축을 푼 파일 9개 전부) → Commit changes
   ※ 이 폴더에 없는 파일(인바디 사진, 메모 등)은 절대 함께 올리지 마세요.
3. 저장소의 Settings → Pages → Branch: main, 폴더: / (root) → Save
4. 1~2분 뒤 https://<아이디>.github.io/hometraining/ 이 열리면 완료
5. 휴대폰에서 그 주소를 열고 홈 화면에 추가
   - 아이폰: Safari → 공유 → 홈 화면에 추가
   - 안드로이드: Chrome → ⋮ → 앱 설치(또는 홈 화면에 추가)
6. 앱의 인바디 탭에 첫 측정값을 입력하세요. 그 값이 시작점과 목표가 됩니다.

[개인정보가 지켜지는 방식]
- 올리는 파일에는 체중·체성분 수치, 나이, 키, 이름, 다친 부위의 좌우 같은 개인 정보가 없습니다.
- 인바디·운동 기록은 휴대폰 안에만 저장되고 어디로도 전송되지 않습니다(앱이 외부 주소에 접속하지 못하게 막아 둠).
- 검색엔진에 나오지 않도록 설정해 두었습니다(robots.txt, noindex).
- 공개 저장소라서 주소를 아는 사람은 '빈 앱 화면'은 볼 수 있지만, 내 기록은 볼 수 없습니다.
- '기록 복사'로 복사한 내용에는 내 체성분 기록이 들어 있으니 단톡방·게시판 등에 붙여넣지 마세요.

[앱을 고친 뒤]
sw.js 맨 위 VERSION 숫자(hometraining-v3 → v4)를 올려서 다시 올려야 휴대폰에 새 버전이 반영됩니다.
