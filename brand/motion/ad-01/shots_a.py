"""Shots 1-3: the shouted number, the QR, typing the number."""
import math

import numpy as np
import skia

from kit import (H, INK, INOUT, IN, ORANGE, OUT, SOFT, STONE, W, WHITE, GREY, alpha, brush, clamp, dot,
                 fall, goo, hop, lerp, mask_of, mix, norm, qr_matrix, rise, spring, squash, text, tpath)

CX = W / 2
R = 44                      # the dot

# ------------------------------------------------------------------ shot 1
NUM_Y, NUM_SIZE = 1090, 640
TICKS = [(0.55, "40"), (0.75, "41"), (0.95, "42")]
PERCH_Y = NUM_Y - NUM_SIZE * 0.72 - R - 14
STRIKE = skia.Path()
STRIKE.moveTo(120, 1040)
STRIKE.cubicTo(380, 1000, 640, 800, 960, 720)


def _digits(c, t):
    """Rolling two-digit counter, 39 to 42."""
    slot = tpath("0", NUM_SIZE)[1] - 0.03 * NUM_SIZE
    seq = [(0.10, "39")] + TICKS
    cur, prev, since = "39", None, t - 0.10
    for i, (tt, s) in enumerate(seq):
        if t >= tt:
            cur, prev, since = s, (seq[i - 1][1] if i else None), t - tt
    p = OUT(norm(since, 0, 0.30 if prev is None else 0.18))
    for k in range(2):
        x = CX + (k - 0.5) * slot
        changed = prev is None or prev[k] != cur[k]
        c.save()
        c.clipRect(skia.Rect.MakeLTRB(x - slot / 2 - 20, NUM_Y - NUM_SIZE * 0.8, x + slot / 2 + 20, NUM_Y + NUM_SIZE * 0.06))
        if changed and prev is not None and p < 1:
            text(c, prev[k], x, NUM_Y - p * NUM_SIZE * 0.95, NUM_SIZE, align="c")
        text(c, cur[k], x, NUM_Y + ((1 - p) * NUM_SIZE * 0.95 if changed else 0), NUM_SIZE, align="c")
        c.restore()


def shot1(c, t):
    c.clear(WHITE)
    if t >= 0.10:
        _digits(c, t)
    if t < 1.38:
        rise(c, "numara!", CX, 1300, 170, OUT(norm(t, 0.98, 1.24)), align="c")
    else:
        fall(c, "numara!", CX, 1300, 170, IN(norm(t, 1.38, 1.55)), align="c")
    # the dot: falls in, hops on every tick, then becomes the brush head
    if t < 0.34:
        y = lerp(-80, PERCH_Y, IN(norm(t, 0.0, 0.34)) * 0.35 + norm(t, 0, 0.34) ** 2 * 0.65)
        dot(c, CX, y, R, sy=1 + 0.25 * norm(t, 0.1, 0.34), sx=1 - 0.12 * norm(t, 0.1, 0.34))
    elif t < 1.06:
        x, y, last = CX, PERCH_Y, 0.34
        for tt, _ in TICKS:
            if t >= tt - 0.2:
                p = norm(t, tt - 0.2, tt)
                y = PERCH_Y - 150 * 4 * p * (1 - p)
                if p >= 1:
                    last = tt
        sx, sy = squash(norm(t - last, 0, 0.3))
        dot(c, x, y + (1 - sy) * R, R, sx=sx, sy=sy)
    else:
        pm = skia.PathMeasure(STRIKE, False)
        p_fly = SOFT(norm(t, 1.06, 1.18))
        p_draw = INOUT(norm(t, 1.16, 1.44))
        start = pm.getPosTan(0)[0]
        if p_draw <= 0:
            x, y = hop(p_fly, CX, PERCH_Y, start.x(), start.y(), 120)
        else:
            pos = pm.getPosTan(pm.getLength() * p_draw)[0]
            x, y = pos.x(), pos.y()
        brush(c, STRIKE, p_draw, width=38, start=INOUT(norm(t, 1.40, 1.55)))
        dot(c, x, y, R)


STRIKE_END = (960, 720)

# ------------------------------------------------------------------ shot 2
QR = qr_matrix()
QR_N = QR.shape[0]
QR_SIZE, QR_CY = 720, 1050
MOD = QR_SIZE / QR_N
BOX = (0, 440, W, 1440)
_masks = {}


def _mask(name):
    if name not in _masks:
        if name == "num":
            def d(cv):
                text(cv, "42", CX, NUM_Y, NUM_SIZE, align="c", color=0xFF000000)
        else:
            def d(cv):
                cv.drawCircle(CX, QR_CY, 70, skia.Paint(AntiAlias=True, Color=0xFF000000))
        _masks[name] = mask_of(d, BOX)
    return _masks[name]


