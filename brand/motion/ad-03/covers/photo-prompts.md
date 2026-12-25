# Photo prompts for the three reel covers (no phone)

Idea: each cover shows one old way of waiting that Hopsira replaces: a sand timer (Turkish, cream), a counter
bell (English, orange), a guest buzzer (Arabic, dark). The headline, logo and dotted line are added afterwards
as real type, so the photos must carry **no text at all**.

Settings on any platform: vertical **9:16**, at least 1080 x 1920, photographic / realistic style, one image
per prompt. Keep the object in the lower half and the top half empty: the headline goes there.

The photos in use are `gen/hero-cream.png`, `gen/hero-orange.png`, `gen/hero-dark.png` (made by the founder on another
platform, 25 December 2026). To swap one, replace the file, adjust its box in `build_bg.py`, and run
`python build_bg.py` then `node compose.mjs`.

## 1. Cream: sand timer (Turkish cover)

```
Vertical 9:16 studio product photograph. A minimal modern sand timer (hourglass) with a clear glass body, slim matte black top and bottom caps, and vivid orange sand (#FF5A20) running from the upper bulb to the lower bulb, about half run through. It stands upright on a seamless warm cream paper surface in front of a seamless warm cream background (#E2DBCA), with no visible horizon line. Soft diffused daylight from the upper left, a gentle soft shadow falling to the lower right. The hourglass is centred horizontally and sits in the lower half of the frame, about one third of the frame height tall. The top half of the frame is empty, plain cream background. Minimal, clean, premium advertising still life, 85mm lens, eye-level camera, sharp focus, natural colour. No text, no logos, no hands, no other objects.
```

## 2. Orange: counter bell (English cover)

```
Vertical 9:16 studio product photograph. A classic polished chrome counter service bell (round dome desk bell with a small push button on top, on a low black base) on a seamless vivid orange surface in front of a seamless vivid orange background (#F5682E), with no visible horizon line. Soft diffused studio light from the upper left, clean highlights on the chrome that reflect only orange and white studio light, a soft short shadow to the lower right. The bell is centred horizontally and sits in the lower half of the frame, about one quarter of the frame height tall. The top half of the frame is empty, plain orange background. Minimal, clean, premium advertising still life, 85mm lens, eye-level camera, sharp focus. No text, no logos, no hands, no other objects, no reflections of people, rooms or cameras in the chrome.
```

## 3. Dark: guest buzzer (Arabic cover)

```
Vertical 9:16 studio product photograph. A generic restaurant guest pager (a round black plastic coaster-style buzzer, the size of a drink coaster and about two centimetres thick) lying flat and slightly tilted toward the camera on a dark matte charcoal surface in front of a seamless near-black charcoal background (#1A1A1A), with no visible horizon line. A ring of small red LED lights around its edge glows brightly and casts a faint red glow on the surface. Soft moody studio light from the upper left with a subtle rim light on the edge of the device. The pager is centred horizontally and sits in the lower half of the frame, about one fifth of the frame height tall. The top half of the frame is empty, plain near-black background. Minimal, clean, premium advertising still life, 85mm lens, sharp focus. Completely unbranded: no text, no numbers, no logos, no hands, no other objects.
```

## Negative prompt (if the platform has a field for it)

```
text, letters, numbers, logo, watermark, brand name, label, hands, people, extra objects, props, cluttered background, visible horizon line, gradient banding, vignette, frame, border, illustration, 3D render, cartoon, low resolution, blur
```

## What to check before sending them back

- The object is centred and in the lower half; the top half is plain background.
- No text or brand marks anywhere (buzzers and bells often come back with made-up lettering: reject those).
- The three look like one set: same soft light from the upper left, same calm studio look.
