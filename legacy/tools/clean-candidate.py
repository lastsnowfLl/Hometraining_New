#!/usr/bin/env python3
"""이미지 후보 윤곽 정리 → 앱 규격(1122×1402 RGBA WebP) 저장.

사용: python3 tools/clean-candidate.py 입력.(png|webp) 출력.webp [--min-island 300] [--margin 24] [--defringe 1|0]
     (--defringe 0: 가는 케이블처럼 반투명 선이 실제 형태인 이미지는 색 교체를 하지 않고 여백만 보정)

하는 일 (자세·근육 내용은 바꾸지 않음)
 1. 작은 떠 있는 조각 제거: 알파>16 연결 영역 중 면적 < --min-island 픽셀인 것(배경 제거 잔여물)
 2. 흰 외곽(halo) 제거: 반투명 가장자리 픽셀(0<알파<250)의 색을 가장 가까운 불투명 픽셀 색으로 바꿈.
    윤곽 모양(알파)은 그대로라 어두운 카드 위에서 흰 테만 사라진다. 알파≤8 잡음은 0으로.
 3. 여백 보정: 인체·장비 bbox가 가장자리에서 --margin 픽셀 안이면 비율 유지 축소 후 가운데 배치(확대는 안 함)
 4. 1122×1402 RGBA WebP(quality 90, alpha 무손실)로 저장하고 전후 수치를 출력
"""
import sys
import numpy as np
from PIL import Image
from scipy import ndimage

SPEC = (1122, 1402)


def stats(a):
    al = a[..., 3].astype(int)
    lum = a[..., 0] * 0.299 + a[..., 1] * 0.587 + a[..., 2] * 0.114
    edge = (al > 8) & (al < 230)
    return int(edge.sum()), int((edge & (lum > 205)).sum())


def bbox(al):
    ys, xs = np.where(al > 8)
    return (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)


def main(argv):
    args, opt, i = [], {}, 0
    while i < len(argv):
        if argv[i].startswith('--'):
            opt[argv[i]] = argv[i + 1]; i += 2
        else:
            args.append(argv[i]); i += 1
    min_island = int(opt.get('--min-island', 300))
    margin = int(opt.get('--margin', 24))
    defringe = opt.get('--defringe', '1') != '0'
    src, dst = args[0], args[1]
    im = Image.open(src).convert('RGBA')
    if im.size != SPEC:
        im = im.resize(SPEC, Image.LANCZOS)  # 1px 차이 같은 미세 보정만 해당
    a = np.array(im)
    e0, w0 = stats(a)

    # 1) 작은 조각 제거
    lab, n = ndimage.label(a[..., 3] > 16)
    sizes = ndimage.sum(np.ones_like(lab), lab, range(1, n + 1)) if n else []
    removed = [int(s) for s in sizes if s < min_island]
    for i, s in enumerate(sizes, start=1):
        if s < min_island:
            a[lab == i, 3] = 0

    # 2) 흰 외곽 제거 (색만 교체, 알파 유지)
    al = a[..., 3]
    al[al <= 8] = 0
    solid = al >= 250
    _, (iy, ix) = ndimage.distance_transform_edt(~solid, return_indices=True)
    semi = (al > 0) & (al < 250) & defringe
    for c in range(3):
        ch = a[..., c]
        ch[semi] = ch[iy[semi], ix[semi]]
    a[al == 0, :3] = 0

    # 3) 여백 보정
    b = bbox(a[..., 3])
    W, H = SPEC
    near = min(b[0], b[1], W - b[2], H - b[3])
    out = Image.fromarray(a, 'RGBA')
    scale = 1.0
    if near < margin:
        bw, bh = b[2] - b[0], b[3] - b[1]
        scale = min((W - 2 * margin) / bw, (H - 2 * margin) / bh, 1.0)
        crop = out.crop(b)
        crop = crop.resize((max(1, round(bw * scale)), max(1, round(bh * scale))), Image.LANCZOS)
        canvas = Image.new('RGBA', SPEC, (0, 0, 0, 0))
        cy = (b[1] + b[3]) / 2  # 세로 위치는 원래 중심 유지(범위 안으로)
        top = int(round(min(max(cy - crop.height / 2, margin), H - margin - crop.height)))
        canvas.paste(crop, ((W - crop.width) // 2, top), crop)
        out = canvas
    out.save(dst, 'WEBP', quality=90, method=6, alpha_quality=100)
    a2 = np.array(Image.open(dst).convert('RGBA'))
    e1, w1 = stats(a2)
    b2 = bbox(a2[..., 3])
    print(f'{dst}: 조각 제거 {len(removed)}개({sum(removed)}px) · 흰 외곽 {w0}→{w1}px (가장자리 {e0}→{e1}) · '
          f'최소 여백 {near}→{min(b2[0], b2[1], W - b2[2], H - b2[3])}px · 축소 {scale:.3f}')


if __name__ == '__main__':
    main(sys.argv[1:])
