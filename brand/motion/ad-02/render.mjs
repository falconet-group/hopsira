// Render the film. Usage (from D:/hopsira/brand/motion/intro-01):
//   node render.mjs sheet <out.png> [t0 t1 step]   one frame per beat (or a custom range) as a contact sheet
//   node render.mjs film <out.mp4>                  60 fps, 3 sub-frames per frame blended (ffmpeg tmix), no sound
import { chromium } from '@playwright/test';
import { spawn, execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
const FF = 'D:/claude skills/AI video Editor/tools/bin/ffmpeg.exe';
const [mode, out, a, b, c] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
page.on('pageerror', e => { console.error('PAGE ERROR', e.message); });
await page.goto(pathToFileURL('film.html').href);
await page.evaluate(() => window.ready); if (process.env.DBG) 0;
const shot = async t => { await page.evaluate(x => window.seek(x), t); return page.screenshot({ type: 'png' }); };
if (mode === 'frames') {                                          // node render.mjs frames <dir> t1 t2 ...: full-size stills
  fs.mkdirSync(out, { recursive: true });
  for (const t of process.argv.slice(4)) fs.writeFileSync(`${out}/t${t}.png`, await shot(+t));
} else if (mode === 'sheet') {
  const t0 = +(a ?? 0), t1 = +(b ?? 24.99), st = +(c ?? 0.5), dir = out + '.frames';
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  let n = 0;
  for (let t = t0; t <= t1 + 1e-6; t += st) fs.writeFileSync(`${dir}/f${String(n++).padStart(3, '0')}.png`, await shot(Math.min(t, 24.999)));
  const cols = Math.min(n, 10), rows = Math.ceil(n / cols);
  execFileSync(FF, ['-y', '-loglevel', 'error', '-framerate', '1', '-i', `${dir}/f%03d.png`, '-vf', `scale=216:-1,tile=${cols}x${rows}:padding=4:color=0x888888`, '-frames:v', '1', out]);
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('sheet', n, 'frames', t0, t1, st);
} else {
  const FPS = 60, SUB = 3, DUR = 25, SHUTTER = 0.6;
  const ff = spawn(FF, ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS * SUB), '-c:v', 'png', '-i', '-',
    '-vf', `tmix=frames=${SUB},select='eq(mod(n\\,${SUB})\\,${SUB - 1})',setpts=N/${FPS}/TB`, '-r', String(FPS),
    '-c:v', 'libx264', '-crf', '14', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let f = 0; f < FPS * DUR; f++) for (let s = 0; s < SUB; s++) {
    const png = await shot((f + (s / SUB) * SHUTTER) / FPS);
    if (!ff.stdin.write(png)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  console.log('wrote', out, FPS * DUR, 'frames');
}
await browser.close();
