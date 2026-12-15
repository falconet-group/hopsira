"""Derive every logo file from the two Higgsfield masters.

Nothing is redrawn by hand: ink coverage is read from the master pixels,
split into the black part and the orange part, and recoloured.

Run from the repo root:  python scripts/build_logo_assets.py
"""
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
LOGO = ROOT / "brand" / "logo"

INK = (17, 17, 17)
ORANGE = (255, 90, 32)
WHITE = (255, 255, 255)
PAPER = (247, 246, 242)
STONE = (233, 230, 223)


def split_inks(path):
    """Return (black_alpha, orange_alpha) coverage masks for a master on white."""
    im = Image.open(path).convert("RGB")
    r, g, b = im.split()
    # Blue falls from ~255 (paper) to ~20-30 for both inks, so it is the coverage.
    bg = b.getextrema()[1]
    # The first few levels are paper noise in the master, so they count as empty.
    noise = 10
    cover = b.point(lambda v: max(0, min(255, round((bg - v - noise) * 255 / (bg - 30 - noise)))))
    # Confident orange: red stays high while blue drops.
    strong = ImageChops.subtract(r, b).point(lambda v: 255 if v > 90 else 0)
    # Grow it a few pixels so the soft edge of the dot is classed orange too.
    grow = max(3, im.width // 400) * 2 + 1
    zone = strong.filter(ImageFilter.MaxFilter(grow))
    orange = ImageChops.multiply(cover, zone)
    black = ImageChops.multiply(cover, ImageChops.invert(zone))
    return black, orange


def bbox_of(*masks):
    box = None
    for m in masks:
        b = m.point(lambda v: 255 if v > 40 else 0).getbbox()
        if b:
            box = b if box is None else (
                min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3]))
    return box


def render(black, orange, main, dot, pad=0.0):
    """Transparent RGBA of the artwork, trimmed, with optional padding ratio."""
    box = bbox_of(black, orange)
    black, orange = black.crop(box), orange.crop(box)
    out = Image.new("RGBA", black.size, (0, 0, 0, 0))
    out = Image.alpha_composite(out, Image.merge("RGBA", (*[Image.new("L", black.size, c) for c in main], black)))
    out = Image.alpha_composite(out, Image.merge("RGBA", (*[Image.new("L", black.size, c) for c in dot], orange)))
    if pad:
        p = round(max(out.size) * pad)
        canvas = Image.new("RGBA", (out.width + 2 * p, out.height + 2 * p), (0, 0, 0, 0))
        canvas.paste(out, (p, p))
        out = canvas
    return out


