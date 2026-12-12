#!/usr/bin/env python3
"""assets/exercises/manifest.json 에 있는 원본 WebP로 카드용 480px 썸네일을 만들고 thumb 경로를 채운다.

새 이미지 추가 순서 (ai_workspace/IMAGE_REQUEST.md 참고):
 0. 규격 검사: python3 tools/make-thumbs.py --check <파일...>  (1122×1402 RGBA WebP, 투명 배경, 체커보드 잔여물 없음)
 1. 합격한 원본만 assets/exercises/<id>.webp 로 넣고 manifest.json 에 항목 추가(id, app_id, path, ...)
 2. python3 tools/make-thumbs.py
 3. index.html 의 LIB 에서 app_id 운동에 img:'<id>' 추가
 4. sw.js 의 VERSION 올리기 (이미지 목록은 manifest.json 에서 자동으로 읽음)
 ※ 최종 승인(R15, HT-027): ChatGPT가 승인하면 review·final_review 를 'approved', remake_requested 를 false,
   approved_sha256 에 ChatGPT가 발급한 해시(= 파일 해시 = sha256, 64자리 소문자 16진수)를 기록. Claude가 임의로 해시를 등록하지 않는다.
   파일이 바뀌면 이 스크립트가 승인을 자동 초기화한다. 검사만: --verify-approvals (배포 전 필수)
 5. node tests/e2e-lyfta.test.js (manifest·파일·LIB 일치 검사 포함)
"""
import json, os, sys
from PIL import Image

ROOT = os.environ.get('HT_ROOT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))   # HT_ROOT: 테스트용 임시 저장소
MAN = os.path.join(ROOT, 'assets/exercises/manifest.json')
SPEC = (1122, 1402)
items = json.load(open(MAN, encoding='utf-8'))

def _flat_count(im):
    """평평한 흰/밝은 회색 면 표본 수(실제 렌더는 음영이 있어 거의 0)."""
    px = im.load(); w, h = im.size; n = 0
    for y in range(4, h - 4, 2):
        for x in range(4, w - 4, 2):
            r, g, b, a = px[x, y]
            if a < 230 or max(r, g, b) - min(r, g, b) > 3 or r < 180: continue
            if all(q[3] >= 230 and abs(q[0] - r) <= 1 and abs(q[1] - g) <= 1 and abs(q[2] - b) <= 1
                   for q in (px[x + dx, y + dy] for dx, dy in ((3, 0), (-3, 0), (0, 3), (0, -3), (3, 3), (-3, -3)))): n += 1
    return n

def _checker_count(im):
    """평평한 흰 칸과 회색 칸이 일정 간격으로 번갈아 나타나는 지점 수(체커보드의 직접 증거)."""
    px = im.load(); w, h = im.size
    def flat(x, y):
        if x < 4 or y < 4 or x >= w - 4 or y >= h - 4: return None
        r, g, b, a = px[x, y]
        if a < 230 or max(r, g, b) - min(r, g, b) > 3 or r < 170: return None
        for dx, dy in ((2, 0), (-2, 0), (0, 2), (0, -2)):
            q = px[x + dx, y + dy]
            if q[3] < 230 or abs(q[0] - r) > 1 or abs(q[1] - g) > 1 or abs(q[2] - b) > 1: return None
        return r
    n = 0
    for y in range(6, h - 6, 3):
        for x in range(6, w - 6, 3):
            t = flat(x, y)
            if t is None: continue
            hit = False
            for d in (6, 8, 10, 12, 16, 20, 24):
                for dx, dy in ((d, 0), (0, d)):
                    t1, t2 = flat(x + dx, y + dy), flat(x + 2 * dx, y + 2 * dy)
                    if t1 is not None and t2 is not None and abs(t1 - t) >= 20 and abs(t2 - t) <= 2: hit = True; break
                if hit: break
            n += hit
    return n

def _halo_margin(im):
    """(HT-024) 흰 외곽 픽셀 수: 반투명(알파 9~229)이면서 밝은(휘도>205) 가장자리 — 어두운 카드에서 흰 테로 보임.
    최소 여백: 알파>8 영역 bbox와 캔버스 가장자리 사이 최소 거리."""
    import numpy as np
    a = np.asarray(im.convert('RGBA')).astype(int)
    al = a[..., 3]; lum = a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114
    halo = int((((al > 8) & (al < 230)) & (lum > 205)).sum())
    ys, xs = np.where(al > 8); w, h = im.size
    margin = int(min(xs.min(), ys.min(), w - 1 - xs.max(), h - 1 - ys.max())) if len(xs) else 0
    return halo, margin

def check(path):
    """납품 규격 검사. (불합격 사유 또는 None, 경고 또는 None)
    - 1122×1402, RGBA WebP, 배경 투명(네 모서리 알파 ≤8, 압축 잡음 허용)
    - 체커보드(가짜 투명 배경) 잔여물: 흰/회색 칸이 번갈아 나타나면 불합격(≥5),
      평평한 밝은 면만 많으면(>50) 경고 — 금속 테두리 등 실제 평면일 수 있어 어두운·원색 배경 위에서 눈으로 확인
    자세·해부학 검수는 이 검사와 별개(HANDOFF의 이미지 검수표)."""
    im = Image.open(path)
    if im.format != 'WEBP': return f'WebP 아님({im.format})', None
    if im.size != SPEC: return f'크기 {im.size[0]}×{im.size[1]} (필요 {SPEC[0]}×{SPEC[1]})', None
    if im.mode != 'RGBA': return f'모드 {im.mode} (필요 RGBA)', None
    w, h = im.size
    if any(im.getpixel(p)[3] > 8 for p in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]): return '배경이 투명하지 않음(모서리 알파>8)', None
    a = im.getchannel('A').point(lambda v: 255 if v > 8 else 0).getbbox()
    if a and (a[0] == 0 or a[1] == 0 or a[2] == w or a[3] == h): return f'인체·장비가 캔버스 가장자리에 닿음(잘림 의심) bbox={a}', None
    c = _checker_count(im)
    if c >= 5: return f'체커보드(가짜 투명 배경) 잔여물 — 흰/회색 교차 {c}곳', None
    f = _flat_count(im)
    warns = []
    if f > 50: warns.append(f'평평한 밝은 면 {f}개 — 체커보드 잔여물인지 눈으로 확인')
    halo, margin = _halo_margin(im)
    if halo > 150: warns.append(f'흰 외곽(반투명 밝은 가장자리) {halo}px — 어두운 카드에서 흰 테 확인(이미지 보정은 ChatGPT 요청)')
    if margin < 16: warns.append(f'가장자리 여백 {margin}px(<16) — 잘려 보일 수 있음')
    return None, (' / '.join(warns) or None)

