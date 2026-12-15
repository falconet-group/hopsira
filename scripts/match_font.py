"""Find which open-licence font and weight best matches the wordmark on the
founders' reference board. Renders "hopsıra" (dotless i, the dot is artwork)
in every candidate and scores overlap with the reference ink.

Usage: python scripts/match_font.py <folder-of-ttf-files>
"""
import sys
from pathlib import Path

import numpy as np
import skia
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
TEXT = "hopsıra"
NORM_H = 160


def reference():
    im = Image.open(ROOT / "brand" / "source" / "reference-board.png").convert("RGB")
    im = im.crop((195, 105, 390, 175))
    a = np.asarray(im).astype(int)
    ink = (a.max(axis=2) < 120)  # black letters only, the orange dot is excluded
    ys, xs = np.where(ink)
    ink = ink[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    return ink


def norm(mask, width):
    im = Image.fromarray((mask * 255).astype("uint8")).resize((width, NORM_H), Image.LANCZOS)
    return np.asarray(im) > 127


def load_typeface(path, wght):
    """Typeface at a given weight. Variable fonts are instanced with fontTools."""
    from fontTools.ttLib import TTFont
    from fontTools.varLib import instancer
    path = Path(path)
    try:
        tt = TTFont(path)
    except Exception:
        return None  # not a font file
    if "fvar" in tt:
        loc = {}
        for ax in tt["fvar"].axes:
            loc[ax.axisTag] = min(max(wght, ax.minValue), ax.maxValue) if ax.axisTag == "wght" else ax.defaultValue
        out = path.parent / "_instances" / f"{path.stem}-{int(loc.get('wght', 0))}.ttf"
        if not out.exists():
            out.parent.mkdir(exist_ok=True)
            instancer.instantiateVariableFont(tt, loc).save(out)
        path = out
    return skia.Typeface.MakeFromFile(str(path))


def render(path, wght):
    tf = load_typeface(path, wght)
    if tf is None:
        return None
    font = skia.Font(tf, 400)
    font.setSubpixel(True)
    font.setHinting(skia.FontHinting.kNone)
    surf = skia.Surface(2600, 800)
    c = surf.getCanvas()
    c.clear(skia.ColorWHITE)
    c.drawString(TEXT, 100, 500, font, skia.Paint(AntiAlias=True, Color=skia.ColorBLACK))
    a = surf.makeImageSnapshot().toarray()[:, :, 0] < 128
    ys, xs = np.where(a)
    if len(ys) == 0:
        return None
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


def main():
    folder = Path(sys.argv[1])
    ref = reference()
    ref_aspect = ref.shape[1] / ref.shape[0]
    width = round(NORM_H * ref_aspect)
    refn = norm(ref, width)
    rows = []
    for f in sorted(folder.glob("*.ttf")):
        variable = "-" not in f.stem
        for w in ((500, 600, 650, 700, 750, 800) if variable else (0,)):
            m = render(f, w)
            if m is None:
                continue
            aspect = m.shape[1] / m.shape[0]
            mn = norm(m, width)
            iou = (mn & refn).sum() / (mn | refn).sum()
            rows.append((iou - abs(aspect - ref_aspect) / ref_aspect * 0.5, iou, aspect, f.stem, w))
    rows.sort(reverse=True)
    print(f"reference aspect {ref_aspect:.3f}")
    for score, iou, aspect, name, w in rows[:14]:
        print(f"{score:.3f}  iou {iou:.3f}  aspect {aspect:.3f}  {name} {w or ''}")


if __name__ == "__main__":
    main()
