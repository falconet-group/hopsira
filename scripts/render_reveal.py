"""Hopsira logo reveal: the one-word logo is written into existence.

Vector animation rendered frame by frame with Skia, encoded with ffmpeg.

  python scripts/render_reveal.py --size 3840x2160 --out brand/motion/x.mp4
  python scripts/render_reveal.py --size 960x540 --sheet sheet.png
  python scripts/render_reveal.py --cues brand/motion/reveal-cues.json
"""
import argparse
import json
import math
import subprocess
import sys
from pathlib import Path

import numpy as np
import skia

sys.path.insert(0, str(Path(__file__).resolve().parent))
from hopsira_logo import INK, ORANGE, PAPER, Logo  # noqa: E402

FFMPEG = r"D:\claude skills\AI video Editor\tools\bin\ffmpeg.exe"
DUR = 6.0

# ---- timeline (seconds) ----------------------------------------------------
T_STEM = (0.30, 0.86)
T_ARCH = (0.72, 1.32)
T_DOT_A = (1.20, 1.90)
LETTER_START = 1.32
LETTER_STEP = 0.31
LETTER_DUR = 0.66
I_INDEX = 3
T_DOT_B = (LETTER_START + I_INDEX * LETTER_STEP + 0.40, LETTER_START + I_INDEX * LETTER_STEP + 1.10)
T_HOP = (T_DOT_B[0] + 0.10, T_DOT_B[0] + 0.62)   # the h dot answers the i dot
T_CAMERA = (0.30, 3.95)
T_SETTLE = (3.55, 4.25)


def clamp(t):
    return 0.0 if t < 0 else 1.0 if t > 1 else t


def norm(t, span):
    return clamp((t - span[0]) / (span[1] - span[0]))


def bezier(x1, y1, x2, y2):
    """CSS-style cubic-bezier easing."""
    def f(x):
        if x <= 0:
            return 0.0
        if x >= 1:
            return 1.0
        lo, hi = 0.0, 1.0
        for _ in range(24):
            m = (lo + hi) / 2
            xm = 3 * (1 - m) ** 2 * m * x1 + 3 * (1 - m) * m * m * x2 + m ** 3
            if xm < x:
                lo = m
            else:
                hi = m
        m = (lo + hi) / 2
        return 3 * (1 - m) ** 2 * m * y1 + 3 * (1 - m) * m * m * y2 + m ** 3
    return f


EASE_WRITE = bezier(0.62, 0.0, 0.22, 1.0)     # confident pen: quick in, long glide out
EASE_OUT = bezier(0.16, 1.0, 0.3, 1.0)        # expo-like out
EASE_INOUT = bezier(0.65, 0.0, 0.35, 1.0)


def spring(t, damping=6.5, freq=10.5):
    """0 -> 1 with a soft overshoot, settles by t = 1."""
    if t <= 0:
        return 0.0
    if t >= 1:
        return 1.0
    v = 1 - math.exp(-damping * t) * math.cos(freq * t)
    end = 1 - math.exp(-damping) * math.cos(freq)
    return v + (1 - end) * t       # land exactly on 1


def segment(path, t):
    pm = skia.PathMeasure(path, False)
    out = skia.Path()
    pm.getSegment(0, pm.getLength() * t, out, True)
    return out


def stroke_paint(width, color):
    return skia.Paint(AntiAlias=True, Style=skia.Paint.kStroke_Style, StrokeWidth=width,
                      StrokeCap=skia.Paint.kRound_Cap, StrokeJoin=skia.Paint.kRound_Join, Color=color)


