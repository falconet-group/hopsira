# Hopsira brand kit

Open [kit/brand-guidelines.html](kit/brand-guidelines.html) in a browser for the full guidelines.

## Folders

| Folder | Contents |
|---|---|
| `source/` | The founders' original logo board and the crops used as reference |
| `logo/` | Logo masters and every derived file |
| `kit/` | Guidelines page, design tokens, application mockups |
| `motion/` | Logo reveal animation |

## Logo files

| File | Use |
|---|---|
| `hopsira-lockup-master.png`, `hopsira-mark-master.png` | Higgsfield masters (4K lockup, 2K symbol). Do not edit |
| `hopsira-lockup-color.png` | Primary logo, transparent, for light backgrounds |
| `hopsira-lockup-reversed.png` | White with orange dots, transparent, for dark backgrounds |
| `hopsira-lockup-on-orange.png` | All white, transparent, for the orange background |
| `hopsira-lockup-mono-black.png` | One-colour print |
| `hopsira-lockup-on-{white,paper,dark,orange}-4k.png` | Ready-made 3840×2160 backgrounds |
| `hopsira-mark-*.png` / `hopsira-mark-*.svg` | Symbol alone. The SVGs are a geometric trace of the master (96% overlap) |
| `hopsira-wordmark-*.png`, `hopsira-stacked-*.png` | Wordmark alone, stacked lockup |
| `hopsira-app-icon-*.png`, `hopsira-app-icon.svg` | App icon tiles |
| `hopsira-icon-{16…512}.png`, `favicon.ico` | Favicons and PWA icons |
| `hopsira-avatar-{orange,dark}-1080.png` | Social profile pictures |

## Known limits

- The wordmark exists as high-resolution PNG only. A true vector wordmark needs the original typeface (see `docs/06-open-decisions.md`, item 11).
- The symbol SVG is a clean geometric fit, not a pixel-identical copy. Compare it with the master before sending it to a printer.
- Mockups are AI-generated concepts. The QR codes in them are not real.
- The logo reveal has no sound yet.

## Rebuilding

```
python scripts/build_logo_assets.py
python scripts/trace_mark_svg.py
```

## One-word logo and write-on reveal (primary)

The primary logo is one word: the custom hopping **h** is the first letter, followed by `opsıra` set in Manrope (weight 770, real font outlines), with an orange dot under the h and on the i.

- `logo/hopsira-logo-{color,reversed,mono-black,mono-white}.svg` and `.png` (4000 px wide, transparent)
- `fonts/` holds Manrope (SIL Open Font License, see `fonts/OFL.txt`)
- `motion/hopsira-wordmark-reveal-16x9-4k.mp4` (3840x2160, 60 fps, 6 s, with sound), plus `-16x9-1080p`, `-1x1` (2160x2160) and `-9x16` (2160x3840)
- `motion/hopsira-wordmark-reveal-endframe.png`, `motion/hopsira-wordmark-reveal-sfx.wav` (sound only)
- `motion/reveal-cues.json` (picture timing), `motion/reveal-sfx-cues.json` (sound placement)
- `motion/sfx_raw/` source recordings from Freesound via Openverse, all CC0, each with a `.credit.json`; `motion/sfx_clips/` the trimmed pieces used

Rebuild: `python scripts/export_wordmark.py` and `python scripts/render_reveal.py --size 3840x2160 --out <file.mp4>` (needs `skia-python`, `fonttools`, `numpy`, `pillow`, and ffmpeg).

The earlier symbol-plus-wordmark lockup files (`hopsira-lockup-*`) and the Higgsfield reveal (`hopsira-logo-reveal-*`) are kept for reference but are superseded by the one-word logo.
