"""Inserted scene, one phone shot in two parts: at the example venue (KFC) the guest waits, looks
through the games and plays Snakes and Ladders; then the Hopsira stamp card is added to the wallet and gets a stamp.

Starts on shot 4's frame at 0.98 s (white, the orange dot resting at REST) and ends on shot 5's
first frame (the phone on orange, screen dark), so it replaces the coffee collage of shot 4.
Screens are captures of the site's own venue screen (showcase/VenueScreen.svelte, order 42) and
of the live guest pages: the games list and a real two-guest game of Snakes and Ladders, stepped
at 60 frames a second. See assets/kfc/README.md.
"""
import skia

from kit import (H, INK, INOUT, IN, ORANGE, OUT, SOFT, W, WHITE, alpha, clamp, dot, fall, lerp, norm, photo, rise,
                 text)
from shots_a import BTN_CY, CX, R
from shots_b import K0, PH, PH_C, REST, _fit
import shot_wallet

T_TAP, T_LIST = 1.55, 1.80               # tap "Beklerken oyna", the games list slides in
T_HOVER, T_OPEN, T_GAME = 4.45, 4.95, 5.05   # the finger settles on a game, taps, the game slides in
G0, G_FRAMES = 5.45, 182                # first game frame, frames at 60 a second
T_WAL = 8.50                            # the wallet opens
DUR = T_WAL + shot_wallet.T_LOCK + 0.42
SCREEN = (601, 692, 1219, 2059)         # lit screen in the phone photo
ISLAND = (808, 713, 1012, 771)
CSS = (SCREEN[2] - SCREEN[0]) / 376.0   # photo px per CSS px of the captured screen
HDR = 112                               # the venue's header (logo and buzzer chip) stays on top
PAGE_BG = 0xFFF5F5F9
LIST_H, VIEW_H = 1587.0, 832.0 - HDR    # the games list is longer than the screen
CARD = (16, 165, 344, 161)              # "Yılan ve Merdiven" in the list, and its Oyna button
PLAY = (161, 292)
ROLL = (228, 526)                       # "Zarı at" on the game page
LIN = skia.SamplingOptions(skia.FilterMode.kLinear, skia.MipmapMode.kLinear)


def _img(c, name, x, y, w, a=1.0):
    im = photo(name)
    h = w * im.height() / im.width()
    c.drawImageRect(im, skia.Rect.MakeXYWH(x, y, w, h), LIN, skia.Paint(AntiAlias=True, Alphaf=clamp(a)))


def _tap(c, x, y, p):
    if 0 < p < 1:
        c.drawCircle(x, y, lerp(9, 30, OUT(p)), skia.Paint(AntiAlias=True, Color=alpha(0xFF14143C, 0.30 * (1 - p))))
        c.drawCircle(x, y, 9 * (1 - p * 0.4), skia.Paint(AntiAlias=True, Color=alpha(0xFF14143C, 0.42 * (1 - p))))


def _finger(c, x, y, a):
    if a > 0:
        c.drawCircle(x, y, 15, skia.Paint(AntiAlias=True, Color=alpha(0xFF14143C, 0.22 * a)))
        c.drawCircle(x, y, 15, skia.Paint(AntiAlias=True, Color=alpha(WHITE, 0.7 * a), Style=skia.Paint.kStroke_Style, StrokeWidth=1.5))


def _header(c, u):
    k = min(6, max(0, int(u - T_LIST)))
    im = photo(f"kfc/playing_{k}.png")
    c.drawRect(skia.Rect.MakeXYWH(0, 0, 376, HDR), skia.Paint(Color=WHITE))
    c.drawImageRect(im, skia.Rect.MakeXYWH(0, 0, 752, HDR * 2), skia.Rect.MakeXYWH(0, 0, 376, HDR), LIN, skia.Paint(AntiAlias=True))
    c.drawRect(skia.Rect.MakeXYWH(0, HDR - 0.5, 376, 0.5), skia.Paint(Color=0x1F14143C))


def _list(c, u):
    down, up = INOUT(norm(u, 2.30, 3.40)), INOUT(norm(u, 3.55, 4.40))
    scroll = (LIST_H - VIEW_H) * down * (1 - up)
    _img(c, "kfc/hub.png", 0, -scroll, 376)
    hov = norm(u, T_HOVER + 0.15, T_HOVER + 0.40)
    if hov > 0:                             # the card under the finger lights up
        c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeXYWH(CARD[0] - 1, CARD[1] - 1, CARD[2] + 2, CARD[3] + 2), 19, 19),
                    skia.Paint(AntiAlias=True, Color=alpha(ORANGE, hov), Style=skia.Paint.kStroke_Style, StrokeWidth=3))
    # the finger: drags the list up, drags it back, then glides to the game and taps
    if u < 2.30:
        return
    if u < 3.48:
        fx, fy, fa = 300, lerp(560, 300, down), norm(u, 2.30, 2.40) * (1 - norm(u, 3.36, 3.48))
    elif u < T_HOVER:
        fx, fy, fa = 300, lerp(300, 540, up), norm(u, 3.55, 3.65)
    else:
        g = INOUT(norm(u, T_HOVER, T_HOVER + 0.38))
        fx, fy, fa = lerp(300, PLAY[0], g), lerp(540, PLAY[1], g), 1 - norm(u, T_OPEN, T_OPEN + 0.10)
    _finger(c, fx, fy, fa)
    _tap(c, PLAY[0], PLAY[1], norm(u, T_OPEN, T_OPEN + 0.34))


def _game(c, u):
    f = min(G_FRAMES - 1, max(0, int((u - G0) * 60)))
    _img(c, f"kfc/sl/g{f:03d}.jpg", 0, 0, 376)
    _tap(c, ROLL[0], ROLL[1], norm(u, G0 + 0.10, G0 + 0.44))


