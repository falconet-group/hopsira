"""Geometry of the one-word Hopsira logo: the custom h is the first letter,
followed by "opsıra" set in Manrope (real font outlines), with the two
orange dots. Everything is in font units at size 1000, baseline y = 0,
y grows downward, x = 0 at the left edge of the h stem.
"""
from pathlib import Path

import skia
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
FONT_VAR = ROOT / "brand" / "fonts" / "Manrope[wght].ttf"
FONT_STATIC = ROOT / "brand" / "fonts" / "Manrope-770.ttf"

SIZE = 1000.0
WEIGHT = 770          # stem 132 units, the same as the custom h stroke
TRACK = -0.035 * SIZE  # tight tracking, measured from the reference board

INK = 0xFF111111
ORANGE = 0xFFFF5A20
PAPER = 0xFFF7F6F2

# Custom h, traced from the approved symbol (viewBox 799 x 1052).
H_BOX = (799.0, 1052.0)
H_STROKE = 193.0
H_STEM = ((97.5, 97.5), (97.5, 954.5))
H_ARCH = dict(cx=396.5, cy=598.0, rx=299.0, ry=247.5, leg_x=695.5, leg_end=665.5)
H_DOT = (692.5, 939.5, 109.0)


def typeface():
    if not FONT_STATIC.exists():
        tt = TTFont(FONT_VAR)
        instancer.instantiateVariableFont(tt, {"wght": WEIGHT}).save(FONT_STATIC)
    return skia.Typeface.MakeFromFile(str(FONT_STATIC))


def spline(points):
    """Smooth open curve through points (Catmull-Rom as cubic Beziers)."""
    p = skia.Path()
    p.moveTo(*points[0])
    n = len(points)
    for i in range(n - 1):
        p0 = points[max(i - 1, 0)]
        p1, p2 = points[i], points[i + 1]
        p3 = points[min(i + 2, n - 1)]
        c1 = (p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6)
        c2 = (p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6)
        p.cubicTo(*c1, *c2, *p2)
    return p


def line(a, b):
    p = skia.Path()
    p.moveTo(*a)
    p.lineTo(*b)
    return p


def oval(l, t, r, b, start, sweep):
    p = skia.Path()
    p.arcTo(skia.Rect.MakeLTRB(l, t, r, b), start, sweep / 2, True)
    p.arcTo(skia.Rect.MakeLTRB(l, t, r, b), start + sweep / 2, sweep / 2, False)
    return p


class Letter:
    def __init__(self, char, outline, strokes, mask_widths):
        self.char = char
        self.outline = outline      # filled glyph path, final shape
        self.strokes = strokes      # guide paths in writing order
        self.mask_widths = mask_widths  # one reveal-brush width per stroke
        self.bounds = outline.getBounds()
        self.lengths = [skia.PathMeasure(s, False).getLength() for s in strokes]
        self.start = skia.PathMeasure(strokes[0], False).getPosTan(0)[0]


