"""Shared drawing kit for the Hopsira ad: colours, easing, type, morphs, paint."""
import math
import re
import sys
from pathlib import Path

import numpy as np
import skia

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path.insert(0, str(ROOT / "scripts"))

W, H = 1080, 1920
INK, ORANGE, WHITE, PAPER = 0xFF111111, 0xFFFF5A20, 0xFFFFFFFF, 0xFFF7F6F2
STONE, GREY = 0xFFE9E6DF, 0xFF6B6B66


def clamp(x, a=0.0, b=1.0):
    return a if x < a else b if x > b else x


def norm(t, a, b):
    return clamp((t - a) / (b - a))


def lerp(a, b, p):
    return a + (b - a) * p


def bezier(x1, y1, x2, y2):
    def f(x):
        if x <= 0:
            return 0.0
        if x >= 1:
            return 1.0
        lo, hi = 0.0, 1.0
        for _ in range(28):
            m = (lo + hi) / 2
            if 3 * (1 - m) ** 2 * m * x1 + 3 * (1 - m) * m * m * x2 + m ** 3 < x:
                lo = m
            else:
                hi = m
        m = (lo + hi) / 2
        return 3 * (1 - m) ** 2 * m * y1 + 3 * (1 - m) * m * m * y2 + m ** 3
    return f


OUT = bezier(0.16, 1.0, 0.3, 1.0)       # fast arrival, long settle
INOUT = bezier(0.76, 0.0, 0.24, 1.0)    # hard cut feel, still smooth
IN = bezier(0.7, 0.0, 0.84, 0.0)
SOFT = bezier(0.33, 0.0, 0.2, 1.0)


def spring(p, damping=6.0, freq=11.0):
    if p <= 0:
        return 0.0
    if p >= 1:
        return 1.0
    return 1 - math.exp(-damping * p) * math.cos(freq * p)


def mix(c1, c2, p):
    p = clamp(p)
    out = 0
    for sh in (24, 16, 8, 0):
        a, b = (c1 >> sh) & 255, (c2 >> sh) & 255
        out |= int(round(a + (b - a) * p)) << sh
    return out


def alpha(color, a):
    return (color & 0x00FFFFFF) | (int(round(clamp(a) * 255)) << 24)


# ---------------------------------------------------------------- type
_faces = {}


def face(weight):
    if weight not in _faces:
        cache = HERE / "_fonts"
        cache.mkdir(exist_ok=True)
        f = cache / f"Manrope-{weight}.ttf"
        if not f.exists():
            from fontTools.ttLib import TTFont
            from fontTools.varLib import instancer
            vf = TTFont(str(ROOT / "brand" / "fonts" / "Manrope[wght].ttf"))
            instancer.instantiateVariableFont(vf, {"wght": weight}).save(str(f))
        _faces[weight] = skia.Typeface.MakeFromFile(str(f))
    return _faces[weight]


_tp = {}


def tpath(text, size, weight=800, track=-0.03):
    """Text as one path, baseline at y=0, starting at x=0. Returns (path, width)."""
    key = (text, size, weight, track)
    if key not in _tp:
        font = skia.Font(face(weight), size)
        font.setSubpixel(True)
        font.setLinearMetrics(True)
        glyphs = font.textToGlyphs(text)
        widths = font.getWidths(glyphs)
        path, x = skia.Path(), 0.0
        for g, w in zip(glyphs, widths):
            gp = font.getPath(g)
            if gp is not None:
                path.addPath(gp, x, 0)
            x += w + track * size
        _tp[key] = (path, x - track * size)
    return _tp[key]


def text(c, s, x, y, size, color=INK, weight=800, align="l", track=-0.03, a=1.0):
    path, w = tpath(s, size, weight, track)
    if align == "c":
        x -= w / 2
    elif align == "r":
        x -= w
    c.save()
    c.translate(x, y)
    c.drawPath(path, skia.Paint(AntiAlias=True, Color=alpha(color, a)))
    c.restore()
    return w


def rise(c, s, x, y, size, p, color=INK, weight=800, align="l", track=-0.03, down=False):
    """Line slides up out of its own baseline mask. p 0..1 (already eased)."""
    if p <= 0:
        return
    path, w = tpath(s, size, weight, track)
    x0 = x - (w / 2 if align == "c" else w if align == "r" else 0)
    c.save()
    c.clipRect(skia.Rect.MakeLTRB(x0 - size, y - size * 1.05, x0 + w + size, y + size * 0.32))
    dy = (1 - p) * size * 1.25 * (-1 if down else 1)
    c.translate(x0, y + dy)
    c.drawPath(path, skia.Paint(AntiAlias=True, Color=color))
    c.restore()


def fall(c, s, x, y, size, p, color=INK, weight=800, align="l", track=-0.03):
    """Exit: line drops up and out through the top of its mask. p 0..1."""
    if p >= 1:
        return
    path, w = tpath(s, size, weight, track)
    x0 = x - (w / 2 if align == "c" else w if align == "r" else 0)
    c.save()
    c.clipRect(skia.Rect.MakeLTRB(x0 - size, y - size * 1.05, x0 + w + size, y + size * 0.32))
    c.translate(x0, y - p * size * 1.3)
    c.drawPath(path, skia.Paint(AntiAlias=True, Color=color))
    c.restore()


# ---------------------------------------------------------------- shapes
def dot(c, x, y, r, color=ORANGE, sx=1.0, sy=1.0):
    if r <= 0:
        return
    c.save()
    c.translate(x, y)
    c.scale(sx, sy)
    c.drawCircle(0, 0, r, skia.Paint(AntiAlias=True, Color=color))
    c.restore()


