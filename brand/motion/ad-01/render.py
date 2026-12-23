"""Hopsira ad 01: timeline and encoder.

    python render.py --out ad.mp4 [--samples 3]
    python render.py --sheet sheet.png --times 0.2,0.5,...   (contact sheet)
    python render.py --sheet sheet.png --range 1.5,3.5,24    (24 frames between two times)
"""
import argparse
import math
import subprocess
import sys

import numpy as np
import skia

import kit
from kit import H, INOUT, W, norm
import shots_a
import shots_b

FFMPEG = r"D:\claude skills\AI video Editor\tools\bin\ffmpeg.exe"
FPS = 60
# shot starts, seconds
T1, T2, T3, T4, T5, T6, T7, END = 0.0, 1.55, 3.55, 5.00, 7.50, 10.40, 11.85, 15.0


def draw(c, t):
    if t < T2:
        shots_a.shot1(c, t)
    elif t < T3:
        shots_a.shot2(c, t - T2)
    elif t < T4:
        shots_a.shot3(c, t - T3, cover=INOUT(norm(t, T4 - 0.24, T4)))
    elif t < T5:
        shots_b.shot4(c, t - T4)
    elif t < T6:
        shots_b.shot5(c, t - T5)
    elif t < T7:
        shots_b.shot6(c, t - T6)
    else:
        shots_b.shot7(c, t - T7)


def frame(surface, t, samples=1, shutter=0.5):
    if samples <= 1:
        draw(surface.getCanvas(), t)
        return surface.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)
    acc = None
    for i in range(samples):
        draw(surface.getCanvas(), t + (i / samples - 0.5) * shutter / FPS)
        a = surface.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType).astype(np.uint16)
        acc = a if acc is None else acc + a
    return (acc // samples).astype(np.uint8)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out")
    ap.add_argument("--sheet")
    ap.add_argument("--times")
    ap.add_argument("--range")
    ap.add_argument("--cols", type=int, default=8)
    ap.add_argument("--samples", type=int, default=1)
    ap.add_argument("--crf", type=int, default=15)
    ap.add_argument("--from", dest="t0", type=float, default=0.0)
    ap.add_argument("--to", dest="t1", type=float, default=END)
    a = ap.parse_args()
    surface = skia.Surface(W, H)
    if a.sheet:
        from PIL import Image
        if a.range:
            s, e, n = a.range.split(",")
            times = list(np.linspace(float(s), float(e), int(n)))
        else:
            times = [float(x) for x in a.times.split(",")]
        cols = min(a.cols, len(times))
        tw, th = W // 4, H // 4
        sheet = Image.new("RGB", (tw * cols, th * math.ceil(len(times) / cols)), "#888")
        for i, t in enumerate(times):
            im = Image.fromarray(frame(surface, t)[:, :, :3].copy()).resize((tw - 4, th - 4), Image.LANCZOS)
            sheet.paste(im, ((i % cols) * tw + 2, (i // cols) * th + 2))
        sheet.save(a.sheet)
        print("sheet", [round(t, 2) for t in times])
    if a.out:
        f0, f1 = round(a.t0 * FPS), round(a.t1 * FPS)
        cmd = [FFMPEG, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba", "-s", f"{W}x{H}",
               "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-preset", "slow", "-crf", str(a.crf),
               "-pix_fmt", "yuv420p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
               "-vf", "scale=out_color_matrix=bt709:out_range=tv", "-movflags", "+faststart", a.out]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        for i in range(f0, f1):
            proc.stdin.write(np.ascontiguousarray(frame(surface, i / FPS, a.samples)).tobytes())
        proc.stdin.close()
        if proc.wait() != 0:
            sys.exit("ffmpeg failed")
        print("wrote", a.out, f1 - f0, "frames")


if __name__ == "__main__":
    main()