class Reveal:
    def __init__(self, width, height, logo_frac=None):
        self.w, self.h = width, height
        self.logo = lg = Logo()
        b = lg.bounds
        if logo_frac is None:
            logo_frac = 0.47 if width >= height * 1.3 else 0.66 if width > height * 0.8 else 0.72
        self.scale = width * logo_frac / b.width()
        # Optical centre: x-height band of the letters, not the full bounds.
        self.cx = b.centerX()
        self.cy = -lg.asc * 0.5 + lg.asc * 0.04
        self.fill = skia.Paint(AntiAlias=True, Color=INK)
        self.orange = skia.Paint(AntiAlias=True, Color=ORANGE)
        self.dst_in = skia.Paint(BlendMode=skia.BlendMode.kDstIn)
        self.masks = {l.char: PenMask(l, lg.stem, self.scale * 2.0) for l in lg.letters}

    def letter_span(self, i):
        s = LETTER_START + i * LETTER_STEP
        return (s, s + LETTER_DUR)

    def cues(self):
        lg = self.logo
        names = ["o", "p", "s", "i", "r", "a"]
        return {
            "duration": DUR,
            "h_stem": T_STEM, "h_arch": T_ARCH,
            "dot_h_land": T_DOT_A[0] + 0.30 * (T_DOT_A[1] - T_DOT_A[0]),
            "letters": {n: self.letter_span(i) for i, n in enumerate(names)},
            "dot_i_launch": T_DOT_B[0],
            "dot_i_land": T_DOT_B[0] + 0.30 * (T_DOT_B[1] - T_DOT_B[0]),
            "settle": T_SETTLE,
            "logo_units_wide": lg.bounds.width(),
        }

    def draw(self, canvas, t):
        lg = self.logo
        canvas.clear(PAPER)
        cam = EASE_INOUT(norm(t, T_CAMERA))
        settle = EASE_OUT(norm(t, T_SETTLE))
        # The camera follows the writing hand, then rests on the centred logo.
        shift = lg.bounds.width() * 0.17 * (1 - cam)
        zoom = 1.045 - 0.035 * cam - 0.010 * settle
        canvas.save()
        canvas.translate(self.w / 2, self.h / 2)
        canvas.scale(self.scale * zoom, self.scale * zoom)
        canvas.translate(-self.cx + shift, -self.cy)

        self._dots(canvas, t)
        self._h(canvas, t)
        for i, letter in enumerate(lg.letters):
            self._letter(canvas, letter, t, self.letter_span(i))
        canvas.restore()

    def _h(self, canvas, t):
        lg = self.logo
        p = stroke_paint(lg.stroke, INK)
        a = EASE_WRITE(norm(t, T_STEM))
        if a > 0:
            canvas.drawPath(segment(lg.h_stem, a), p)
        b = EASE_WRITE(norm(t, T_ARCH))
        if b > 0:
            canvas.drawPath(segment(lg.h_arch, b), p)

    def _dots(self, canvas, t):
        lg = self.logo
        r = lg.dot_r
        # Dot under the h: released from the end of the arch, lands with a bounce.
        u = norm(t, T_DOT_A)
        if u > 0:
            s = spring(u)
            y0 = lg.h_leg_end[1] - r * 0.2
            y = y0 + (lg.dot_a[1] - y0) * s
            hop = norm(t, T_HOP)
            y -= r * 0.62 * math.sin(math.pi * hop) * (1 - 0.25 * hop)
            grow = EASE_OUT(clamp(u / 0.35))
            squash = 1 + 0.10 * math.sin(math.pi * clamp((u - 0.22) / 0.2)) if 0.22 < u < 0.42 else 1
            canvas.save()
            canvas.translate(lg.dot_a[0], y)
            canvas.scale(grow * squash, grow / squash)
            canvas.drawCircle(0, 0, r, self.orange)
            canvas.restore()
        # Dot on the i: flicked off the top of the rising stem.
        u = norm(t, T_DOT_B)
        if u > 0:
            s = spring(u, 6.0, 11.5)
            stem_top = lg.letters[I_INDEX].bounds.top()
            y0 = stem_top + r * 0.9
            y = y0 + (lg.dot_b[1] - y0) * s
            grow = EASE_OUT(clamp(u / 0.3))
            canvas.drawCircle(lg.dot_b[0], y, r * grow, self.orange)

    def _letter(self, canvas, letter, t, span):
        p = norm(t, span)
        if p <= 0:
            return
        lg = self.logo
        move = EASE_OUT(clamp(p / 0.9))
        dy = lg.stem * 0.55 * (1 - move)       # each letter rises into place
        dx = -lg.stem * 0.35 * (1 - move)      # and is handed over from the left
        canvas.save()
        canvas.translate(dx, dy)
        if p >= 1:
            canvas.drawPath(letter.outline, self.fill)
            canvas.restore()
            return
        # The glyph itself is always drawn as a vector; only the moving pen
        # front comes from the mask, so edges are identical to the final logo.
        mask = self.masks[letter.char]
        canvas.saveLayer(mask.rect, None)
        canvas.drawPath(letter.outline, self.fill)
        canvas.drawImageRect(mask.image(EASE_WRITE(p)), mask.rect,
                             skia.SamplingOptions(skia.FilterMode.kLinear), self.dst_in)
        canvas.restore()
        canvas.restore()


