// Composes the three reel covers for ad 03 (1080 x 1920) and a preview of how they sit in the profile grid.
// Photos: Higgsfield (see build_bg.py). Everything written is real type (Manrope; Dubai for Arabic), the logo is the brand file,
// and the phone screen is the product's own "Ready" screen from assets/<lang>/ready.png. Nothing written or drawn by AI.
// Usage (from D:/hopsira/brand/motion/ad-03/covers): python build_bg.py && node compose.mjs
import { chromium } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
const u = p => pathToFileURL(p).href, BRAND = u('../../..'), BG = JSON.parse(fs.readFileSync('bg.json', 'utf8'));
const OR = '#FF5A20', INK = '#111111';
const COVERS = [
  { lang: 'tr', bg: 'cream', dir: 'ltr', logo: 'hopsira-logo-color.svg', kick: OR, ink: INK, soft: '#6B6B66', dots: OR,
    kicker: 'KAFE VE RESTORANLAR İÇİN', head: `Siparişim<br>hazır mı<b style="color:${OR}">?</b>`, sub: 'Hazır olunca telefonun çalar.' },
  { lang: 'en', bg: 'orange', dir: 'ltr', logo: 'hopsira-logo-mono-white.svg', kick: '#fff', ink: '#fff', soft: '#fff', dots: '#fff',
    kicker: 'FOR CAFÉS AND RESTAURANTS', head: `Is my order<br><b style="color:${INK}">ready?</b>`, sub: 'Your phone rings when it is.' },
  { lang: 'ar', bg: 'dark', dir: 'rtl', logo: 'hopsira-logo-reversed.svg', kick: OR, ink: '#fff', soft: 'rgba(255,255,255,.66)', dots: OR,
    kicker: 'للكافيهات والمطاعم', head: `طلبي<br>جهز<b style="color:${OR}">؟</b>`, sub: 'أول ما يجهز، موبايلك يرن.' },
];
// The dotted line hops from phone to phone across the three tiles; it meets the tile edges at the same height on both sides.
const ARC = { out: 'M 722 962 C 800 868, 950 838, 1094 838', in: 'M -14 838 C 130 838, 280 868, 358 962' };
const html = (c, i) => {
  const [x, y, w, h] = BG[c.bg].body, ins = 11, rtl = c.dir === 'rtl', side = rtl ? 'right' : 'left', other = rtl ? 'left' : 'right';
  const arcs = [i > 0 ? ARC.in : '', i < 2 ? ARC.out : ''].filter(Boolean).map(d => `<path d="${d}"/>`).join('');
  return `<!DOCTYPE html><html lang="${c.lang}" dir="${c.dir}"><head><meta charset="utf-8"><style>
@font-face { font-family: Manrope; src: url("${BRAND}/fonts/Manrope[wght].ttf"); font-weight: 200 800; }
* { margin: 0; padding: 0; box-sizing: border-box; }
body { width: 1080px; height: 1920px; position: relative; overflow: hidden; font-family: ${rtl ? 'Dubai, "Segoe UI", sans-serif' : 'Manrope, sans-serif'}; }
.bg { position: absolute; inset: 0; width: 1080px; height: 1920px; }
.kicker { position: absolute; ${side}: 100px; top: ${rtl ? 388 : 400}px; font-size: ${rtl ? 36 : 28}px; font-weight: 700; letter-spacing: ${rtl ? 0 : '.16em'}; color: ${c.kick}; }
.logo { position: absolute; ${other}: 100px; top: 386px; width: 190px; }
h1 { position: absolute; ${side}: ${rtl ? 100 : 94}px; top: ${rtl ? 428 : 452}px; font-size: ${rtl ? 150 : 128}px; font-weight: ${rtl ? 700 : 800}; letter-spacing: ${rtl ? 0 : '-.045em'}; line-height: ${rtl ? 1.0 : 0.98}; color: ${c.ink}; white-space: nowrap; }
h1 b { font-weight: inherit; }
.sub { position: absolute; ${side}: 100px; top: ${rtl ? 742 : 728}px; font-size: ${rtl ? 38 : 34}px; font-weight: 600; color: ${c.soft}; white-space: nowrap; }
.scr { position: absolute; left: ${x + ins}px; top: ${y + ins}px; width: ${w - 2 * ins}px; height: ${h - 2 * ins}px; border-radius: 40px; overflow: hidden; background: ${OR}; }
.scr img { width: 100%; height: 100%; object-fit: cover; display: block; }
.isl { position: absolute; left: ${x + w / 2 - 44}px; top: ${y + ins + 12}px; width: 88px; height: 25px; border-radius: 13px; background: #050505; }
svg { position: absolute; left: 0; top: 0; }
</style></head><body><img class="bg" src="${u(`bg-${c.bg}.png`)}">
<svg width="1080" height="1920" viewBox="0 0 1080 1920"><g fill="none" stroke="${c.dots}" stroke-width="15" stroke-linecap="round" stroke-dasharray="0 42">${arcs}</g></svg>
<div class="kicker">${c.kicker}</div><img class="logo" src="${BRAND}/logo/${c.logo}">
<h1>${c.head}</h1><p class="sub">${c.sub}</p>
<div class="scr"><img src="${u(`../assets/${c.lang}/ready.png`)}"></div><div class="isl"></div>
</body></html>`;
};
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
for (const [i, c] of COVERS.entries()) {
  const f = `cover-${c.lang}.html`; fs.writeFileSync(f, html(c, i));
  await p.goto(u(f)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300);
  await p.screenshot({ path: `hopsira-ad-03-cover-${c.lang}.png` }); fs.rmSync(f);
}
// Grid preview: Instagram shows the middle 3:4 of every tile. Top row: the covers; under it: the three posts already on the page.
const G = u('../../../../social/grid-02'), tw = 540, th = 720, gap = 6;
const cell = (src, ratio) => `<div class="c"><img src="${src}" style="height:${ratio === '9x16' ? tw * 16 / 9 : th}px"></div>`;
fs.writeFileSync('grid.html', `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body { margin: 0; width: ${tw * 3 + gap * 2}px; background: #fff; display: grid; grid-template-columns: repeat(3, ${tw}px); gap: ${gap}px; }
.c { width: ${tw}px; height: ${th}px; overflow: hidden; display: flex; align-items: center; justify-content: center; } .c img { flex: none; }
</style></head><body>${COVERS.map(c => cell(u(`hopsira-ad-03-cover-${c.lang}.png`), '9x16')).join('')}${[1, 2, 3].map(n => cell(`${G}/hopsira-post-${n}.png`, '4x5')).join('')}</body></html>`);
await p.setViewportSize({ width: tw * 3 + gap * 2, height: th * 2 + gap });
await p.goto(u('grid.html')); await p.waitForTimeout(400);
await p.screenshot({ path: 'grid-preview.png' }); fs.rmSync('grid.html');
await b.close();
