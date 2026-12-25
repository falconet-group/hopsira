// Lighthouse, mobile preset (Moto G Power emulation, simulated slow 4G and 4x CPU slowdown),
// against a running production build. Usage: node scripts/lighthouse.mjs [baseUrl]
// PRESET=desktop uses Lighthouse's desktop preset instead. CAFE=<slug> adds a real cafe's
// guest QR page and cashier sign-in (create one with scripts/cafe.mjs). ONLY=<text> runs just
// the pages whose name contains that text; RUNS=<n> changes the number of runs per page.
// Each page runs RUNS times; the table shows the run with the median performance score
// (Lighthouse's own advice for variable scores). Writes JSON reports to .lighthouse/.
import { mkdirSync, writeFileSync } from 'node:fs';
import lighthouse, { desktopConfig } from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import { createRequire } from 'node:module';

const lhVersion = () => createRequire(import.meta.url)('lighthouse/package.json').version;

const base = process.argv[2] ?? 'http://127.0.0.1:3000';
const RUNS = Number(process.env.RUNS) || 3;
const desktop = process.env.PRESET === 'desktop';
const cafe = process.env.CAFE;
const demo = await fetch(`${base}/api/v1/public/demo/orders`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: '{"locale":"tr"}',
}).then((r) => r.json());

const pages = [
  ['Landing (TR)', '/'],
  ['Landing (EN)', '/en'],
  ['Landing (AR, RTL)', '/ar'],
  ['KVKK notice', '/kvkk'],
  ['Guest demo page', `/demo/o/${demo.guestToken}?lang=tr`],
  ['Guest games list', `/demo/o/${demo.guestToken}/games?lang=tr`],
  ['Guest game (2048)', `/demo/o/${demo.guestToken}/games/2048?lang=tr`],
  ['Staff demo page', `/demo/s/${demo.staffToken}?lang=tr`],
  ...(cafe ? [['Cafe QR page', `/v/${cafe}`], ['Cashier sign-in', `/kasa/${cafe}`]] : []),
].filter(([name]) => !process.env.ONLY || name.toLowerCase().includes(process.env.ONLY.toLowerCase()));

mkdirSync('.lighthouse', { recursive: true });
const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new', '--no-first-run'] });
const rows = [];
try {
  for (const [name, path] of pages) {
    const runs = [];
    for (let i = 0; i < RUNS; i++) {
      const result = await lighthouse(
        `${base}${path}`,
        {
          port: chrome.port,
          output: 'json',
          onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
          logLevel: 'error',
        },
        desktop ? desktopConfig : undefined,
      );
      runs.push(result.lhr);
    }
    runs.sort((x, y) => (x.categories.performance?.score ?? 0) - (y.categories.performance?.score ?? 0));
    const lhr = runs[Math.floor(runs.length / 2)];
    const allPerf = runs.map((r) => Math.round((r.categories.performance?.score ?? 0) * 100));
    const score = (k) => Math.round((lhr.categories[k]?.score ?? 0) * 100);
    const a = lhr.audits;
    rows.push({
      name,
      path: path.replace(/[A-Za-z0-9_-]{32}/, '{token}'),
      perf: score('performance'),
      perfRuns: allPerf.join('/'),
      a11y: score('accessibility'),
      bp: score('best-practices'),
      seo: score('seo'),
      fcp: a['first-contentful-paint']?.displayValue,
      lcp: a['largest-contentful-paint']?.displayValue,
      tbt: a['total-blocking-time']?.displayValue,
      cls: a['cumulative-layout-shift']?.displayValue,
      weight: a['total-byte-weight']?.displayValue,
      failed: Object.values(a)
        .filter((x) => x.score !== null && x.score < 0.9 && x.scoreDisplayMode === 'binary')
        .map((x) => x.id),
    });
    writeFileSync(`.lighthouse/${desktop ? 'desktop-' : ''}${name.replace(/\W+/g, '-').toLowerCase()}.json`, JSON.stringify(lhr));
  }
} finally {
  await chrome.kill();
}
console.log(`Lighthouse ${lhVersion()}, ${desktop ? 'desktop' : 'mobile'} preset, simulated throttling, median of ${RUNS} runs`);
console.log('| Page | Path | Perf (median) | Perf runs | A11y | Best pr. | SEO | FCP | LCP | TBT | CLS | Weight | Failed audits |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of rows)
  console.log(`| ${r.name} | \`${r.path}\` | ${r.perf} | ${r.perfRuns} | ${r.a11y} | ${r.bp} | ${r.seo} | ${r.fcp} | ${r.lcp} | ${r.tbt} | ${r.cls} | ${r.weight} | ${r.failed.join(', ') || '—'} |`);
