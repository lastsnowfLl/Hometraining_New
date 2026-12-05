#!/usr/bin/env python3
"""assets/exercises/manifest.json 에 있는 원본 WebP로 카드용 480px 썸네일을 만들고 thumb 경로를 채운다.

새 이미지 추가 순서 (ai_workspace/IMAGE_REQUEST.md 참고):
 0. 규격 검사: python3 tools/make-thumbs.py --check <파일...>  (1122×1402 RGBA WebP, 투명 배경, 체커보드 잔여물 없음)
 1. 합격한 원본만 assets/exercises/<id>.webp 로 넣고 manifest.json 에 항목 추가(id, app_id, path, ...)
 2. python3 tools/make-thumbs.py
 3. index.html 의 LIB 에서 app_id 운동에 img:'<id>' 추가
 4. sw.js 의 VERSION 올리기 (이미지 목록은 manifest.json 에서 자동으로 읽음)
 5. node tests/e2e-lyfta.test.js (manifest·파일·LIB 일치 검사 포함)
"""
import json, os, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAN = os.path.join(ROOT, 'assets/exercises/manifest.json')
SPEC = (1122, 1402)
items = json.load(open(MAN, encoding='utf-8'))

def check(path):
    """납품 규격: 1122×1402, RGBA WebP, 배경 투명(네 모서리 알파 ≤8, 압축 잡음 허용), 체커보드 잔여물 없음. 맞지 않으면 사유 문자열."""
    im = Image.open(path)
    if im.format != 'WEBP': return f'WebP 아님({im.format})'
    if im.size != SPEC: return f'크기 {im.size[0]}×{im.size[1]} (필요 {SPEC[0]}×{SPEC[1]})'
    if im.mode != 'RGBA': return f'모드 {im.mode} (필요 RGBA)'
    w, h = im.size
    if any(im.getpixel(p)[3] > 8 for p in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]): return '배경이 투명하지 않음(모서리 알파>8)'
    # '가짜 투명' 체커보드 무늬가 불투명 픽셀로 남은 경우(HT-008 1차 납품에서 발견).
    # 실제 렌더는 음영이 있어 완전히 평평한 밝은 무채색 면이 거의 없음 → 평평한 흰/밝은 회색 면 표본 수로 판단(휴리스틱)
    px = im.load(); flat = 0
    for y in range(4, h - 4, 2):
        for x in range(4, w - 4, 2):
            r, g, b, a = px[x, y]
            if a < 230 or max(r, g, b) - min(r, g, b) > 3 or r < 180: continue
            if all(q[3] >= 230 and abs(q[0] - r) <= 1 and abs(q[1] - g) <= 1 and abs(q[2] - b) <= 1
                   for q in (px[x + dx, y + dy] for dx, dy in ((3, 0), (-3, 0), (0, 3), (0, -3), (3, 3), (-3, -3)))): flat += 1
    if flat > 50: return f'체커보드(가짜 투명 배경) 잔여물 의심 — 평평한 흰/회색 면 표본 {flat}개(기준 50 이하), 어두운·원색 배경 위에서 직접 확인'
    return None

if '--check' in sys.argv:   # 등록 전 검사만: python3 tools/make-thumbs.py --check 파일...
    bad = 0
    for f in [a for a in sys.argv[1:] if a != '--check']:
        r = check(f); bad += bool(r); print(('불합격 ' if r else '합격 ') + f + (f' — {r}' if r else ''))
    sys.exit(1 if bad else 0)

for x in items:
    src = os.path.join(ROOT, x['path'])
    if not os.path.isfile(src):
        sys.exit(f"없는 파일: {x['path']} — 실제 파일이 없는 항목은 manifest 에 등록하지 않는다")
    r = check(src)
    if r: sys.exit(f"규격 불합격: {x['path']} — {r}")
    thumb = f"assets/exercises/thumbs/{x['id']}.webp"
    im = Image.open(src)
    w = 480; h = round(im.height * w / im.width)
    os.makedirs(os.path.dirname(os.path.join(ROOT, thumb)), exist_ok=True)
    im.resize((w, h), Image.LANCZOS).save(os.path.join(ROOT, thumb), 'WEBP', quality=86, method=6)
    x['thumb'] = thumb
json.dump(items, open(MAN, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
open(MAN, 'a', encoding='utf-8').write('\n')
print(f"{len(items)}개 썸네일 생성")
