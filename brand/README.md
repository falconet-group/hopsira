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
