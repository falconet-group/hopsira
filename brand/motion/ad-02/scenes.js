// Ad 02: window.seek(t) sets every style from t alone (seconds, 0 to 25). 120 BPM, a beat every 0.5 s.
// The phone shows real captures of the running site (assets/screens, assets/sl); the Wallet screens are
// captures of the landing page's simulation. Nothing on a screen is drawn here except the orange outline and the brief darkening of a pressed button.
const DUR = 25, LK = 800 / 3416.05, LX = 140, LY = 780;
const HD = { x: LX + 473.95 * LK, y: LY + 750 * LK }, LR = 74.6 * LK;
const SX = 240, SY = 458, TOP = 56;                               // the screen on the page; real pages sit under the island
const S = (x, y, top = TOP) => ({ x: SX + x, y: SY + y + top });
const KP = 600 / 390, KH = 600 / 752;                             // page px and games-capture px to film px
const HOME = { x: 540, y: 392 };
const PRESS = [                                                   // [time, x, y, w, h, radius, colour] on the screen
  [4.6, 62, 724, 476, 92, 28], [7.0, 25, 912, 550, 147, 34], [10.1, 185, 495, 147, 70, 35], [15.5, 37, 1058, 526, 99, 50],
  [17.0, 38, 622, 524, 89, 18, '#fff'], [18.0, 500, 92, 76, 46, 12]];
const ENTRY = [], GAME = [], WAL = {};
let lts = [], arcs = [];

function init() {
  $('logoHost').outerHTML = LOGO_SVG;
  lts = [...document.querySelectorAll('#logo .lt')]; arcs = [...document.querySelectorAll('.arc')];
  const load = src => { const i = new Image(); i.src = src; return i.decode().then(() => src, () => src); };
  const jobs = [];
  for (let i = 0; i < 5; i++) { ENTRY[i] = `assets/screens/entry_${i}.png`; jobs.push(load(ENTRY[i])); }
  for (let i = 0; i < 182; i++) { GAME[i] = `assets/sl/g${String(i).padStart(3, '0')}.jpg`; jobs.push(load(GAME[i])); }
  for (const n of ['wallet', 'stamp']) { WAL[n] = `assets/screens/wallet_${n}.png`; jobs.push(load(WAL[n])); }
  for (const im of document.querySelectorAll('#scr img[src]')) jobs.push(im.decode().catch(() => 0));
  const P = (x, y, top) => S(x, y, top);
  const h = (t, p, r, d, hh) => HOPS.push({ t, x: p.x, y: p.y, r, d, h: hh });
  h(0, { x: 540, y: 1110 }, 40, 0, 0);
  h(21.6, { x: 540, y: 1107 }, 22, 0, 0);                        // back where the phone folds away
  h(22.5, HD, LR, 0.5, 280);
  return Promise.all(jobs);
}

// A notification banner, as an iPhone shows one over whatever is open: it drops from the top and settles.
// Drawn here (a simulation): first the order is ready during the game, then the reward over the Wallet card.
const BANS = [[13.0, 14.0, 'Hop! Sıran geldi. Sipariş 42 hazır.'], [20.25, 99, 'Ödülün hazır: 1 içecek bizden']];
function banner(t) {
  const el = $('ban'), b = BANS.find(q => t >= q[0] && t < q[1] + 0.14);
  show(el, !!b); if (!b) return;
  if ($('banT').textContent !== b[2]) $('banT').textContent = b[2];
  const y = -220 + 304 * crit(t - b[0], 13), pr = 1 - 0.035 * eo(nm(t, b[1] - 0.16, b[1] - 0.06));
  el.style.transform = `translateY(${y}px) scale(${pr})`; el.style.opacity = 1 - nm(t, b[1], b[1] + 0.14);
}

const push = (t, tp) => eo(nm(t, tp, tp + 0.4));
function img(el, on, x = 0, y = 0, src) {
  show(el, on); if (!on) return;
  if (src && el.dataset.s !== src) { el.src = src; el.dataset.s = src; }
  el.style.transform = `translate(${x}px,${y}px)`;
}

