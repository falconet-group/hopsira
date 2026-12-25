// What a first visit to each route downloads from the production build: the JavaScript and CSS
// the page needs to start (SvelteKit entry + layouts + page), raw and Brotli-compressed.
// Lazy chunks (a game's own code, the language files loaded on demand) are not counted.
// Usage: pnpm build && node scripts/route-sizes.mjs [--json]
import { existsSync, statSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const web = fileURLToPath(new URL('../apps/web/', import.meta.url));
const server = `${web}.svelte-kit/output/server/`;
const client = `${web}build/client/`;
if (!existsSync(`${server}manifest-full.js`)) {
  console.error('No build found. Run "pnpm build" first.');
  process.exit(1);
}
const { manifest } = await import(pathToFileURL(`${server}manifest-full.js`).href);
const size = (f) => (existsSync(f) ? statSync(f).size : 0);
const kb = (n) => (n / 1024).toFixed(1);

const rows = [];
for (const route of manifest._.routes) {
  if (!route.page) continue;
  const js = new Set(manifest._.client.imports);
  const css = new Set(manifest._.client.stylesheets ?? []);
  for (const i of [...route.page.layouts, route.page.leaf]) {
    if (i === undefined || i === null) continue;
    const node = await manifest._.nodes[i]();
    for (const f of node.imports ?? []) js.add(f);
    for (const f of node.stylesheets ?? []) css.add(f);
  }
  const sum = (set, ext = '') => [...set].reduce((n, f) => n + size(`${client}${f}${ext}`), 0);
  rows.push({
    route: route.id,
    files: js.size + css.size,
    js: sum(js),
    jsBr: sum(js, '.br'),
    css: sum(css),
    cssBr: sum(css, '.br'),
  });
}
rows.sort((a, b) => b.jsBr + b.cssBr - (a.jsBr + a.cssBr));

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(rows, null, 2));
} else {
  console.log('| Route | Files | JS (KB) | JS Brotli | CSS (KB) | CSS Brotli | Total Brotli |');
  console.log('|---|---|---|---|---|---|---|');
  for (const r of rows)
    console.log(`| \`${r.route}\` | ${r.files} | ${kb(r.js)} | ${kb(r.jsBr)} | ${kb(r.css)} | ${kb(r.cssBr)} | ${kb(r.jsBr + r.cssBr)} |`);
}