_order = None


def _modules():
    global _order
    if _order is None:
        out = []
        rng = np.random.default_rng(7)
        for r in range(QR_N):
            for q in range(QR_N):
                if QR[r, q]:
                    x = CX - QR_SIZE / 2 + (q + 0.5) * MOD
                    y = QR_CY - QR_SIZE / 2 + (r + 0.5) * MOD
                    d = math.hypot(x - CX, y - QR_CY) / (QR_SIZE * 0.71)
                    out.append((x, y, d, float(rng.random())))
        _order = out
    return _order


def _qr(c, t_in, t_out, scan_y=None):
    """t_in / t_out: seconds since the assembly / collapse started (t_out < 0 = not yet)."""
    paint = skia.Paint(AntiAlias=True)
    for x, y, d, j in _modules():
        p = OUT(norm(t_in, d * 0.34 + j * 0.08, d * 0.34 + j * 0.08 + 0.42))
        if t_out > 0:
            p = 1 - IN(norm(t_out, (1 - d) * 0.16 + j * 0.05, (1 - d) * 0.16 + j * 0.05 + 0.24))
        if p <= 0.001:
            continue
        px, py = lerp(CX, x, p), lerp(QR_CY, y, p)
        half = MOD * (0.30 + 0.215 * p)
        col = mix(ORANGE, INK, norm(p, 0.55, 1.0))
        if scan_y is not None and abs(py - scan_y) < 46:
            col = mix(ORANGE, col, abs(py - scan_y) / 46)
        paint.setColor(col)
        rad = half * lerp(1.0, 0.22, norm(p, 0.6, 1.0))
        c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(px - half, py - half, px + half, py + half), rad, rad), paint)


def _brackets(c, p, a=1.0):
    if p <= 0:
        return
    s = QR_SIZE / 2 + 62
    k = lerp(1.14, 1.0, p)
    paint = skia.Paint(AntiAlias=True, Color=alpha(INK, a), Style=skia.Paint.kStroke_Style, StrokeWidth=14,
                       StrokeCap=skia.Paint.kRound_Cap, StrokeJoin=skia.Paint.kRound_Join)
    c.save()
    c.translate(CX, QR_CY)
    c.scale(k, k)
    for sx in (-1, 1):
        for sy in (-1, 1):
            path = skia.Path()
            path.moveTo(sx * s, sy * (s - 110 * p))
            path.lineTo(sx * s, sy * (s - 34))
            path.quadTo(sx * s, sy * s, sx * (s - 34), sy * s)
            path.lineTo(sx * (s - 110 * p), sy * s)
            c.drawPath(path, paint)
    c.restore()


def shot2(c, t):
    c.clear(WHITE)
    HEAD_Y = 400
    if t < 0.46:
        p = INOUT(norm(t, 0.0, 0.46))
        goo(c, "num>dot", _mask("num"), _mask("dot"), p, BOX, mix(INK, ORANGE, norm(p, 0.12, 0.5)), sigma=30)
        x, y = hop(SOFT(norm(t, 0, 0.36)), STRIKE_END[0], STRIKE_END[1], CX, QR_CY, 160)
        dot(c, x, y, R * (1 - 0.6 * norm(t, 0.26, 0.4)))
        return
    t_out = t - 1.56
    rise(c, "QR'ı okut.", 84, HEAD_Y, 172, OUT(norm(t, 0.30, 0.64)))
    if t_out > 0:
        c.drawRect(skia.Rect.MakeLTRB(0, HEAD_Y - 220, W, HEAD_Y + 70), skia.Paint(Color=WHITE))
        fall(c, "QR'ı okut.", 84, HEAD_Y, 172, IN(norm(t_out, 0.0, 0.26)))
    scan = None
    if 1.12 < t < 1.56:
        scan = lerp(QR_CY - QR_SIZE / 2 - 40, QR_CY + QR_SIZE / 2 + 40, SOFT(norm(t, 1.14, 1.52)))
    _qr(c, t - 0.38, t_out, scan)
    _brackets(c, OUT(norm(t, 0.98, 1.22)) * (1 - IN(norm(t_out, 0.0, 0.22))))
    if scan is not None:
        a = math.sin(math.pi * norm(t, 1.14, 1.52)) ** 0.5
        c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(CX - 400, scan - 7, CX + 400, scan + 7), 7, 7),
                    skia.Paint(AntiAlias=True, Color=alpha(ORANGE, a)))
    # the dot: seed of the code, and what is left when it folds back
    seed = 70 * (1 - OUT(norm(t, 0.40, 0.74)))
    back = R * spring(norm(t_out, 0.14, 0.52), 5.0, 9.0) if t_out > 0 else 0
    dot(c, CX, QR_CY, max(seed, back))


