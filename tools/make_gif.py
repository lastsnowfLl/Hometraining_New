#!/usr/bin/env python3
"""키프레임 PNG → 반복 재생 GIF + 첫 장면 JPG 조립기 (담당: Claude)

사용법:
  python3 tools/make_gif.py assets/frames/ex_01_floor_press --tempo 0.5,1,1,3
  python3 tools/make_gif.py assets/frames/ex_16_stationary_bike --cycle 1.2

- 왕복형(기본): start → active → peak → active → start. active.png가 없으면(스트레칭 2장) start·peak를 섞어 쓴다. --tempo = startHold,active,peakHold,return (초)
- 순환형(--cycle 초): start → active → peak → return → start (바이크 페달처럼 한 방향으로 도는 동작)
- 키프레임 사이를 겹쳐 보여 주는 중간 장면(crossfade)을 넣어 끊김을 줄인다.
- 결과: assets/gifs/{ID}.gif (480px, 12fps, 무한 반복), assets/gifs/{ID}.jpg (start 장면)
- 배경은 #F2F3F5로 평탄화한다(키프레임마다 미세하게 다른 배경 톤을 통일).
"""
import argparse
import pathlib
from PIL import Image, ImageChops

BG = (242, 243, 245)
SIZE = 480
FPS = 12


def load(path: pathlib.Path) -> Image.Image:
    im = Image.open(path).convert("RGBA")
    base = Image.new("RGBA", im.size, BG + (255,))
    base.alpha_composite(im)
    im = base.convert("RGB")
    # 이미지 생성 도구의 오른쪽 아래 워터마크(✦) 자리를 배경색으로 덮는다
    w, h = im.size
    m = int(w * 0.09)
    im.paste(BG, (w - m, h - m, w, h))
    im = im.resize((SIZE, SIZE), Image.LANCZOS)
    # 배경 평탄화: 배경색과 거의 같은 밝은 픽셀(그림자·비네팅 포함)을 BG로 바꾼다
    px = im.load()
    for y in range(SIZE):
        for x in range(SIZE):
            r, g, b = px[x, y]
            if r > 222 and g > 222 and b > 222 and max(r, g, b) - min(r, g, b) < 14:
                px[x, y] = BG
    return im


def blend_seq(a: Image.Image, b: Image.Image, seconds: float):
    """a에서 b로 seconds 동안 넘어가는 장면들 (a 포함, b 제외)."""
    n = max(1, round(seconds * FPS))
    return [Image.blend(a, b, i / n) for i in range(n)]


def hold(a: Image.Image, seconds: float):
    return [a] * max(0, round(seconds * FPS))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("frames_dir")
    ap.add_argument("--tempo", default="0.5,1,1,3", help="startHold,active,peakHold,return (초)")
    ap.add_argument("--cycle", type=float, default=None, help="순환형 한 바퀴 초")
    ap.add_argument("--out", default="assets/gifs")
    a = ap.parse_args()

    d = pathlib.Path(a.frames_dir)
    ex_id = d.name
    out = pathlib.Path(a.out)
    out.mkdir(parents=True, exist_ok=True)
    start, peak = load(d / "start.png"), load(d / "peak.png")
    # 스트레칭처럼 장면이 2장(start·peak)인 종목은 중간 장면을 두 장을 섞어 만든다
    active = load(d / "active.png") if (d / "active.png").exists() else Image.blend(start, peak, 0.5)

    if a.cycle:
        ret = load(d / "return.png")
        q = a.cycle / 4
        frames = (blend_seq(start, active, q) + blend_seq(active, peak, q)
                  + blend_seq(peak, ret, q) + blend_seq(ret, start, q))
    else:
        s_hold, act, p_hold, ret_s = (float(x) for x in a.tempo.split(","))
        frames = (hold(start, s_hold)
                  + blend_seq(start, active, act / 2) + blend_seq(active, peak, act / 2)
                  + hold(peak, p_hold)
                  + blend_seq(peak, active, ret_s / 2) + blend_seq(active, start, ret_s / 2))

    # 팔레트를 모든 장면에서 공통으로 만들어 깜빡임을 줄인다
    sheet = Image.new("RGB", (SIZE, SIZE * 3))
    for i, f in enumerate((start, active, peak)):
        sheet.paste(f, (0, SIZE * i))
    pal = sheet.quantize(colors=128, method=Image.Quantize.MEDIANCUT)
    q_frames = [f.quantize(palette=pal, dither=Image.Dither.NONE) for f in frames]

    gif = out / f"{ex_id}.gif"
    q_frames[0].save(gif, save_all=True, append_images=q_frames[1:], duration=round(1000 / FPS),
                     loop=0, optimize=True, disposal=1)
    start.save(out / f"{ex_id}.jpg", quality=85)
    loop_sec = len(frames) / FPS
    print(f"{gif}  {len(frames)}장면  {loop_sec:.1f}초  {gif.stat().st_size / 1024:.0f}KB")


if __name__ == "__main__":
    main()
