"""Sound for the KFC and wallet cut: the ad's own mix with the coffee collage's sounds (5.90-7.75 s)
taken out and cues for the new scene put in.

    python mix_kfc.py <ad-01 mp4> <out wav>
The cuts sit beside the picture's own (5.98 s and 7.50 s) so no sound of the original is split in two.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

FFMPEG = r"D:\claude skills\AI video Editor\tools\bin\ffmpeg.exe"
HERE = Path(__file__).resolve().parent
SR, CUT, RESUME = 48000, 5.90, 7.75    # original seconds: where its sound stops and picks up again
SEAM, DUR, T5 = 5.98, 13.12, 7.50        # as in render_kfc.py and shot_kfc.py
W = 8.50                                # the wallet opens (shot_kfc.T_WAL)
# scene time, clip, peak dBFS, label
CUES = [
    (0.00, "whoosh_swipe", -11, "orange opens"),
    (0.42, "key", -13, "Oyna. lands"),
    (1.55, "click", -12, "tap Beklerken oyna"),
    (1.76, "whoosh_air", -15, "games list slides in"),
    (2.32, "paper_slide", -19, "scroll down"),
    (3.57, "paper_slide", -19, "scroll back"),
    (4.95, "tick", -12, "tap Oyna"),
    (5.02, "whoosh_air", -15, "game slides in"),
    (5.55, "click", -12, "tap Zarı at"),
    (5.92, "tick", -15, "step 1"),
    (6.07, "tick", -15, "step 2"),
    (6.22, "tick", -14, "step 3"),
    (6.52, "glass_ding", -9, "up the ladder"),
    (6.54, "bubble", -11, "piece lands on 22"),
    (7.86, "tick", -18, "their step 1"),
    (8.01, "tick", -18, "their step 2"),
    (W + 0.00, "whoosh_air", -15, "wallet opens"),
    (W + 0.22, "key", -13, "Biriktir. lands"),
    (W + 0.66, "paper_slide", -12, "card drops in"),
    (W + 0.98, "click", -12, "card lands"),
    (W + 1.40, "tick", -13, "tap the card"),
    (W + 1.46, "whoosh_swipe", -15, "card rises"),
    (W + 2.95, "bubble", -9, "stamp lands"),
    (W + 3.02, "glass_ding", -10, "sixth stamp"),
    (W + 4.24, "click", -14, "screen locks"),
]


def load(path, extra=()):
    raw = subprocess.run([FFMPEG, "-v", "error", "-i", str(path), *extra, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()


def main(src, out):
    a = load(src)
    head, tail = a[:round(CUT * SR)].copy(), a[round(RESUME * SR):].copy()
    n = round(0.06 * SR)
    head[-n:] *= np.linspace(1, 0, n)[:, None]
    tail[: n // 3] *= np.linspace(0, 1, n // 3)[:, None]
    gap = (SEAM + DUR + RESUME - T5) - CUT
    full = np.concatenate([head, np.zeros((round(gap * SR), 2), np.float32), tail])
    for u, name, peak, _ in CUES:
        clip = load(HERE / "sfx_clips" / f"{name}.wav")
        clip *= 10 ** (peak / 20) / max(1e-6, np.abs(clip).max())
        i = round((SEAM + u) * SR)
        full[i:i + len(clip)] += clip[:len(full) - i]
    full = np.clip(full, -0.89, 0.89)
    subprocess.run([FFMPEG, "-y", "-v", "error", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", "-", "-c:a", "pcm_s16le", out],
                   input=full.tobytes(), check=True)
    print("wrote", out, round(len(full) / SR, 3), "s")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