class Logo:
    def __init__(self):
        tf = typeface()
        font = skia.Font(tf, SIZE)
        font.setHinting(skia.FontHinting.kNone)
        font.setSubpixel(True)
        self.font = font

        def glyph(ch):
            gid = font.unicharToGlyph(ord(ch))
            return font.getPath(gid), font.getWidths([gid])[0]

        h_path, h_adv = glyph("h")
        hb = h_path.getBounds()
        self.asc = -hb.top()
        self.k = k = self.asc / H_BOX[1]
        self.stroke = H_STROKE * k

        def hx(x, y):
            return (x * k, (y - H_BOX[1]) * k)

        a = H_ARCH
        self.h_stem = line(hx(*H_STEM[0]), hx(*H_STEM[1]))
        arch = skia.Path()
        l, t = hx(a["cx"] - a["rx"], a["cy"] - a["ry"])
        r, b = hx(a["cx"] + a["rx"], a["cy"] + a["ry"])
        arch.arcTo(skia.Rect.MakeLTRB(l, t, r, b), 180, 180, True)
        arch.lineTo(*hx(a["leg_x"], a["leg_end"]))
        self.h_arch = arch
        self.h_branch = hx(H_STEM[0][0], a["cy"])
        self.h_top = hx(*H_STEM[0])
        self.h_bottom = hx(*H_STEM[1])
        self.h_leg_end = hx(a["leg_x"], a["leg_end"])
        self.dot_r = H_DOT[2] * k
        self.dot_a = hx(H_DOT[0], H_DOT[1])
        h_right = (a["leg_x"] + H_STROKE / 2) * k

        st = glyph("ı")[0].getBounds().width()   # stem width
        self.stem = st
        x = h_right + (h_adv - hb.right()) + TRACK + 12   # a touch of air for the dot
        self.letters = []
        for ch in "opsıra":
            path, adv = glyph(ch)
            out = skia.Path()
            m = skia.Matrix()
            m.setTranslate(x, 0)
            path.transform(m, out)
            self.letters.append(self._letter(ch, out, st))
            x += adv + TRACK

        ib = self.letters[3].bounds
        # Round orange i-dot: same size as the dot under the h, floating a
        # little above the ascender line as on the reference board.
        self.dot_b = (ib.centerX(), -self.asc * 1.045)

        left = 0.0
        right = self.letters[-1].bounds.right()
        top = self.dot_b[1] - self.dot_r
        bottom = self.letters[1].bounds.bottom()
        self.bounds = skia.Rect.MakeLTRB(left, top, right, bottom)

    def _letter(self, ch, out, st):
        b = out.getBounds()
        L, T, W, H = b.left(), b.top(), b.width(), b.height()
        P = lambda u, v: (L + u * W, T + v * H)
        h = st / 2
        if ch == "o":
            strokes = [oval(L + h, T + h * 0.9, L + W - h, T + H - h * 0.9, -90, -360)]
            width = [st * 1.75]
        elif ch == "p":
            xh_bottom = 0.0  # baseline
            strokes = [
                line((L + h, T + h * 0.2), (L + h, T + H)),
                oval(L + h * 1.1, T + h * 0.9, L + W - h, xh_bottom + 15 - h * 0.9, 180, 360),
            ]
            width = [st * 1.12, st * 1.75]
        elif ch == "s":
            strokes = [spline([P(0.90, 0.30), P(0.74, 0.13), P(0.50, 0.085), P(0.25, 0.14), P(0.135, 0.29),
                               P(0.26, 0.43), P(0.52, 0.50), P(0.76, 0.565), P(0.875, 0.71),
                               P(0.76, 0.865), P(0.50, 0.915), P(0.24, 0.86), P(0.085, 0.69)])]
            width = [st * 1.42]
        elif ch == "ı":
            strokes = [line((L + W / 2, T + H), (L + W / 2, T))]   # rises to meet the dot
            width = [st * 1.6]
        elif ch == "r":
            strokes = [
                line((L + h, T), (L + h, T + H)),
                spline([(L + h, T + H * 0.40), (L + h + W * 0.12, T + H * 0.24), P(0.62, 0.095), P(1.02, 0.10)]),
            ]
            width = [st * 1.12, st * 1.9]
        elif ch == "a":
            xs = L + W * 0.8575     # measured centre of the stem
            strokes = [
                # top arc, then straight down the stem
                spline([P(0.09, 0.31), P(0.27, 0.15), P(0.50, 0.09), P(0.72, 0.15), (xs, T + H * 0.36),
                        (xs, T + H * 0.50), (xs, T + H * 0.75), (xs, T + H * 1.02)]),
                # bowl: leaves the stem, loops round and returns into it
                spline([(xs, T + H * 0.455), P(0.52, 0.50), P(0.24, 0.57), P(0.115, 0.73), P(0.22, 0.89),
                        P(0.46, 0.925), P(0.68, 0.85), (xs, T + H * 0.70)]),
            ]
            width = [st * 1.5, st * 1.5]
        return Letter(ch, out, strokes, width)