def _sha(path):
    import hashlib
    return hashlib.sha256(open(path, 'rb').read()).hexdigest()

import re
HEX64 = re.compile(r'^[0-9a-f]{64}$')

def approval_problems(items, root=ROOT):
    """(R15, HT-027 6차 검수) 최종 승인 무결성. final_review 'approved' 인 항목은 모두 만족해야 한다:
    review 'approved' · remake_requested 가 false(누락 불가) · sha256·approved_sha256 64자리 소문자 16진수 ·
    실제 파일 해시 == manifest sha256 == approved_sha256. 하나라도 어긋나면 승인 무효. 반환: [(id, 사유)]"""
    out = []
    for x in items:
        if x.get('final_review') != 'approved': continue
        f = os.path.join(root, x['path'])
        cur = _sha(f) if os.path.isfile(f) else None
        sha, ap = x.get('sha256'), x.get('approved_sha256')
        why = []
        if x.get('review') != 'approved': why.append(f"review {x.get('review')!r} (approved 아님)")
        if 'remake_requested' not in x: why.append('remake_requested 누락')
        elif x['remake_requested'] is not False: why.append('remake_requested 가 false 아님')
        if not ap: why.append('approved_sha256 없음')
        elif not (isinstance(ap, str) and HEX64.match(ap)): why.append('approved_sha256 형식 오류(64자리 소문자 16진수 아님)')
        if not sha: why.append('sha256 없음')
        elif not (isinstance(sha, str) and HEX64.match(sha)): why.append('sha256 형식 오류(64자리 소문자 16진수 아님)')
        if cur is None: why.append('파일 없음')
        elif sha and cur != sha: why.append(f"파일 해시 변경(manifest sha256 {str(sha)[:12]}→파일 {cur[:12]})")
        if ap and sha and ap != sha: why.append(f"승인 해시 불일치(approved {str(ap)[:12]} ≠ sha256 {str(sha)[:12]})")
        elif ap and cur and not sha and ap != cur: why.append(f"파일 해시 변경 {str(ap)[:12]}→{cur[:12]}")
        if why: out.append((x['id'], ' / '.join(why)))
    return out

