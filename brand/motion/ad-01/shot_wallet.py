"""Phone screen for the wallet part of the inserted scene: the Hopsira stamp card is added to a
wallet list, rises to the top and gets its sixth stamp. Drawn in CSS px (376 x 832), time w in s.
"""
import math

import skia

from kit import INOUT, OUT, WHITE, alpha, clamp, lerp, norm, photo, spring, text

BLACK, GREY, PANEL, LINE, GREEN, ORANGE = 0xFF000000, 0xFF8E8E93, 0xFF1C1C1E, 0xFF38383A, 0xFF30D158, 0xFFFF5A20
CW, CH, X0, TOP, PEEK = 344.0, 217.0, 16.0, 132.0, 58.0
T_DROP, T_TAP, T_RISE, T_STAMP, T_LOCK = 0.65, 1.40, 1.46, 2.55, 4.20
MARK = skia.Path()
MARK.moveTo(97.5, 97.5)
MARK.lineTo(97.5, 954.5)
MARK.moveTo(97.5, 598.0)
MARK.arcTo(299.0, 247.5, 0, skia.Path.ArcSize.kSmall_ArcSize, skia.PathDirection.kCW, 695.5, 598.0)
MARK.lineTo(695.5, 665.5)
LIN = skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear)


def _rr(x, y, w, h, r):
    return skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(x, y, w, h), r, r)


def _grad(c0, c1, x0, y0, x1, y1):
    return skia.GradientShader.MakeLinear(points=[(x0, y0), (x1, y1)], colors=[c0, c1])


def _mesh(c):
    c.drawPaint(skia.Paint(Color=0xFFFFF1E6))
    for col, x, y, r in ((0xFFFF9F0A, 60, 40, 90), (0xFFFF375F, 250, 30, 80), (0xFFBF5AF2, 300, 170, 90),
                         (0xFF0A84FF, 90, 190, 80), (0xFFFFD60A, 180, 110, 60)):
        c.drawCircle(x, y, r, skia.Paint(AntiAlias=True, Color=alpha(col, 0.75), MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 38)))
    c.drawRRect(_rr(22, 92, 36, 27, 6), skia.Paint(AntiAlias=True, Color=alpha(WHITE, 0.35)))
    st = skia.Paint(AntiAlias=True, Color=alpha(WHITE, 0.7), Style=skia.Paint.kStroke_Style, StrokeWidth=1.5)
    c.drawCircle(292, 184, 11, st)
    c.drawCircle(306, 184, 11, st)
    text(c, "•••• 2210", CW - 18, 34, 15, color=0xB3000000, weight=700, align="r", track=0.0)


def _north(c):
    c.drawPaint(skia.Paint(Shader=_grad(0xFF0F7B5F, 0xFF0A5A47, 0, 0, CW, CH)))
    for i in range(3):
        p = skia.Path()
        p.moveTo(-10, 120 + i * 22)
        p.cubicTo(90, 80 + i * 22, 220, 170 + i * 22, CW + 10, 110 + i * 22)
        c.drawPath(p, skia.Paint(AntiAlias=True, Color=alpha(WHITE, 0.10), Style=skia.Paint.kStroke_Style, StrokeWidth=1.5))
    text(c, "Northline", 18, 35, 17, color=WHITE, weight=700, track=0.0)
    text(c, "•••• 0928", CW - 18, 34, 15, color=WHITE, weight=700, align="r", track=0.0)
    text(c, "DEBIT", 18, CH - 18, 11, color=WHITE, weight=800, track=0.18)


def _metro(c):
    c.drawPaint(skia.Paint(Shader=_grad(0xFF1B4DFF, 0xFF0A2FA8, 0, 0, CW, CH)))
    c.drawCircle(CW - 40, CH - 10, 110, skia.Paint(AntiAlias=True, Color=alpha(WHITE, 0.08)))
    text(c, "Metro", 18, 35, 17, color=WHITE, weight=700, track=0.0)
    text(c, "₺27,50", CW - 18, 34, 15, color=WHITE, weight=700, align="r", track=0.0)