class PenMask:
    """Where the pen has been, for one letter.

    Every pixel of the letter is tied to the stroke it belongs to and to the
    distance along that stroke at which a round pen tip, as wide as the stroke
    itself, first touches it. The reveal front is therefore a clean round tip
    that never spills into a neighbouring stroke.
    """

    REACH, BODY, WEB = 1.08, 1.08, 1.25

    def __init__(self, letter, stem, px_per_unit):
        from scipy.spatial import cKDTree
        pad = stem * 0.3
        b = letter.bounds
        self.rect = skia.Rect.MakeLTRB(b.left() - pad, b.top() - pad, b.right() + pad, b.bottom() + pad)
        w = max(2, int(math.ceil(self.rect.width() * px_per_unit)))
        h = max(2, int(math.ceil(self.rect.height() * px_per_unit)))
        xs = self.rect.left() + (np.arange(w) + 0.5) * self.rect.width() / w
        ys = self.rect.top() + (np.arange(h) + 0.5) * self.rect.height() / h
        gx, gy = np.meshgrid(xs, ys)
        pts = np.stack([gx.ravel(), gy.ravel()], axis=1)
        tip = stem * 0.5            # pen tip radius
        self.aa = 1.4 / px_per_unit
        self.lengths = letter.lengths
        # Glyph strokes swell a little past the nominal stem width (joins,
        # optical corrections), so the pen is slightly wider than the stem.
        reach = tip * self.REACH
        self.tip = reach
        dist, along = [], []
        for g, length in zip(letter.strokes, letter.lengths):
            pm = skia.PathMeasure(g, False)
            n = max(8, int(length / 1.5))
            s = np.linspace(0, length, n)
            xy = np.array([tuple(pm.getPosTan(float(v))[0]) for v in s])
            d, idx = cKDTree(xy).query(pts)
            dist.append(d)
            along.append(s[idx])
        dist, along = np.array(dist), np.array(along)
        owner = dist.argmin(axis=0)
        # Joins between strokes lie outside every stroke body. They arrive
        # with the later stroke, the one that makes the join.
        web = dist.min(axis=0) > tip * self.BODY
        for i in range(len(letter.strokes)):
            owner = np.where(web & (dist[i] <= tip * self.WEB), i, owner)
        self.first = []
        for i in range(len(letter.strokes)):
            d = dist[i]
            touch = along[i] - np.sqrt(np.clip(reach * reach - d * d, 0, None))
            # A pixel is drawn by the stroke whose centre line is nearest, and
            # also by any stroke whose own body (tip radius) passes over it.
            mine = (d <= tip * self.BODY) | (owner == i)
            self.owner = owner.reshape(h, w)
            self.first.append(np.where(mine, touch, np.inf).reshape(h, w).astype(np.float32))
        total = sum(letter.lengths)
        self.spans, acc = [], 0.0
        for length in letter.lengths:
            a, b2 = acc / total, (acc + length) / total
            acc += length
            self.spans.append((a * 0.93, b2 * 0.93 + 0.07))

    def image(self, prog):
        alpha = None
        for first, length, (s, e) in zip(self.first, self.lengths, self.spans):
            local = clamp((prog - s) / (e - s))
            if local <= 0:
                continue
            front = -self.tip + local * (length + self.tip + self.aa)
            a = np.clip((front - first) / self.aa + 0.5, 0, 1)
            alpha = a if alpha is None else np.maximum(alpha, a)
        if alpha is None:
            alpha = np.zeros_like(self.first[0])
        arr = np.ascontiguousarray((alpha * 255).astype(np.uint8))
        self._keep = arr
        return skia.Image.fromarray(arr, colorType=skia.kAlpha_8_ColorType)


def frame_array(rv, surface, t):
    rv.draw(surface.getCanvas(), t)
    return surface.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--size", default="3840x2160")
    ap.add_argument("--fps", type=int, default=60)
    ap.add_argument("--out")
    ap.add_argument("--sheet", help="write a contact sheet PNG instead of a video")
    ap.add_argument("--times", help="comma separated times for the contact sheet")
    ap.add_argument("--still", help="write the final frame as PNG")
    ap.add_argument("--cues", help="write the timing cues as JSON")
    ap.add_argument("--crf", type=int, default=14)
    a = ap.parse_args()
    w, h = (int(v) for v in a.size.split("x"))
    rv = Reveal(w, h)
    surface = skia.Surface(w, h)

    if a.cues:
        Path(a.cues).write_text(json.dumps(rv.cues(), indent=2), encoding="utf-8")
    if a.still:
        from PIL import Image
        Image.fromarray(frame_array(rv, surface, DUR)[:, :, :3]).save(a.still)
    if a.sheet:
        from PIL import Image
        times = [float(x) for x in a.times.split(",")] if a.times else [i * DUR / 23 for i in range(24)]
        cols = 4
        rows = math.ceil(len(times) / cols)
        sheet = Image.new("RGB", (w * cols, h * rows), "white")
        for i, t in enumerate(times):
            im = Image.fromarray(frame_array(rv, surface, t)[:, :, :3].copy())
            sheet.paste(im, ((i % cols) * w, (i // cols) * h))
        sheet.save(a.sheet)
    if a.out:
        n = round(DUR * a.fps)
        cmd = [FFMPEG, "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgba",
               "-s", f"{w}x{h}", "-r", str(a.fps), "-i", "-", "-an",
               "-c:v", "libx264", "-preset", "slow", "-crf", str(a.crf), "-pix_fmt", "yuv420p",
               "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
               "-vf", "scale=out_color_matrix=bt709:out_range=tv",
               "-movflags", "+faststart", a.out]
        proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        for i in range(n):
            proc.stdin.write(np.ascontiguousarray(frame_array(rv, surface, i / a.fps)).tobytes())
        proc.stdin.close()
        if proc.wait() != 0:
            sys.exit("ffmpeg failed")
        print("wrote", a.out, n, "frames")


if __name__ == "__main__":
    main()
