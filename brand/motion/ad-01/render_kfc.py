"""Ad 01 with the KFC and wallet scene in place of shot 4's coffee collage. Same options as render.py.

    python render_kfc.py --out pic.mp4 --samples 3
"""
import render
import shot_kfc
import shots_b

SEAM = render.T4 + 0.98                 # shot 4 is "white + resting dot" here: Otur. has just left
_base = render.draw
_tile = shots_b.tile


def draw(c, t):
    if t < SEAM:
        # The latte tile starts fading in two frames before the seam; hold it back until the ad resumes.
        shots_b.tile = _tile if t < SEAM - 0.05 else (lambda *a, **k: None)
        _base(c, t)
        shots_b.tile = _tile
    elif t < SEAM + shot_kfc.DUR:
        shot_kfc.shot_kfc(c, t - SEAM)
    else:
        _base(c, t - SEAM - shot_kfc.DUR + render.T5)


render.draw = draw
render.END = SEAM + shot_kfc.DUR + render.END - render.T5

if __name__ == "__main__":
    render.main()
