// Hopsira's own tool for cafes, until an owner dashboard exists. Talks to the running API with
// HOPSIRA_ADMIN_KEY from .env (or the environment).
//
//   node scripts/cafe.mjs create "Kahve Durağı" --email sahip@ornek.com [--pin 123456] [--prep 5] [--cutoff 04:00]
//   node scripts/cafe.mjs pin <slug> [--pin 123456]          new PIN, signs every device out
//   node scripts/cafe.mjs report <slug> [--month 2027-02] [--force]   run and send a monthly report now
//   node scripts/cafe.mjs report-due                          what the hourly job does
//
// The PIN and the printer key are shown once: only their hashes are stored.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const env = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(env)) process.loadEnvFile(env);

const api = process.env.API_INTERNAL_URL || `http://127.0.0.1:${process.env.API_PORT || 3001}`;
const key = process.env.HOPSIRA_ADMIN_KEY;
const [cmd, ...rest] = process.argv.slice(2);
const flag = (name) => {
  const i = rest.indexOf(`--${name}`);
  return i === -1 ? undefined : (rest[i + 1] ?? '');
};
const has = (name) => rest.includes(`--${name}`);
const first = rest.find((a) => !a.startsWith('--') && rest[rest.indexOf(a) - 1]?.startsWith('--') !== true) ?? rest[0];

if (!key || key.length < 24) {
  console.error('Set HOPSIRA_ADMIN_KEY (24 characters or more) in .env and restart the API.');
  process.exit(1);
}

async function post(path, body) {
  const res = await fetch(`${api}/api/v1${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error(`Failed (${res.status}):`, json);
    process.exit(1);
  }
  return json;
}

const web = `http://localhost:${process.env.WEB_PORT || 3000}`;
if (cmd === 'create' && first) {
  const made = await post('/admin/cafes', {
    name: first,
    ...(flag('email') ? { ownerEmail: flag('email') } : {}),
    ...(flag('pin') ? { pin: flag('pin') } : {}),
    ...(flag('slug') ? { slug: flag('slug') } : {}),
    ...(flag('prep') ? { defaultPrepMinutes: Number(flag('prep')) } : {}),
    ...(flag('cutoff') ? { dayCutoff: flag('cutoff') } : {}),
    ...(flag('pattern') ? { receiptPattern: flag('pattern') } : {}),
    checkCode: has('check-code'),
  });
  console.log(`Cafe:          ${made.name} (${made.slug})`);
  console.log(`Cashier panel: ${web}${made.panelPath}`);
  console.log(`PIN:           ${made.pin}`);
  console.log(`Guest QR page: ${web}${made.guestPath}`);
  console.log(`Printer key:   ${made.intakeKey}`);
  console.log('The PIN and the printer key are not shown again.');
} else if (cmd === 'pin' && first) {
  const r = await post(`/admin/cafes/${first}/pin`, flag('pin') ? { pin: flag('pin') } : {});
  console.log(`New PIN for ${r.slug}: ${r.pin} (every device is signed out)`);
} else if (cmd === 'report' && first) {
  const r = await post('/admin/reports/monthly/run', { slug: first, ...(flag('month') ? { month: flag('month') } : {}), force: has('force') });
  console.log(`${r.slug} ${r.month}: ${r.report.totalOrders} orders. ${r.sent ? `Sent to ${r.sentTo}` : `Not sent${r.error ? ` (${r.error})` : ' (already sent; use --force)'}`}`);
} else if (cmd === 'report-due') {
  console.log((await post('/admin/reports/monthly/run', {})).ran);
} else {
  console.error('Usage: node scripts/cafe.mjs create "<name>" [--email a@b] | pin <slug> | report <slug> [--month YYYY-MM] [--force] | report-due');
  process.exit(1);
}