def video_problems(items, root=ROOT):
    """(HT-040) 영상: 파일 있음 · 파일 해시 = video.sha256 · video.source_image_sha256 = 지금 그림 해시(= manifest sha256)."""
    out = []
    for x in items:
        v = x.get('video')
        if not v: continue
        f = os.path.join(root, v.get('path', ''))
        why = []
        if not re.match(r'^assets/exercises/videos/[\w-]+\.mp4$', v.get('path', '')): why.append('경로 형식 오류')
        elif not os.path.isfile(f): why.append('영상 파일 없음')
        elif _sha(f) != v.get('sha256'): why.append('영상 해시 불일치')
        img = os.path.join(root, x['path'])
        if os.path.isfile(img) and v.get('source_image_sha256') != _sha(img): why.append('원본 그림이 바뀜(영상 원본 해시 불일치)')
        if v.get('kind') not in ('motion', 'two'): why.append('kind 오류')
        if why: out.append((x['id'], ' / '.join(why)))
    return out

if '--verify-videos' in sys.argv:   # 영상 무결성만 검사(쓰기 없음)
    probs = video_problems(items)
    for i, why in probs: print(f'영상 무효 {i} — {why}')
    print(f"영상 무결성: {sum(1 for x in items if x.get('video'))}개 등록 · 문제 {len(probs)}건")
    sys.exit(1 if probs else 0)

if '--verify-approvals' in sys.argv:   # 승인 무결성만 검사(쓰기 없음): python3 tools/make-thumbs.py --verify-approvals [manifest.json]
    rest = [a for a in sys.argv[1:] if a != '--verify-approvals']
    man = rest[0] if rest else MAN
    probs = approval_problems(json.load(open(man, encoding='utf-8')), os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(man)))) if rest else ROOT)
    for i, why in probs: print(f'승인 무효 {i} — {why}')
    print(f'최종 승인 무결성: 문제 {len(probs)}건')
    sys.exit(1 if probs else 0)

if '--check' in sys.argv:   # 등록 전 검사만: python3 tools/make-thumbs.py --check 파일...
    bad = 0
    for f in [a for a in sys.argv[1:] if a != '--check']:
        r, warn = check(f); bad += bool(r)
        print(('불합격 ' if r else '합격 ') + f + (f' — {r}' if r else '') + (f' [경고: {warn}]' if warn else ''))
    sys.exit(1 if bad else 0)

for x in items:
    src = os.path.join(ROOT, x['path'])
    if not os.path.isfile(src):
        sys.exit(f"없는 파일: {x['path']} — 실제 파일이 없는 항목은 manifest 에 등록하지 않는다")
    r, warn = check(src)
    if r: sys.exit(f"규격 불합격: {x['path']} — {r}")
    if warn: print(f"경고: {x['path']} — {warn}")
    thumb = x.get('thumb') if re.match(r'^assets/exercises/thumbs/[\w-]+\.webp$', x.get('thumb') or '') else f"assets/exercises/thumbs/{x['id']}.webp"   # 새 이름 파일(-ht050 등)은 manifest thumb 유지
    im = Image.open(src)
    w = 480; h = round(im.height * w / im.width)
    os.makedirs(os.path.dirname(os.path.join(ROOT, thumb)), exist_ok=True)
    im.resize((w, h), Image.LANCZOS).save(os.path.join(ROOT, thumb), 'WEBP', quality=86, method=6)
    x['thumb'] = thumb
    x['sha256'] = _sha(src)
# 승인된 파일이 바뀌었으면 승인 초기화(fail closed) — ChatGPT 재검수 전까지 오늘 탭 비활성
for i, why in approval_problems(items):
    x = next(z for z in items if z['id'] == i)
    x['final_review'] = 'pending_chatgpt'; x['review'] = 'pending'; x.pop('approved_sha256', None)
    x['approval_reset'] = why
    print(f'승인 초기화: {i} — {why}')
# 그림이 바뀌었거나 영상 파일이 맞지 않으면 영상 연결 해제(fail closed — 정지 그림만)
for i, why in video_problems(items):
    x = next(z for z in items if z['id'] == i)
    x['video_stale'] = {**x.pop('video'), 'reason': why}
    print(f'영상 연결 해제: {i} — {why}')
json.dump(items, open(MAN, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
open(MAN, 'a', encoding='utf-8').write('\n')
print(f"{len(items)}개 썸네일 생성")
