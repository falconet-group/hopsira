"""Shots 4-7: sit down, the phone rings, the three "yok" lines, the logo."""
import math

import skia

from kit import (GREY, H, INK, INOUT, IN, ORANGE, OUT, PAPER, SOFT, W, WHITE, alpha, brush, clamp, dot, dotted,
                 fall, goo, hop, lerp, mask_of, mix, norm, photo, rise, spring, squash, text, tile, tpath)
from shots_a import BTN_CY, CX, R

# ------------------------------------------------------------------ shot 4
REST = (964, 214)                       # where the dot waits beside the headline
MAIN = (540, 1120, 800, 1000)           # latte tile: cx, cy, w, h
TL = (196, 650, 300, 375)               # stand tile
TR = (884, 1600, 300, 375)              # phone tile
CUP = (540, 1250)


def _fit(s, size, max_w, weight=800):
    w = tpath(s, size, weight)[1]
    return size if w <= max_w else size * max_w / w


def _arc(a, b, height):
    p = skia.Path()
    p.moveTo(*a)
    p.quadTo((a[0] + b[0]) / 2, min(a[1], b[1]) - height * 2 + abs(a[1] - b[1]) / 2 * 0, *b)
    return p


L_TOP = (770, MAIN[1] - MAIN[3] / 2 - R + 6)
ARCS = [_arc(REST, L_TOP, 40), _arc(L_TOP, CUP, 120), _arc(CUP, (TR[0], TR[1]), 60)]
HOPS = [(1.50, 1.76), (1.82, 2.06), (2.10, 2.30)]
RING = skia.Path()
RING.addOval(skia.Rect.MakeLTRB(CUP[0] - 236, CUP[1] - 92, CUP[0] + 236, CUP[1] + 118), skia.PathDirection.kCW, 2)


def shot4(c, t):
    c.clear(WHITE)
    # orange frame folds back into the dot
    k = INOUT(norm(t, 0.60, 0.96))
    ccx, ccy = lerp(CX, REST[0], k), lerp(BTN_CY, REST[1], k)
    rad = lerp(1750, R, k)
    size = 430
    if t < 1.0:
        fp = IN(norm(t, 0.76, 0.98))
        pr = spring(norm(t, 0.03, 0.42), 5.0, 8.5)
        for inside in (False, True):
            c.save()
            if inside:
                clip = skia.Path()
                clip.addCircle(ccx, ccy, rad)
                c.clipPath(clip, True)
                c.drawPaint(skia.Paint(Color=ORANGE))
            if fp > 0:
                fall(c, "Otur.", CX, 1090, size, fp, color=WHITE if inside else INK, align="c")
            else:
                rise(c, "Otur.", CX, 1090, size, pr, color=WHITE if inside else INK, align="c")
            c.restore()
    # tiles
    zoom = INOUT(norm(t, 2.26, 2.50))
    if t >= 0.96:
        p = OUT(norm(t, 0.96, 1.56))
        w = lerp(230, MAIN[2], p) * (1 - 0.06 * zoom)
        tile(c, "p1b.png", MAIN[0] - 180 * zoom, lerp(1010, MAIN[1], p), w, w * 1.25, tilt=lerp(58, 0, p),
             a=norm(t, 0.96, 1.04), radius=48)
    if t >= 1.20:
        p = OUT(norm(t, 1.20, 1.64))
        tile(c, "stand_card.png", lerp(-230, TL[0], p) - 300 * zoom, TL[1], TL[2], TL[3], rot=lerp(-18, -6, p), radius=36)
    s1 = _fit("telefonun seni çağırsın.", 80, 690)
    rise(c, "Sen otur,", 84, 240, 104, OUT(norm(t, 1.00, 1.30)))
    rise(c, "telefonun seni çağırsın.", 84, 240 + s1 * 1.22, s1, OUT(norm(t, 1.08, 1.38)), color=GREY, weight=700)
    # painted on top: the hop trail and a ring round the cup
    for path, (a, b) in zip(ARCS, HOPS):
        dotted(c, path, SOFT(norm(t, a, b)), r=9, gap=44)
    brush(c, RING, INOUT(norm(t, 1.98, 2.28)), width=15)
    if t >= 1.30:
        p = OUT(norm(t, 1.30, 1.74))
        zw, zh = lerp(TR[2], 1536, zoom), lerp(TR[3], 1920, zoom)
        tile(c, "p2a.png", lerp(lerp(1310, TR[0], p), CX, zoom), lerp(TR[1], H / 2, zoom), zw, zh,
             rot=lerp(16, 5, p) * (1 - zoom), radius=36 * (1 - zoom))
    # the dot
    if t < 0.96 or zoom > 0.5:
        return
    x, y, land = ccx, ccy, None
    for i, (a, b) in enumerate(HOPS):
        if t >= a:
            pm = skia.PathMeasure(ARCS[i], False)
            pos = pm.getPosTan(pm.getLength() * SOFT(norm(t, a, b)))[0]
            x, y = pos.x(), pos.y()
            land = b
    sx, sy = squash(norm(t - land, 0, 0.26), 0.26) if land and t >= land else (1, 1)
    dot(c, x, y + (1 - sy) * R, R * (1 - zoom * 2), sx=sx, sy=sy)