def _hopsira(c, w):
    f = int((w - T_STAMP) * 60)
    im = photo("wallet/card5.png" if f < 0 else f"wallet/s{min(109, f):03d}.png")
    c.drawImageRect(im, skia.Rect.MakeXYWH(0, 0, CW, CH), LIN, skia.Paint(AntiAlias=True))


def _card(c, face, y, scale=1.0, a=1.0, clip=True):
    c.save()
    c.translate(X0 + CW / 2, y)
    c.scale(scale, scale)
    c.translate(-CW / 2, 0)
    c.drawRRect(_rr(0, 8, CW, CH, 16), skia.Paint(AntiAlias=True, Color=alpha(BLACK, 0.5 * a), MaskFilter=skia.MaskFilter.MakeBlur(skia.kNormal_BlurStyle, 9)))
    c.saveLayerAlpha(skia.Rect.MakeXYWH(-2, -2, CW + 4, CH + 4), int(255 * clamp(a)))
    if clip:
        c.clipRRect(_rr(0, 0, CW, CH, 16), True)
    face(c)
    c.restore()
    c.drawRRect(_rr(0.25, 0.25, CW - 0.5, CH - 0.5, 16), skia.Paint(AntiAlias=True, Color=alpha(WHITE, 0.12 * a), Style=skia.Paint.kStroke_Style, StrokeWidth=0.5))
    c.restore()


def _chrome(c):
    text(c, "9:41", 36, 39, 16, color=WHITE, weight=700, track=0.0)
    for i in range(4):
        c.drawRRect(_rr(292 + i * 5, 36 - i * 2.4, 3.2, 4 + i * 2.4, 1), skia.Paint(AntiAlias=True, Color=WHITE))
    c.drawRRect(_rr(320, 28, 25, 12, 3.6), skia.Paint(AntiAlias=True, Color=alpha(WHITE, 0.45), Style=skia.Paint.kStroke_Style, StrokeWidth=1))
    c.drawRRect(_rr(322, 30, 17, 8, 2), skia.Paint(AntiAlias=True, Color=WHITE))
    text(c, "Cüzdan", 16, 112, 34, color=WHITE, weight=800, track=-0.02)
    line = skia.Paint(AntiAlias=True, Color=WHITE, Style=skia.Paint.kStroke_Style, StrokeWidth=2, StrokeCap=skia.Paint.kRound_Cap)
    for cx in (292, 340):
        c.drawCircle(cx, 98, 20, skia.Paint(AntiAlias=True, Color=alpha(WHITE, 0.14)))
        c.drawCircle(cx, 98, 20, skia.Paint(AntiAlias=True, Color=alpha(WHITE, 0.22), Style=skia.Paint.kStroke_Style, StrokeWidth=0.5))
    c.drawLine(285, 98, 299, 98, line)
    c.drawLine(292, 91, 292, 105, line)
    for dx in (-7, 0, 7):
        c.drawCircle(340 + dx, 98, 1.9, skia.Paint(AntiAlias=True, Color=WHITE))


def _row(c, y, title, sub, a=1.0, glow=0.0):
    if glow > 0:
        c.drawRRect(_rr(X0 + 4, y + 4, CW - 8, 56, 12), skia.Paint(AntiAlias=True, Color=alpha(ORANGE, 0.22 * glow * a)))
    c.drawRRect(_rr(X0 + 16, y + 12, 40, 40, 10), skia.Paint(AntiAlias=True, Color=alpha(ORANGE, a)))
    c.save()                                # the Hopsira mark, from brands/hopsira-mark-reversed.svg
    c.translate(X0 + 27.5, y + 21)
    c.scale(22 / 1052, 22 / 1052)
    c.drawPath(MARK, skia.Paint(AntiAlias=True, Color=alpha(WHITE, a), Style=skia.Paint.kStroke_Style, StrokeWidth=193,
                                StrokeCap=skia.Paint.kRound_Cap, StrokeJoin=skia.Paint.kRound_Join))
    c.drawCircle(692.5, 939.5, 106.5, skia.Paint(AntiAlias=True, Color=alpha(WHITE, a)))
    c.restore()
    text(c, title, X0 + 68, y + 30, 17, color=WHITE, weight=700, track=0.0, a=a)
    text(c, sub, X0 + 68, y + 49, 13, color=GREY, weight=600, track=0.0, a=a)
    text(c, "+1 damga", X0 + CW - 16, y + 38, 16, color=GREEN, weight=700, align="r", track=0.0, a=a)


