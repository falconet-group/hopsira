# Builds the three 1080 x 1920 cover backgrounds from Higgsfield studio photos (no AI text anywhere):
#   cream  : gen/phone-cream-a.png (made for these covers)
#   orange : social/grid-02/gen/p2b.png (the unused variant of the phone photo behind grid post 2)
#   dark   : the same phone as on cream, cut out and set on the empty backdrop of social/grid-02/gen/p3b.png
# Each phone is scaled to the same size and place, and the photo's own backdrop is extended to fill the frame.
# Writes bg-<name>.png and bg.json (where the phone body sits). Usage: python build_bg.py
import json, pathlib
import numpy as np
from PIL import Image, ImageFilter

here = pathlib.Path(__file__).resolve().parent
grid = (here / '../../../../social/grid-02/gen').resolve()
W, H = 1080, 1920
PH, PTOP, PCX = 720, 905, 540          # phone height, top and centre x on the cover


def body_box(im, thr=60):
    a = np.asarray(im.convert('L')).astype(int)
    m = a < thr
    ys = np.where(m.sum(1) > a.shape[1] * 0.15)[0]
    xs = np.where(m.sum(0) > a.shape[0] * 0.15)[0]
    return xs.min(), ys.min(), xs.max() + 1, ys.max() + 1


def plate(im, box, pad_x=0.35, pad_top=0.06, pad_bot=0.12):
    """The photo's backdrop without the object: the object's rows are bridged from left to right, then blurred."""
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    x0, y0, x1, y1 = box
    w, h = x1 - x0, y1 - y0
    l, r = max(4, int(x0 - w * pad_x)), min(a.shape[1] - 5, int(x1 + w * (pad_x + 0.45)))
    t, b = max(0, int(y0 - h * pad_top)), min(a.shape[0], int(y1 + h * pad_bot))
    lc, rc = a[t:b, l - 4:l].mean(1), a[t:b, r:r + 4].mean(1)
    k = np.linspace(0, 1, r - l)[None, :, None]
    a[t:b, l:r] = lc[:, None, :] * (1 - k) + rc[:, None, :] * k
    return Image.fromarray(a.clip(0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(40))


def extend(layer, x, y):
    """Paste a layer on the cover at (x, y) and continue its edge pixels outwards."""
    a = np.asarray(layer.convert('RGB'))
    lw, lh = layer.size
    ix = np.clip(np.arange(W) - x, 0, lw - 1)
    iy = np.clip(np.arange(H) - y, 0, lh - 1)
    return Image.fromarray(a[iy][:, ix])


def feather(size, px):
    w, h = size
    fx = np.minimum(np.arange(w), np.arange(w)[::-1]) / px
    fy = np.minimum(np.arange(h), np.arange(h)[::-1]) / px
    m = np.clip(np.minimum.outer(fy, fx), 0, 1)
    return Image.fromarray((m * m * (3 - 2 * m) * 255).astype(np.uint8))


def photo_cover(src):
    im = Image.open(src).convert('RGB')
    box = body_box(im)
    s = PH / (box[3] - box[1])
    size = (round(im.width * s), round(im.height * s))
    x = round(PCX - (box[0] + box[2]) / 2 * s)
    y = round(PTOP - box[1] * s)
    under = extend(plate(im, box).resize(size, Image.LANCZOS), x, y).filter(ImageFilter.GaussianBlur(120))
    sharp = im.resize(size, Image.LANCZOS)
    under.paste(sharp, (x, y), feather(size, 130))
    body = [round(box[0] * s + x), PTOP, round((box[2] - box[0]) * s), PH]
    return under, body


def dark_cover(phone_src, back_src):
    back = Image.open(back_src).convert('RGB')
    a = np.asarray(back.convert('L')).astype(int)
    m = a > 90                                                    # the acrylic stand and its white card
    ys, xs = np.where(m.sum(1) > 40)[0], np.where(m.sum(0) > 40)[0]
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    pl = plate(back, box, pad_x=0.12, pad_top=0.05, pad_bot=0.6)    # down to the bottom edge: the stand's reflection goes too
    s = H / back.height
    size = (round(back.width * s), H)
    bg = pl.resize(size, Image.LANCZOS).crop(((size[0] - W) // 2, 0, (size[0] - W) // 2 + W, H)).filter(ImageFilter.GaussianBlur(30))

    im = Image.open(phone_src).convert('RGB')
    pb = body_box(im)
    cut = im.crop(pb)
    g = np.asarray(cut.convert('L')).astype(np.float32)
    mask = Image.fromarray(((g < 95) * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(1.2))
    s2 = PH / cut.height
    size2 = (round(cut.width * s2), PH)
    cut, mask = cut.resize(size2, Image.LANCZOS), mask.resize(size2, Image.LANCZOS)
    x, y = round(PCX - size2[0] / 2), PTOP
    # a soft contact shadow and a faint floor reflection, then a thin rim so the black body reads on the dark backdrop
    sh = Image.new('L', (W, H), 0)
    sh.paste(Image.new('L', (size2[0] + 40, 26), 200), (x - 20, y + PH - 10))
    bg = Image.composite(Image.new('RGB', (W, H), (0, 0, 0)), bg, sh.filter(ImageFilter.GaussianBlur(22)))
    refl = cut.transpose(Image.FLIP_TOP_BOTTOM).filter(ImageFilter.GaussianBlur(6))
    fade = np.linspace(0.16, 0, PH)[:, None] * (np.asarray(mask.transpose(Image.FLIP_TOP_BOTTOM)) / 255)
    bg.paste(refl, (x, y + PH + 4), Image.fromarray((fade * 255).astype(np.uint8)))
    rim = mask.filter(ImageFilter.MaxFilter(5))
    bg.paste(Image.new('RGB', size2, (74, 74, 78)), (x, y), rim)
    bg.paste(cut, (x, y), mask)
    return bg, [x, y, size2[0], PH]


out = {}
for name, make in [('cream', lambda: photo_cover(here / 'gen/phone-cream-a.png')),
                   ('orange', lambda: photo_cover(grid / 'p2b.png')),
                   ('dark', lambda: dark_cover(here / 'gen/phone-cream-a.png', grid / 'p3b.png'))]:
    im, body = make()
    im.save(here / f'bg-{name}.png')
    out[name] = {'body': body, 'top': [int(v) for v in im.getpixel((540, 300))]}
    print(name, out[name])
(here / 'bg.json').write_text(json.dumps(out, indent=1))