# ------------------------------------------------------------------ shot 5
PH = (908.5, 1378.0)                    # phone centre in the photo
PH_SCREEN = (592, 693, 1225, 2063)      # screen rect in the photo
K0 = 1920 / 2272
PH_C = (CX, PH[1] * K0)                 # phone centre on the canvas
BUZZ = (0.50, 1.36)
UI_42 = (CX, (PH_SCREEN[1] + 560 * 1.6835) * K0)


def _ui(c, t):
    f = lambda s, x, y, size, col, w=700, al="l", a=1.0: text(c, s, x, y, size, color=col, weight=w, align=al, a=a)
    wake = OUT(norm(t, 0.0, 0.28))
    f("Cumartesi, 19 Aralık", 188, 93, 19, WHITE, 600, "c", 0.78 * wake)
    f("14:32", 188, 178, 92, WHITE, 700, "c", wake)
    c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(123, 797, 130, 5), 3, 3), skia.Paint(AntiAlias=True, Color=alpha(WHITE, 0.85 * wake)))
    if t >= 0.50:
        p = spring(norm(t, 0.50, 0.95), 5.5, 9.5)
        c.save()
        c.translate(0, (1 - p) * -170)
        a = norm(t, 0.50, 0.60)
        c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(14, 250, 348, 116), 26, 26), skia.Paint(AntiAlias=True, Color=alpha(PAPER, 0.97 * a)))
        c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(32, 266, 30, 30), 8, 8), skia.Paint(AntiAlias=True, Color=alpha(ORANGE, a)))
        st = skia.Paint(AntiAlias=True, Color=alpha(WHITE, a), Style=skia.Paint.kStroke_Style, StrokeWidth=2.8, StrokeCap=skia.Paint.kRound_Cap)
        hp = skia.Path()
        hp.moveTo(41.5, 272.5)
        hp.lineTo(41.5, 289.5)
        hp.moveTo(41.5, 281)
        hp.cubicTo(41.5, 275.5, 50, 275.5, 50, 281)
        hp.lineTo(50, 282.5)
        c.drawPath(hp, st)
        c.drawCircle(51, 288.5, 2.0, skia.Paint(AntiAlias=True, Color=alpha(WHITE, a)))
        f("HOPSIRA", 71, 286.5, 15, GREY, 700, "l", a)
        f("şimdi", 344, 286.5, 15, GREY, 600, "r", a)
        f("Siparişin hazır!", 32, 322, 23, INK, 800, "l", a)
        f("#42 · Tezgâha gelebilirsin.", 32, 348, 18, 0xFF3A3A37, 600, "l", a)
        c.restore()
    if t >= 0.64:
        k = spring(norm(t, 0.64, 1.08), 4.6, 10.5)
        c.save()
        c.translate(188, 560)
        c.scale(0.55 + 0.45 * k, 0.55 + 0.45 * k)
        text(c, "#42", 0, 52, 150, color=ORANGE, align="c", track=-0.05)
        c.restore()


def _buzz(t):
    ang = 0.0
    for t0 in BUZZ:
        d = t - t0
        if 0 <= d < 0.7:
            ang += 1.9 * math.sin(2 * math.pi * 12.5 * d) * math.exp(-4.2 * d)
    return ang