def _detail(c, w, a):
    if a <= 0:
        return
    got = w >= T_STAMP + 0.38
    y = TOP + CH + 18
    c.drawRRect(_rr(X0, y, CW, 96, 20), skia.Paint(AntiAlias=True, Color=alpha(PANEL, a)))
    text(c, "Damgalar", X0 + 16, y + 30, 15, color=GREY, weight=600, track=0.0, a=a)
    pop = 1 + 0.25 * (1 - spring(norm(w, T_STAMP + 0.38, T_STAMP + 0.70), 5.0, 9.0)) if got else 1
    c.save()
    c.translate(X0 + 16, y + 70)
    c.scale(pop, pop)
    text(c, "6 / 8" if got else "5 / 8", 0, 0, 30, color=WHITE, weight=800, track=0.0, a=a)
    c.restore()
    text(c, "Ödül", X0 + CW - 16, y + 30, 15, color=GREY, weight=600, align="r", track=0.0, a=a)
    text(c, "8. damgada içecek", X0 + CW - 16, y + 68, 17, color=WHITE, weight=700, align="r", track=0.0, a=a)
    y += 108
    s = OUT(norm(w, T_STAMP + 0.38, T_STAMP + 0.78))
    c.drawRRect(_rr(X0, y, CW, 104 + 64 * s, 20), skia.Paint(AntiAlias=True, Color=alpha(PANEL, a)))
    text(c, "Son hareketler", X0 + 16, y + 30, 15, color=GREY, weight=600, track=0.0, a=a)
    if s > 0:
        _row(c, y + 38, "Sipariş #42", "Bugün 14:32", a=a * s, glow=1 - norm(w, T_STAMP + 0.9, T_STAMP + 1.6))
        c.drawRect(skia.Rect.MakeXYWH(X0 + 68, y + 38 + 64 * s - 0.5, CW - 68, 0.5), skia.Paint(Color=alpha(LINE, a * s)))
    _row(c, y + 38 + 64 * s, "Sipariş #17", "Dün 13:05", a=a)


def _tap(c, x, y, p):
    if 0 < p < 1:
        c.drawCircle(x, y, lerp(9, 30, OUT(p)), skia.Paint(AntiAlias=True, Color=alpha(WHITE, 0.30 * (1 - p))))
        c.drawCircle(x, y, 9 * (1 - p * 0.4), skia.Paint(AntiAlias=True, Color=alpha(WHITE, 0.5 * (1 - p))))


def wallet(c, w):
    """The wallet list. w = seconds since the wallet opened."""
    c.drawPaint(skia.Paint(Color=BLACK))
    _chrome(c)
    r = INOUT(norm(w, T_RISE, T_RISE + 0.42))
    for i, face in enumerate((_mesh, _north, _metro)):
        y = lerp(TOP + i * PEEK, 832 - 44 + i * 10, r)
        _card(c, face, y, scale=lerp(1, 0.94, r))
    if r > 0:
        c.drawRect(skia.Rect.MakeXYWH(0, 700, 376, 132), skia.Paint(Shader=_grad(0x00000000, alpha(BLACK, 0.85 * r), 0, 700, 0, 832)))
    _detail(c, w, norm(w, T_RISE + 0.26, T_RISE + 0.56))
    if w >= T_DROP:
        d = spring(norm(w, T_DROP, T_DROP + 0.55), 5.0, 7.5)
        y = lerp(lerp(-260, TOP + 3 * PEEK, d), TOP, r)
        _card(c, lambda cv: _hopsira(cv, w), y, scale=1 + 0.02 * math.sin(math.pi * r), clip=False)
        _tap(c, X0 + CW / 2, TOP + 3 * PEEK + 96, norm(w, T_TAP, T_TAP + 0.34))