def hop(p, x0, y0, x1, y1, height):
    """Point on a hop arc from (x0,y0) to (x1,y1); height is the apex lift."""
    p = clamp(p)
    return lerp(x0, x1, p), lerp(y0, y1, p) - height * 4 * p * (1 - p)


def squash(p, amount=0.32):
    """Squash factors (sx, sy) for a landing; p = time since impact, 0..1."""
    if p <= 0 or p >= 1:
        return 1.0, 1.0
    k = amount * math.exp(-5 * p) * math.cos(10 * p)
    return 1 + k, 1 - k


def segment(path, a, b):
    pm = skia.PathMeasure(path, False)
    out = skia.Path()
    length = pm.getLength()
    pm.getSegment(clamp(a) * length, clamp(b) * length, out, True)
    return out


def brush(c, path, p, width=26, color=ORANGE, start=0.0):
    """Painted stroke that draws on; round caps."""
    if p <= 0:
        return
    c.drawPath(segment(path, start, p), skia.Paint(
        AntiAlias=True, Color=color, Style=skia.Paint.kStroke_Style,
        StrokeWidth=width, StrokeCap=skia.Paint.kRound_Cap, StrokeJoin=skia.Paint.kRound_Join))


def dotted(c, path, p, r=9, gap=46, color=ORANGE, fade_tail=False):
    """Dotted trail along a path, appearing up to p."""
    if p <= 0:
        return
    pm = skia.PathMeasure(path, False)
    length = pm.getLength()
    n = int(length // gap)
    for i in range(n + 1):
        d = i * gap
        if d > p * length:
            break
        pos, _ = pm.getPosTan(d)
        k = OUT(norm(p * length - d, 0, gap * 3))
        c.drawCircle(pos.x(), pos.y(), r * k, skia.Paint(AntiAlias=True, Color=color))


# ---------------------------------------------------------------- goo morph
def mask_of(draw, box):
    """Render draw(canvas) into an alpha array covering box (l, t, r, b)."""
    l, t, r, b = [int(v) for v in box]
    surf = skia.Surface(r - l, b - t)
    cv = surf.getCanvas()
    cv.clear(0)
    cv.translate(-l, -t)
    draw(cv)
    return surf.makeImageSnapshot().toarray(colorType=skia.kRGBA_8888_ColorType)[:, :, 3].astype(np.float32) / 255.0


_blur_cache = {}


def goo(c, key, mask_a, mask_b, p, box, color, sigma=26.0):
    """Liquid morph between two alpha masks of the same box. p 0..1."""
    from scipy.ndimage import gaussian_filter
    p = clamp(p)
    s = max(0.6, sigma * math.sin(math.pi * p) ** 0.8)
    sq = round(s / 1.5) * 1.5 if s > 1.5 else 0.6
    ck = (key, sq)
    if ck not in _blur_cache:
        if len(_blur_cache) > 80:
            _blur_cache.clear()
        _blur_cache[ck] = (gaussian_filter(mask_a, sq), gaussian_filter(mask_b, sq))
    ba, bb = _blur_cache[ck]
    m = ba * (1 - p) + bb * p
    edge = min(0.2, 0.5 / max(1.0, sq * 0.55))
    a = np.clip((m - 0.5) / (2 * edge) * 1.0 + 0.5, 0, 1)
    arr = np.ascontiguousarray((a * 255).astype(np.uint8))
    img = skia.Image.fromarray(arr, colorType=skia.kAlpha_8_ColorType)
    paint = skia.Paint(AntiAlias=True, Color=color)
    c.drawImage(img, box[0], box[1], skia.SamplingOptions(skia.FilterMode.kLinear), paint)


# ---------------------------------------------------------------- photos
_imgs = {}


def photo(name):
    if name not in _imgs:
        _imgs[name] = skia.Image.open(str(HERE / "assets" / name))
    return _imgs[name]


def tile(c, name, cx, cy, w, h, radius=44, src=None, rot=0.0, tilt=0.0, a=1.0, zoom=1.0, focus=(0.5, 0.5)):
    """Rounded photo tile centred at (cx, cy). tilt = rotateY in degrees (3D)."""
    img = photo(name)
    iw, ih = img.width(), img.height()
    if src is None:
        ar = w / h
        sw = min(iw, ih * ar) / zoom
        sh = sw / ar
        sx = clamp(focus[0] * iw - sw / 2, 0, iw - sw)
        sy = clamp(focus[1] * ih - sh / 2, 0, ih - sh)
        src = skia.Rect.MakeXYWH(sx, sy, sw, sh)
    c.save()
    c.translate(cx, cy)
    if tilt:
        m = skia.M44()
        m.setRC(3, 2, -1 / 1800.0)
        c.concat(m)
        c.concat(skia.M44.Rotate(skia.V3(0, 1, 0), math.radians(tilt)))
    if rot:
        c.rotate(rot)
    dst = skia.Rect.MakeXYWH(-w / 2, -h / 2, w, h)
    c.clipRRect(skia.RRect.MakeRectXY(dst, radius, radius), True)
    paint = skia.Paint(AntiAlias=True, Alphaf=clamp(a))
    c.drawImageRect(img, src, dst, skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear), paint)
    c.restore()


def qr_matrix():
    svg = (HERE / "assets" / "qr.svg").read_text(encoding="utf-8")
    d = re.search(r' d="([^"]+)"', svg).group(1)
    grid = np.zeros((29, 29), bool)
    x = y = 0.0
    for cmd, a, b in re.findall(r"([Mmh])\s*(-?[\d.]+)(?:\s+(-?[\d.]+))?", d):
        if cmd == "M":
            x, y = float(a), float(b)
        elif cmd == "m":
            x, y = x + float(a), y + float(b)
        else:
            n = int(float(a))
            grid[int(y), int(x):int(x) + n] = True
            x += n
    return grid
