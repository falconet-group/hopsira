// Copies brand icons into static/ and builds a WOFF2 subset of Manrope (variable, 200–800):
// Latin, Latin Extended (Turkish) and Cyrillic. Arabic uses the phone's system font
// (Noto Sans Arabic subset is a later step, spec 08 §3).
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const stat = fileURLToPath(new URL('../static/', import.meta.url));
mkdirSync(`${stat}fonts`, { recursive: true });
mkdirSync(`${stat}icons`, { recursive: true });

for (const [from, to] of [
  ['brand/logo/favicon.ico', 'favicon.ico'],
  ['brand/logo/hopsira-icon-32.png', 'icons/icon-32.png'],
  ['brand/logo/hopsira-icon-180.png', 'icons/apple-touch-icon.png'],
  ['brand/logo/hopsira-icon-192.png', 'icons/icon-192.png'],
  ['brand/logo/hopsira-icon-512.png', 'icons/icon-512.png'],
]) copyFileSync(`${root}${from}`, `${stat}${to}`);

const src = `${root}brand/fonts/Manrope[wght].ttf`;
const out = `${stat}fonts/manrope-var.woff2`;
if (!existsSync(out) || statSync(out).mtimeMs < statSync(src).mtimeMs) {
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i)).join('');
  const text =
    range(0x20, 0x7e) + range(0xa0, 0x17f) + range(0x400, 0x45f) +
    '‘’“”…–—·•₺€→←✓×';
  const woff2 = await subsetFont(readFileSync(src), text, { targetFormat: 'woff2' });
  writeFileSync(out, woff2);
  console.log(`font: ${(woff2.length / 1024).toFixed(1)} KB`);
}