# ------------------------------------------------------------------ shot 3
F_CY, F_W, F_H = 990, 800, 300
BTN_CY, BTN_W, BTN_H = 1380, 440, 136


def shot3(c, t, cover=0.0):
    """cover 0..1: the orange button grows into a full orange frame."""
    c.clear(WHITE)
    out = IN(norm(t, 1.14, 1.36))
    c.save()
    c.translate(0, -out * 260)
    rise(c, "Numaranı", 84, 330, 150, OUT(norm(t, 0.02, 0.32)))
    rise(c, "yaz.", 84, 490, 150, OUT(norm(t, 0.10, 0.40)))
    # field opens out of the dot
    p = OUT(norm(t, 0.04, 0.44))
    w = lerp(R * 2, F_W, p)
    h = lerp(R * 2, F_H, p)
    cy = lerp(1050, F_CY, p)
    rect = skia.Rect.MakeXYWH(CX - w / 2, cy - h / 2, w, h)
    rr = skia.RRect.MakeRectXY(rect, min(h / 2, 84 + (1 - p) * 200), min(h / 2, 84 + (1 - p) * 200))
    c.drawRRect(rr, skia.Paint(AntiAlias=True, Color=mix(ORANGE, 0xFFF4F2EE, norm(p, 0.0, 0.5))))
    c.drawRRect(rr, skia.Paint(AntiAlias=True, Color=alpha(STONE, norm(p, 0.3, 0.8)), Style=skia.Paint.kStroke_Style, StrokeWidth=6))
    base = F_CY + 84
    text(c, "#", CX - 250, base, 236, color=alpha(0xFFBDB9B0, 1), a=OUT(norm(t, 0.26, 0.46)), align="c")
    for i, (ch, tt) in enumerate((("4", 0.50), ("2", 0.72))):
        if t >= tt:
            k = spring(norm(t, tt, tt + 0.34), 5.5, 10)
            c.save()
            c.translate(CX - 70 + i * 150, base)
            c.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k)
            text(c, ch, 0, 0, 236, align="c")
            c.restore()
    c.restore()
    # button
    bp = OUT(norm(t, 0.46, 0.78))
    press = norm(t, 1.06, 1.36)
    if bp > 0:
        sx, sy = squash(press, 0.14)
        c.save()
        c.translate(CX, BTN_CY + (1 - bp) * 90)
        c.scale(sx, sy)
        col = mix(INK, ORANGE, norm(t, 1.06, 1.14))
        rect = skia.Rect.MakeXYWH(-BTN_W / 2, -BTN_H / 2, BTN_W, BTN_H)
        c.drawRRect(skia.RRect.MakeRectXY(rect, BTN_H / 2, BTN_H / 2), skia.Paint(AntiAlias=True, Color=alpha(col, bp)))
        text(c, "Tamam", 0, 20, 58, color=WHITE, weight=700, align="c", a=bp)
        c.restore()
    # the dot is the cursor, then presses the button
    if t < 0.44:
        return
    cur_x = [CX - 160, CX + 0, CX + 160]
    if t < 0.86:
        i = 0 if t < 0.50 else 1 if t < 0.72 else 2
        x = cur_x[i] if i == 0 else lerp(cur_x[i - 1], cur_x[i], OUT(norm(t, (0.50, 0.72)[i - 1], (0.50, 0.72)[i - 1] + 0.14)))
        blink = 0.55 + 0.45 * math.cos(t * 26) ** 2
        a = OUT(norm(t, 0.44, 0.52))
        c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(x - 8, F_CY - 96, 16, 192), 8, 8),
                    skia.Paint(AntiAlias=True, Color=alpha(ORANGE, a * blink)))
    elif cover <= 0:
        p = SOFT(norm(t, 0.86, 1.06))
        x, y = hop(p, cur_x[2], F_CY, CX, BTN_CY - BTN_H / 2 - R + 6, 150)
        if p >= 1:
            y += 10 * math.sin(math.pi * norm(t, 1.06, 1.2))
        dot(c, x, y, R * (1 - norm(t, 1.10, 1.2)))
    if cover > 0:
        c.drawCircle(CX, BTN_CY, lerp(BTN_H / 2, 1750, cover), skia.Paint(AntiAlias=True, Color=ORANGE))