def shot5(c, t):
    c.clear(ORANGE)
    z = K0 * (1 + 0.05 * SOFT(norm(t, 0, 2.9)))
    c.save()
    c.translate(*PH_C)
    c.rotate(_buzz(t))
    c.scale(z, z)
    c.translate(-PH[0], -PH[1])
    c.drawImage(photo("p2a.png"), 0, 0, skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear))
    c.translate(PH_SCREEN[0], PH_SCREEN[1])
    c.scale(1.6835, 1.6835)
    _ui(c, t)
    c.restore()
    # painted ring waves either side of the phone
    for t0 in BUZZ:
        for i in range(3):
            p = OUT(norm(t, t0 + 0.05 * i, t0 + 0.34 + 0.05 * i))
            a = 1 - norm(t, t0 + 0.42 + 0.05 * i, t0 + 0.72 + 0.05 * i)
            if p <= 0 or a <= 0:
                continue
            rad = 395 + i * 62
            for side in (0, 180):
                arc = skia.Path()
                arc.addArc(skia.Rect.MakeLTRB(PH_C[0] - rad, PH_C[1] - rad, PH_C[0] + rad, PH_C[1] + rad), side - 21 * p, 42 * p)
                c.drawPath(arc, skia.Paint(AntiAlias=True, Color=alpha(WHITE, a), Style=skia.Paint.kStroke_Style,
                                           StrokeWidth=17 - 3 * i, StrokeCap=skia.Paint.kRound_Cap))
    rise(c, "Hop!", 80, 318, 262, OUT(norm(t, 0.54, 0.84)), color=WHITE)
    rise(c, "Sıran geldi.", 84, 468, 134, OUT(norm(t, 0.70, 1.00)), color=INK)
    # wipe to white out of the number on the screen
    wp = INOUT(norm(t, 2.44, 2.90))
    if wp > 0:
        c.drawCircle(UI_42[0], UI_42[1], lerp(0, 1650, wp), skia.Paint(AntiAlias=True, Color=WHITE))
        dot(c, UI_42[0], UI_42[1], R * OUT(norm(t, 2.50, 2.80)))


# ------------------------------------------------------------------ shot 6
WORDS = ["Uygulama", "Cihaz", "Bekleme"]
SWAP = [0.50, 0.92]
WY, YY, WS = 930, 1124, 184
WBOX = (0, 700, W, 1010)
PERCH = (CX, 716)
_wm = {}


def _wmask(i):
    if i not in _wm:
        _wm[i] = mask_of(lambda cv: text(cv, WORDS[i], CX, WY, WS, align="c", color=0xFF000000), WBOX)
    return _wm[i]


def shot6(c, t):
    bg = mix(WHITE, PAPER, norm(t, 1.24, 1.45))
    c.clear(bg)
    out = IN(norm(t, 1.24, 1.44))
    i, mp = 0, 0.0
    for k, s in enumerate(SWAP):
        if t >= s - 0.10:
            i, mp = k, INOUT(norm(t, s - 0.10, s + 0.10))
    if out > 0:
        fall(c, WORDS[2], CX, WY, WS, out, align="c")
    elif t < SWAP[0] - 0.10:
        rise(c, WORDS[0], CX, WY, WS, OUT(norm(t, 0.02, 0.30)), align="c")
    elif mp >= 1:
        text(c, WORDS[i + 1], CX, WY, WS, align="c")
    else:
        goo(c, f"w{i}", _wmask(i), _wmask(i + 1), mp, WBOX, INK, sigma=20)
    bump = 0.0
    for s in SWAP:
        bump += 0.07 * math.sin(math.pi * norm(t, s + 0.06, s + 0.26))
    c.save()
    c.translate(CX, YY)
    c.scale(1 + bump, 1 + bump)
    c.translate(-CX, -YY)
    if out > 0:
        fall(c, "yok", CX, YY, WS, IN(norm(t, 1.28, 1.45)), color=ORANGE, align="c")
    else:
        rise(c, "yok", CX, YY, WS, OUT(norm(t, 0.08, 0.36)), color=ORANGE, align="c")
    c.restore()
    # the dot hops on every swap
    if t < 0.26:
        x, y = hop(SOFT(norm(t, 0.0, 0.26)), CX, 1382, PERCH[0], PERCH[1], 90)
        land = 0.26
    else:
        x, y, land = PERCH[0], PERCH[1], 0.26
        for s in SWAP:
            if t >= s - 0.12:
                p = norm(t, s - 0.12, s + 0.10)
                y = PERCH[1] - 150 * 4 * p * (1 - p)
                land = s + 0.10 if p >= 1 else None
    sx, sy = squash(norm(t - land, 0, 0.26), 0.28) if land is not None and t >= land else (1, 1)
    dot(c, x, y + (1 - sy) * R - out * 60, R * (1 - out), sx=sx, sy=sy)


# ------------------------------------------------------------------ shot 7
_rv = None
REVEAL_SPEED = 1.5


def shot7(c, t):
    global _rv
    if _rv is None:
        import render_reveal
        _rv = render_reveal.Reveal(W, H)
    _rv.draw(c, min(0.26 + t * REVEAL_SPEED, 6.0))
    rise(c, "çok yakında kafelerde", CX, 1210, 56, OUT(norm(t, 2.50, 2.86)), color=GREY, weight=600, align="c", track=-0.01)
