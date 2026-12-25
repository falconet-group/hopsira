// Render ad 03. Usage (from D:/hopsira/brand/motion/ad-03), <lang> is tr, en or ar:
//   node render.mjs <lang> sheet <out.png> [t0 t1 step]   a contact sheet (default: one frame a second over the whole film)
//   node render.mjs <lang> frames <dir> t1 t2 ...          full-size stills
//   node render.mjs <lang> film <out.mp4>                  60 fps, 3 sub-frames per frame blended (ffmpeg tmix), no sound
import { chromium } from '@playwright/test';
import { spawn, execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
const FF = 'D:/claude skills/AI video Editor/tools/bin/ffmpeg.exe';
const [lang, mode, out, a, b, c] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on('pageerror', e => { console.error('PAGE ERROR', e.message); });
await page.goto(pathToFileURL('film.html').href + '?lang=' + lang);
await page.evaluate(() => window.ready);
const DUR = await page.evaluate(() => window.DUR);
const shot = async t => { await page.evaluate(x => window.seek(x), t); return page.screenshot({ type: 'png' }); };
if (mode === 'frames') {
  fs.mkdirSync(out, { recursive: true });
  for (const t of process.argv.slice(5)) fs.writeFileSync(`${out}/${lang}_t${t}.png`, await shot(+t));
} else if (mode === 'sheet') {
  const t0 = +(a ?? 0), t1 = +(b ?? DUR - 0.01), st = +(c ?? 1), dir = out + '.frames';
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  let n = 0;
  for (let t = t0; t <= t1 + 1e-6; t += st) fs.writeFileSync(`${dir}/f${String(n++).padStart(3, '0')}.png`, await shot(Math.min(t, DUR - 0.001)));
  const cols = Math.min(n, 12), rows = Math.ceil(n / cols);
  execFileSync(FF, ['-y', '-loglevel', 'error', '-framerate', '1', '-i', `${dir}/f%03d.png`, '-vf', `scale=216:-1,tile=${cols}x${rows}:padding=4:color=0x888888`, '-frames:v', '1', out]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('sheet', lang, n, 'frames', t0, t1, st, 'DUR', DUR);
} else {
  const FPS = 60, SUB = 3, SHUTTER = 0.6, N = Math.round(FPS * DUR);
  const ff = spawn(FF, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS * SUB), '-c:v', 'png', '-i', '-',
    '-vf', `tmix=frames=${SUB},select='eq(mod(n\\,${SUB})\\,${SUB - 1})',setpts=N/${FPS}/TB`, '-r', String(FPS),
    '-c:v', 'libx264', '-crf', '15', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < N; f++) for (let s = 0; s < SUB; s++) {
    const png = await shot((f + (s / SUB) * SHUTTER) / FPS);
    if (!ff.stdin.write(png)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  console.log('wrote', out, N, 'frames', DUR, 's');
}
await browser.close();