function screens(t) {
  const e = t < 2.75 ? 0 : t < 3.0 ? 1 : t < 3.6 ? 2 : t < 3.85 ? 3 : 4;
  img($('sEntry'), t < 5.05, -600 * push(t, 4.6), TOP, ENTRY[e]);
  img($('sWait'), t >= 4.6 && t < 7.45, 600 * (1 - push(t, 4.6)) - 600 * push(t, 7.0), TOP - 430 * KP * eio(nm(t, 5.6, 6.3)));
  const hx = 600 * (1 - push(t, 7.0)) - 600 * push(t, 10.1);
  const hy = TOP + 8 - 1180 * (eio(nm(t, 7.6, 8.6)) - eio(nm(t, 8.9, 9.5)));
  img($('sHub'), t >= 7.0 && t < 10.55, hx, hy);
  const hl = $('hl'), g = crit(t - 9.5, 26);
  show(hl, t >= 9.5 && t < 10.55);
  hl.style.left = '20px'; hl.style.top = hy + 258 + 'px'; hl.style.width = '560px'; hl.style.height = '262px';
  hl.style.transform = `translateX(${hx}px) scale(${1.08 - 0.08 * g})`;
  hl.style.clipPath = `inset(0 ${(1 - eo(nm(t, 9.5, 9.8))) * 100}% 0 0 round 30px)`;
  const f = cl(Math.floor((t - 10.6) * 60), 0, 181);
  img($('sGame'), t >= 10.1 && t < 14.5, 600 * (1 - push(t, 10.1)), TOP + 14, GAME[f]);
  const rd = $('sReady');                                         // the takeover floods the screen, as it does on the phone
  img(rd, t >= 14.0 && t < 15.95, -600 * push(t, 15.5), 0);
  rd.style.clipPath = t < 14.5 ? `circle(${1500 * eo(nm(t, 14.0, 14.45))}px at 300px 142px)` : 'none';
  img($('sAdd'), t >= 15.5 && t < 18.0, 600 * (1 - push(t, 15.5)), 0);
  img($('sWal'), t >= 18.0, 0, 0, t < 19.0 ? WAL.wallet : WAL.stamp);
  const up = eo(nm(t, 17.0, 17.4)), dn = ei(nm(t, 18.0, 18.3)), sh = $('sSheet');
  img(sh, t >= 17.0 && t < 18.3, 0, 1338 * (1 - up) + 1338 * dn);
  sh.style.clipPath = 'inset(72px 0 0 0 round 34px 34px 0 0)';
  show($('dim'), t >= 17.0 && t < 18.3); $('dim').style.opacity = 0.45 * up * (1 - dn);
  banner(t);
}

function phone(t) {
  const el = $('phone'), rise = 1700 * (1 - eo(nm(t, 1.5, 2.05)));
  const env = Math.max(nm(t, 13.0, 13.06) * (1 - nm(t, 13.45, 13.6)), nm(t, 14.5, 14.56) * (1 - nm(t, 14.95, 15.1)));
  const buzz = 9 * Math.sin(t * 2 * Math.PI * 24) * env, sc = 1 - ei(nm(t, 21.42, 21.75));
  show(el, t >= 1.5 && t < 21.75);
  el.style.transform = `translate(${buzz}px,${rise - 107 * (1 - sc) * 0}px) scale(${sc})`;
  arcs.forEach((a, i) => {                                        // two rings each side, drawn outward with each buzz
    const k = i % 2, b = t < 14.4 ? 13.0 : 14.5, p = eo(nm(t, b + k * 0.08, b + 0.3 + k * 0.08)), q = ei(nm(t, b + 0.5, b + 0.72));
    show(a, t >= 13.0 && t < 15.3 && p > 0 && q < 1);
    a.style.strokeDasharray = `${p * (1 - q)} 2`; a.style.strokeDashoffset = `${-(1 - p) * 0.5 - q * 0.5 * p}`;
  });
}

function text(t) {
  [['h1', -0.2], ['h2', 0.25], ['h3', 0.5]].forEach(([id, a], i) => revT($(id), t, a, 1.55 + i * 0.04));
  [['cA', 2.0, 4.5], ['cB', 4.75, 6.9], ['cC', 7.12, 12.9], ['cD', 13.1, 15.4], ['cE', 15.62, 17.9], ['cF', 18.1, 20.15], ['cG', 20.35, 21.6]]
    .forEach(([id, a, b]) => revT($(id), t, a, b));
  const logo = $('logo'), lh = $('lh'), li = $('li'), T = 22.5;
  show(logo, t >= T);
  lh.style.strokeDasharray = `${eo(nm(t, T, T + 0.34)) * 1.001} 2`; show(lh, t > T + 0.005);
  lts.forEach((p, j) => { const g = eo(nm(t, T + 0.1 + j * 0.06, T + 0.32 + j * 0.06)); p.setAttribute('transform', `scale(1 ${Math.max(g, 0.001)})`); show(p, g > 0); });
  show(li, t >= T + 0.5);
  revT($('claims'), t, T + 0.75, 1e9, 0.32); revT($('soon'), t, T + 1.25, 1e9, 0.32);
}

// The dot only opens and closes the film. Nothing hovers over the phone: the screen reacts on its own,
// and a button darkens for a moment before the page answers, as it does under a real finger.
function dot(t) {
  const o = dotAt(t), k = t < 2 ? 1 - ei(nm(t, 1.3, 1.55)) : eo(nm(t, 21.68, 21.8));
  o.sx *= k; o.sy *= k;
  drawDot(o, '#FF5A20');
  show($('dot'), k > 0.001);
  const pr = $('press'), hit = PRESS.find(q => t >= q[0] - 0.2 && t < q[0]);
  show(pr, !!hit); if (!hit) return;
  const [tp, x, y, w, hh, r, c] = hit; pr.style.background = c || '#000';
  pr.style.left = x + 'px'; pr.style.top = y + 'px'; pr.style.width = w + 'px'; pr.style.height = hh + 'px';
  pr.style.borderRadius = r + 'px'; pr.style.opacity = 0.22 * eo(nm(t, tp - 0.2, tp - 0.12));
}

window.seek = t => { t = cl(t, 0, DUR - 1e-4); screens(t); phone(t); text(t); dot(t); };
window.ready = document.fonts.ready.then(() => document.fonts.load('800 100px Manrope')).then(init).then(() => window.seek(0));