def on_tile(art, size, fill, radius_ratio, art_ratio, bg=None):
    """Centre the artwork on a rounded tile. bg=None keeps corners transparent."""
    s = size * 4
    tile = Image.new("RGBA", (s, s), (*bg, 255) if bg else (0, 0, 0, 0))
    mask = Image.new("L", (s, s), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, s - 1, s - 1), round(s * radius_ratio), fill=255)
    tile.paste(Image.new("RGBA", (s, s), (*fill, 255)), (0, 0), mask)
    h = round(s * art_ratio)
    w = round(art.width * h / art.height)
    a = art.resize((w, h), Image.LANCZOS)
    tile.alpha_composite(a, ((s - w) // 2, (s - h) // 2))
    return tile.resize((size, size), Image.LANCZOS)


def flat(art, bg, size, art_ratio):
    """Artwork centred on a flat rectangle of the given (w, h)."""
    canvas = Image.new("RGBA", size, (*bg, 255))
    w = round(size[0] * art_ratio)
    h = round(art.height * w / art.width)
    if h > size[1] * 0.7:
        h = round(size[1] * 0.7)
        w = round(art.width * h / art.height)
    canvas.alpha_composite(art.resize((w, h), Image.LANCZOS), ((size[0] - w) // 2, (size[1] - h) // 2))
    return canvas.convert("RGB")


def main():
    mb, mo = split_inks(LOGO / "hopsira-mark-master.png")
    lb, lo = split_inks(LOGO / "hopsira-lockup-master.png")

    variants = {
        "color": (INK, ORANGE),        # black + orange, for light backgrounds
        "reversed": (WHITE, ORANGE),   # white + orange, for dark backgrounds
        "on-orange": (WHITE, WHITE),   # all white, for the orange background
        "mono-black": (INK, INK),
        "mono-white": (WHITE, WHITE),
    }
    marks, lockups = {}, {}
    for name, (main_c, dot_c) in variants.items():
        marks[name] = render(mb, mo, main_c, dot_c)
        lockups[name] = render(lb, lo, main_c, dot_c)
        if name != "mono-white":  # same pixels as on-orange
            marks[name].save(LOGO / f"hopsira-mark-{name}.png")
            lockups[name].save(LOGO / f"hopsira-lockup-{name}.png")

    # Wordmark alone: everything right of the gap after the symbol.
    box = bbox_of(lb, lo)
    both = ImageChops.lighter(lb, lo).crop(box).point(lambda v: 255 if v > 40 else 0)
    width, height = both.size
    filled = [both.crop((x, 0, x + 1, height)).getbbox() is not None for x in range(width)]
    gap_start = filled.index(False)          # first empty column after the symbol
    gap_end = filled.index(True, gap_start)  # first column of the wordmark
    for name in ("color", "reversed"):
        full = lockups[name]
        word = full.crop((gap_end, 0, full.width, full.height))
        word.crop(word.getbbox()).save(LOGO / f"hopsira-wordmark-{name}.png")

    # Stacked lockup (symbol above wordmark), light and dark.
    for name, bg in (("color", None), ("reversed", None)):
        word = Image.open(LOGO / f"hopsira-wordmark-{name}.png")
        mark = marks[name]
        mh = round(word.height * 1.55)
        mw = round(mark.width * mh / mark.height)
        gap = round(word.height * 0.42)
        st = Image.new("RGBA", (max(word.width, mw), mh + gap + word.height), (0, 0, 0, 0))
        st.alpha_composite(mark.resize((mw, mh), Image.LANCZOS), ((st.width - mw) // 2, 0))
        st.alpha_composite(word, ((st.width - word.width) // 2, mh + gap))
        st.save(LOGO / f"hopsira-stacked-{name}.png")

    # App icons and favicons.
    icon_dark = on_tile(marks["reversed"], 1024, INK, 0.225, 0.50)
    icon_orange = on_tile(marks["on-orange"], 1024, ORANGE, 0.225, 0.50)
    icon_light = on_tile(marks["color"], 1024, WHITE, 0.225, 0.50)
    icon_dark.save(LOGO / "hopsira-app-icon-dark-1024.png")
    icon_orange.save(LOGO / "hopsira-app-icon-orange-1024.png")
    icon_light.save(LOGO / "hopsira-app-icon-light-1024.png")
    for s in (512, 192, 180, 64, 48, 32, 16):
        icon_dark.resize((s, s), Image.LANCZOS).save(LOGO / f"hopsira-icon-{s}.png")
    icon_dark.save(LOGO / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])

    # Social avatar (square, full bleed) and ready-made backgrounds.
    on_tile(marks["on-orange"], 1080, ORANGE, 0.0, 0.46).convert("RGB").save(LOGO / "hopsira-avatar-orange-1080.png")
    on_tile(marks["reversed"], 1080, INK, 0.0, 0.46).convert("RGB").save(LOGO / "hopsira-avatar-dark-1080.png")
    flat(lockups["color"], WHITE, (3840, 2160), 0.56).save(LOGO / "hopsira-lockup-on-white-4k.png")
    flat(lockups["reversed"], INK, (3840, 2160), 0.56).save(LOGO / "hopsira-lockup-on-dark-4k.png")
    flat(lockups["on-orange"], ORANGE, (3840, 2160), 0.56).save(LOGO / "hopsira-lockup-on-orange-4k.png")
    flat(lockups["color"], PAPER, (3840, 2160), 0.56).save(LOGO / "hopsira-lockup-on-paper-4k.png")

    for p in sorted(LOGO.glob("hopsira-*.png")):
        print(p.name, Image.open(p).size)


if __name__ == "__main__":
    main()
