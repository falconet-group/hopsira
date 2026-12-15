"""Export the one-word Hopsira logo (custom h + "opsıra" + two orange dots)
as SVG and PNG. Same geometry as the logo reveal animation.

  python scripts/export_wordmark.py
"""
import sys
from pathlib import Path

import skia
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from hopsira_logo import FONT_STATIC, H_ARCH, H_BOX, H_STEM, Logo  # noqa: E402

OUT = Path(__file__).resolve().parent.parent / "brand" / "logo"
PAD = 0.0
VARIANTS = {
    "color": ("#111111", "#FF5A20", None),
    "reversed": ("#FFFFFF", "#FF5A20", None),
    "mono-black": ("#111111", "#111111", None),
    "mono-white": ("#FFFFFF", "#FFFFFF", None),
}


def svg(lg, ink, dot):
    b = lg.bounds
    half = lg.stroke / 2
    x0, y0 = b.left() - PAD, b.top() - PAD
    w, h = b.width() + 2 * PAD, b.height() + 2 * PAD
    k = lg.k

    def hx(x, y):
        return f"{x * k:.2f} {(y - H_BOX[1]) * k:.2f}"

    a = H_ARCH
    h_d = (f"M{hx(*H_STEM[0])}L{hx(*H_STEM[1])}"
           f"M{hx(H_STEM[0][0], a['cy'])}"
           f"A{a['rx'] * k:.2f} {a['ry'] * k:.2f} 0 0 1 {hx(a['cx'] + a['rx'], a['cy'])}"
           f"L{hx(a['leg_x'], a['leg_end'])}")
    tt = TTFont(FONT_STATIC)
    gs = tt.getGlyphSet()
    cmap = tt.getBestCmap()
    s = 1000 / tt["head"].unitsPerEm
    parts = []
    for letter in lg.letters:
        name = cmap[ord(letter.char)]
        bp = BoundsPen(gs)
        gs[name].draw(bp)
        dx = letter.bounds.left() - bp.bounds[0] * s
        pen = SVGPathPen(gs, lambda v: f"{v:.2f}")
        gs[name].draw(TransformPen(pen, (s, 0, 0, -s, dx, 0)))
        parts.append(pen.getCommands())
    return (
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x0:.2f} {y0 - 0:.2f} {w:.2f} {h:.2f}" role="img" aria-label="hopsira">'
        f'<path d="{h_d}" fill="none" stroke="{ink}" stroke-width="{lg.stroke:.2f}" stroke-linecap="round" stroke-linejoin="round"/>'
        f'<path d="{" ".join(parts)}" fill="{ink}"/>'
        f'<circle cx="{lg.dot_a[0]:.2f}" cy="{lg.dot_a[1]:.2f}" r="{lg.dot_r:.2f}" fill="{dot}"/>'
        f'<circle cx="{lg.dot_b[0]:.2f}" cy="{lg.dot_b[1]:.2f}" r="{lg.dot_r:.2f}" fill="{dot}"/>'
        f"</svg>\n"
    ), half


def png(lg, ink, dot, width, path):
    b = lg.bounds
    sc = width / b.width()
    surf = skia.Surface(width, round(b.height() * sc))
    c = surf.getCanvas()
    c.clear(0x00000000)
    c.scale(sc, sc)
    c.translate(-b.left(), -b.top())
    col = lambda hexs: 0xFF000000 | int(hexs[1:], 16)
    p = skia.Paint(AntiAlias=True, Style=skia.Paint.kStroke_Style, StrokeWidth=lg.stroke,
                   StrokeCap=skia.Paint.kRound_Cap, StrokeJoin=skia.Paint.kRound_Join, Color=col(ink))
    c.drawPath(lg.h_stem, p)
    c.drawPath(lg.h_arch, p)
    fill = skia.Paint(AntiAlias=True, Color=col(ink))
    for letter in lg.letters:
        c.drawPath(letter.outline, fill)
    d = skia.Paint(AntiAlias=True, Color=col(dot))
    c.drawCircle(*lg.dot_a, lg.dot_r, d)
    c.drawCircle(*lg.dot_b, lg.dot_r, d)
    surf.makeImageSnapshot().save(str(path), skia.kPNG)


def main():
    lg = Logo()
    # The h stroke has round caps that reach half a stroke left of x = 0.
    b = lg.bounds
    lg.bounds = skia.Rect.MakeLTRB(b.left(), b.top(), b.right(), b.bottom())
    for name, (ink, dot, _) in VARIANTS.items():
        text, _ = svg(lg, ink, dot)
        (OUT / f"hopsira-logo-{name}.svg").write_text(text, encoding="utf-8")
        png(lg, ink, dot, 4000, OUT / f"hopsira-logo-{name}.png")
        print("wrote hopsira-logo-" + name)


if __name__ == "__main__":
    main()
