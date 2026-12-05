#!/usr/bin/env python3
"""assets/exercises/manifest.json 에 있는 원본 WebP로 카드용 480px 썸네일을 만들고 thumb 경로를 채운다.

새 이미지 추가 순서 (ai_workspace/IMAGE_REQUEST.md 참고):
 1. 원본을 assets/exercises/<id>.webp 로 넣고 manifest.json 에 항목 추가(id, app_id, path, ...)
 2. python3 tools/make-thumbs.py
 3. index.html 의 LIB 에서 app_id 운동에 img:'<id>' 추가
 4. sw.js 의 VERSION 올리기 (이미지 목록은 manifest.json 에서 자동으로 읽음)
 5. node tests/e2e-lyfta.test.js (manifest·파일·LIB 일치 검사 포함)
"""
import json, os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAN = os.path.join(ROOT, 'assets/exercises/manifest.json')
items = json.load(open(MAN, encoding='utf-8'))
for x in items:
    src = os.path.join(ROOT, x['path'])
    if not os.path.isfile(src):
        sys.exit(f"없는 파일: {x['path']}")
    thumb = f"assets/exercises/thumbs/{x['id']}.webp"
    im = Image.open(src)
    w = 480; h = round(im.height * w / im.width)
    os.makedirs(os.path.dirname(os.path.join(ROOT, thumb)), exist_ok=True)
    im.resize((w, h), Image.LANCZOS).save(os.path.join(ROOT, thumb), 'WEBP', quality=86, method=6)
    x['thumb'] = thumb
json.dump(items, open(MAN, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
open(MAN, 'a', encoding='utf-8').write('\n')
print(f"{len(items)}개 썸네일 생성")