def _screen(c, u):
    """Screen content in CSS px (376 wide)."""
    w = u - T_WAL
    if w >= 0.36:
        shot_wallet.wallet(c, w)
        return
    if w > 0:                               # the venue page shrinks away, the wallet comes up behind it
        shot_wallet.wallet(c, w)
        k = INOUT(norm(w, 0, 0.36))
        c.saveLayerAlpha(None, int(255 * (1 - k)))
        c.translate(188, 416)
        c.scale(1 - 0.12 * k, 1 - 0.12 * k)
        c.translate(-188, -416)
        _kfc(c, u)
        c.restore()
        return
    _kfc(c, u)


def _kfc(c, u):
    c.drawPaint(skia.Paint(Color=WHITE))
    sw = INOUT(norm(u, T_LIST, T_LIST + 0.34))
    if sw < 1:                              # the games list pushes the waiting page out to the left
        c.save()
        c.translate(-sw * 376 * 0.35, 0)
        _img(c, f"kfc/waiting_{0 if u < 0.95 else 1}.png", 0, 0, 376)
        _tap(c, 62, 733, norm(u, T_TAP, T_TAP + 0.34))
        c.restore()
    if sw <= 0:
        return
    c.save()
    c.translate((1 - sw) * 376, 0)
    c.drawRect(skia.Rect.MakeXYWH(0, 0, 376, 832), skia.Paint(Color=PAGE_BG))
    c.save()
    c.clipRect(skia.Rect.MakeXYWH(0, HDR, 376, VIEW_H))
    c.translate(0, HDR)
    go = INOUT(norm(u, T_GAME, T_GAME + 0.34))
    if go < 1:
        c.save()
        c.translate(-go * 376 * 0.35, 0)
        _list(c, u)
        c.restore()
    if go > 0:
        c.save()
        c.translate((1 - go) * 376, 0)
        c.drawRect(skia.Rect.MakeXYWH(0, 0, 376, VIEW_H), skia.Paint(Color=PAGE_BG))
        _game(c, u)
        c.restore()
    c.restore()
    _header(c, u)
    c.restore()


def _scene(c, u):
    c.drawPaint(skia.Paint(Color=ORANGE))
    # The photo never moves off its backdrop: the orange circle reveals it, then the camera pushes in.
    push = INOUT(norm(u, 1.72, 2.36)) * (1 - INOUT(norm(u, T_WAL - 0.42, T_WAL + 0.06)))
    settle = 1 - OUT(norm(u, 0.05, 0.95))
    close = INOUT(norm(u, T_WAL + 1.40, T_WAL + 2.05)) * (1 - INOUT(norm(u, DUR - 0.95, DUR - 0.40)))
    z = K0 * (1 + 0.36 * close + 0.07 * settle + 0.50 * push + 0.03 * SOFT(norm(u, 2.3, T_WAL - 0.4)) * (1 - norm(u, T_WAL - 0.42, T_WAL + 0.06)))
    cy = lerp(PH_C[1], 1100, push) + 190 * close
    c.save()
    c.translate(PH_C[0], cy)
    c.scale(z, z)
    c.translate(-PH[0], -PH[1])
    c.drawImage(photo("p2a.png"), 0, 0, LIN)
    c.save()
    c.clipRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(*SCREEN), 84, 84), True)
    c.translate(SCREEN[0], SCREEN[1])
    c.scale(CSS, CSS)
    lock = norm(u, DUR - 0.42, DUR - 0.06)  # the screen goes dark: shot 5 starts from the bare photo
    if lock < 1:
        c.saveLayerAlpha(None, int(255 * (1 - lock)))
        _screen(c, u)
        c.restore()
    c.restore()
    c.drawRRect(skia.RRect.MakeRectXY(skia.Rect.MakeLTRB(*ISLAND), 29, 29), skia.Paint(AntiAlias=True, Color=0xFF050505))
    c.restore()
    # headlines, in the voice of shot 5
    _head(c, u, 0.46, 1.62, "Oyna.", "Sıran gelene kadar.", "Örnek senaryo: KFC")
    _head(c, u, T_WAL + 0.20, T_WAL + 1.36, "Biriktir.", "Damgaların cüzdanında.", "")


def _head(c, u, t_in, t_out, big, small, tag):
    out = IN(norm(u, t_out, t_out + 0.28))
    if u < t_in or out >= 1:
        return
    s1, s2 = _fit(big, 262, 900), _fit(small, 96, 900)
    for s, y, size, col, t0 in ((big, 318, s1, WHITE, t_in), (small, 448, s2, INK, t_in + 0.14)):
        if out > 0:
            fall(c, s, 80, y, size, out, color=col)
        else:
            rise(c, s, 80, y, size, OUT(norm(u, t0, t0 + 0.30)), color=col)
    if tag:
        a = norm(u, t_in + 0.34, t_in + 0.54) * (1 - norm(u, t_out, t_out + 0.18))
        text(c, tag, 84, 512, 32, color=WHITE, weight=700, a=0.92 * a, track=0.0)


def shot_kfc(c, u):
    c.clear(WHITE)
    grow = INOUT(norm(u, 0.0, 0.40))
    k = grow
    if k >= 1:
        _scene(c, u)
        return
    cx, cy, rad = lerp(REST[0], CX, k), lerp(REST[1], BTN_CY, k), lerp(R, 1750, k)
    c.save()
    clip = skia.Path()
    clip.addCircle(cx, cy, rad)
    c.clipPath(clip, True)
    _scene(c, u)
    c.restore()
