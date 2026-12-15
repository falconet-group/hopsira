"""Fit the symbol to three primitives (stem, arch, dot), write it as SVG,
and report how closely the vector overlaps the raster master (IoU).

Run from the repo root:  python scripts/trace_mark_svg.py
"""
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
LOGO = ROOT / "brand" / "logo"
INK, ORANGE = "#111111", "#FF5A20"


def runs(mask, y):
    """Black runs (x0, x1) along row y."""
    px, out, start = mask.load(), [], None
    for x in range(mask.width):
        on = px[x, y] > 127
        if on and start is None:
            start = x
        if not on and start is not None:
            out.append((start, x)); start = None
    if start is not None:
        out.append((start, mask.width))
    return out


def measure():
    im = Image.open(LOGO / "hopsira-mark-color.png")
    r, g, b, a = im.split()
    orange = ImageChops.multiply(a, ImageChops.subtract(r, b).point(lambda v: 255 if v > 90 else 0))
    black = ImageChops.subtract(a, orange)
    W, H = im.size
    ob = orange.point(lambda v: 255 if v > 127 else 0).getbbox()
    dot_r = ((ob[2] - ob[0]) + (ob[3] - ob[1])) / 4
    dot = ((ob[0] + ob[2]) / 2, (ob[1] + ob[3]) / 2, dot_r)
    bb = black.point(lambda v: 255 if v > 127 else 0).getbbox()
    stem = runs(black, round(H * 0.8))[0]
    w = stem[1] - stem[0]
    sx = (stem[0] + stem[1]) / 2
    lx = bb[2] - w / 2
    col = black.crop((round(lx), 0, round(lx) + 1, H)).point(lambda v: 255 if v > 127 else 0).getbbox()
    arch_top, leg_bottom = col[1], col[3]
    # The arch crown is the highest black pixel right of the stem.
    crown = black.crop((stem[1] + w // 2, 0, W, H)).point(lambda v: 255 if v > 127 else 0).getbbox()[1]
    return dict(W=W, H=H, w=w, sx=sx, top=bb[1], bottom=bb[3], lx=lx, crown=crown,
                leg_end=leg_bottom - w / 2, dot=dot), black, orange


def draw(p, rx, ry, cy, scale=1):
    """Rasterise the primitives the same way the SVG describes them."""
    s = scale
    W, H, w = p["W"] * s, p["H"] * s, p["w"] * s
    black = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(black)
    sx, lx = p["sx"] * s, p["lx"] * s
    d.rounded_rectangle((sx - w / 2, p["top"] * s, sx + w / 2, p["bottom"] * s), w / 2, fill=255)
    cx = lx - rx * s
    box = (cx - rx * s - w / 2, cy * s - ry * s - w / 2, cx + rx * s + w / 2, cy * s + ry * s + w / 2)
    outer = Image.new("L", (W, H), 0)
    do = ImageDraw.Draw(outer)
    do.ellipse(box, fill=255)
    do.ellipse((box[0] + w, box[1] + w, box[2] - w, box[3] - w), fill=0)
    do.rectangle((0, cy * s, W, H), fill=0)             # keep the upper half only
    do.rectangle((0, 0, sx, H), fill=0)                 # nothing left of the stem
    black = ImageChops.lighter(black, outer)
    d = ImageDraw.Draw(black)
    d.rounded_rectangle((lx - w / 2, cy * s - w / 2, lx + w / 2, p["leg_end"] * s + w / 2), w / 2, fill=255)
    orange = Image.new("L", (W, H), 0)
    x, y, r = (v * s for v in p["dot"])
    ImageDraw.Draw(orange).ellipse((x - r, y - r, x + r, y + r), fill=255)
    return black, orange


def iou(a, b):
    a = a.point(lambda v: 255 if v > 127 else 0)
    b = b.point(lambda v: 255 if v > 127 else 0)
    inter = sum(ImageChops.multiply(a, b).histogram()[255:])
    union = sum(ImageChops.lighter(a, b).histogram()[255:])
    return inter / union


def main():
    p, black, orange = measure()
    w = p["w"]
    best = None
    ry0 = None
    for rx in [(p["lx"] - p["sx"]) * f for f in (0.46, 0.48, 0.50, 0.52, 0.54, 0.56, 0.60, 0.65)]:
        for k in range(-6, 14):
            cy = p["leg_end"] - k * w / 20
            ry = cy - p["crown"] - w / 2
            if ry <= 0:
                continue
            b, _ = draw(p, rx, ry, cy)
            score = iou(b, black)
            if best is None or score > best[0]:
                best = (score, rx, ry, cy)
    score, rx, ry, cy = best
    b, o = draw(p, rx, ry, cy)
    total = iou(ImageChops.lighter(b, o), ImageChops.lighter(black, orange))
    print(f"stroke {w}px, arch rx {rx:.1f} ry {ry:.1f}, IoU black {score:.4f}, IoU whole mark {total:.4f}")

    f = lambda v: f"{v:.1f}"
    sx, lx, top, bottom = p["sx"], p["lx"], p["top"], p["bottom"]
    dx, dy, dr = p["dot"]
    # Arch: start on the stem centreline at the ellipse's height there, sweep to the leg.
    cx = lx - rx
    t = max(-1.0, min(1.0, (sx - cx) / rx))
    start_y = cy - ry * (1 - t * t) ** 0.5
    body = (
        f'<path d="M{f(sx)} {f(top + w / 2)}V{f(bottom - w / 2)}'
        f'M{f(sx)} {f(start_y)}A{f(rx)} {f(ry)} 0 0 1 {f(lx)} {f(cy)}V{f(p["leg_end"])}" '
        f'fill="none" stroke="{{ink}}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'
        f'<circle cx="{f(dx)}" cy="{f(dy)}" r="{f(dr)}" fill="{{dot}}"/>'
    )
    head = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {p["W"]} {p["H"]}" role="img" aria-label="Hopsira">'
    for name, ink, dot in (("color", INK, ORANGE), ("reversed", "#FFFFFF", ORANGE),
                           ("mono-black", INK, INK), ("mono-white", "#FFFFFF", "#FFFFFF")):
        (LOGO / f"hopsira-mark-{name}.svg").write_text(head + body.format(ink=ink, dot=dot) + "</svg>\n", encoding="utf-8")
    pad = round(p["H"] * 0.45)
    side = p["H"] + 2 * pad
    icon = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {side} {side}" role="img" aria-label="Hopsira">'
            f'<rect width="{side}" height="{side}" rx="{round(side * 0.225)}" fill="{INK}"/>'
            f'<g transform="translate({(side - p["W"]) / 2:.1f} {pad})">' + body.format(ink="#FFFFFF", dot=ORANGE) + "</g></svg>\n")
    (LOGO / "hopsira-app-icon.svg").write_text(icon, encoding="utf-8")


if __name__ == "__main__":
    main()
