// Ad 02: window.seek(t) sets every style from t alone (seconds, 0 to 25). 120 BPM, a beat every 0.5 s.
// The phone shows real captures of the running site (assets/screens, assets/sl); the Wallet screens are
// captures of the landing page's simulation. Nothing on a screen is drawn here except the orange outline.
const DUR = 25, LK = 800 / 3416.05, LX = 140, LY = 780;
const HD = { x: LX + 473.95 * LK, y: LY + 750 * LK }, LR = 74.6 * LK;
const SX = 240, SY = 458, TOP = 56;                               // the screen on the page; real pages sit under the island
const S = (x, y, top = TOP) => ({ x: SX + x, y: SY + y + top });
const KP = 600 / 390, KH = 600 / 752;                             // page px and games-capture px to film px
const HOME = { x: 540, y: 392 };
const TAPS = [2.75, 3.0, 3.6, 3.85, 4.6, 7.0, 10.0, 10.55, 15.5, 17.0, 18.0];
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
  h(2.0, HOME, 22, 0.42, 200);
  h(2.5, P(300, 238.6 * KP), 22, 0.4, 150);                       // the number field
  h(3.5, P(300, 379 * KP), 22, 0.36, 110);                        // the check-code field
  h(4.5, P(300, 464.4 * KP), 22, 0.36, 100);                      // "Takip et"
  h(5.0, HOME, 22, 0.36, 60);
  h(5.55, P(300, 860), 22, 0.4, 160);
  h(6.3, P(300, 480), 22, 0.7, 0);                                // drag the page up
  h(6.8, P(300, (1033.6 - 430) * KP), 22, 0.34, 120);             // "Oyunlar"
  h(7.55, P(300, 900), 22, 0.4, 150);
  h(8.6, P(300, 420), 22, 1.0, 0);                                // drag through the list of games
  h(9.5, P(300, 900), 22, 0.6, 0);                                // and back to the top
  h(9.9, P(259, 464), 22, 0.34, 130);                             // "Oyna" on Snakes and Ladders
  h(10.5, P(455 * KH, 1051 * KH + 14), 22, 0.34, 120);            // "Zarı at"
  h(11.1, HOME, 22, 0.44, 120);
  h(15.3, P(314, 1108, 0), 22, 0.5, 220);                         // "Geliyorum"
  h(16.0, HOME, 22, 0.4, 100);
  h(16.75, P(300, 668, 0), 22, 0.42, 180);                        // "Apple Wallet'a ekle"
  h(17.75, P(538, 114, 0), 22, 0.42, 160);                        // "Ekle"
  h(19.0, P(244, 581, 0), 26, 0.5, 200);                          // into the sixth stamp
  h(21.3, P(86, 1159, 0), 14, 0, 0);                              // out of the notification
  h(21.75, { x: 540, y: 1107 }, 22, 0.4, 140);
  h(22.5, HD, LR, 0.5, 280);
  return Promise.all(jobs);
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
  img($('sGame'), t >= 10.1 && t < 14.0, 600 * (1 - push(t, 10.1)), TOP + 14, GAME[f]);
  const rd = $('sReady');                                         // the takeover floods the screen, as it does on the phone
  img(rd, t >= 13.5 && t < 15.95, -600 * push(t, 15.5), 0);
  rd.style.clipPath = t < 14.0 ? `circle(${1500 * eo(nm(t, 13.5, 13.95))}px at 300px 649px)` : 'none';
  img($('sAdd'), t >= 15.5 && t < 18.0, 600 * (1 - push(t, 15.5)), 0);
  img($('sWal'), t >= 18.0 && t < 20.7, 0, 0, t < 19.0 ? WAL.wallet : WAL.stamp);
  const up = eo(nm(t, 17.0, 17.4)), dn = ei(nm(t, 18.0, 18.3)), sh = $('sSheet');
  img(sh, t >= 17.0 && t < 18.3, 0, 1338 * (1 - up) + 1338 * dn);
  sh.style.clipPath = 'inset(72px 0 0 0 round 34px 34px 0 0)';
  show($('dim'), t >= 17.0 && t < 18.3); $('dim').style.opacity = 0.45 * up * (1 - dn);
  img($('sLock'), t >= 20.25, 0, -1338 * (1 - eo(nm(t, 20.25, 20.65))));
}

function phone(t) {
  const el = $('phone'), rise = 1700 * (1 - eo(nm(t, 1.5, 2.05)));
  const env = Math.max(nm(t, 13.5, 13.56) * (1 - nm(t, 13.95, 14.1)), nm(t, 14.5, 14.56) * (1 - nm(t, 14.95, 15.1)));
  const buzz = 9 * Math.sin(t * 2 * Math.PI * 24) * env, sc = 1 - ei(nm(t, 21.42, 21.75));
  show(el, t >= 1.5 && t < 21.75);
  el.style.transform = `translate(${buzz}px,${rise - 107 * (1 - sc) * 0}px) scale(${sc})`;
  arcs.forEach((a, i) => {                                        // two rings each side, drawn outward with each buzz
    const k = i % 2, b = t < 14.4 ? 13.5 : 14.5, p = eo(nm(t, b + k * 0.08, b + 0.3 + k * 0.08)), q = ei(nm(t, b + 0.5, b + 0.72));
    show(a, t >= 13.5 && t < 15.3 && p > 0 && q < 1);
    a.style.strokeDasharray = `${p * (1 - q)} 2`; a.style.strokeDashoffset = `${-(1 - p) * 0.5 - q * 0.5 * p}`;
  });
}

function text(t) {
  [['h1', -0.2], ['h2', 0.25], ['h3', 0.5]].forEach(([id, a], i) => revT($(id), t, a, 1.55 + i * 0.04));
  [['cA', 2.0, 4.5], ['cB', 4.75, 6.9], ['cC', 7.12, 13.3], ['cD', 13.6, 15.4], ['cE', 15.62, 17.9], ['cF', 18.1, 20.15], ['cG', 20.35, 21.6]]
    .forEach(([id, a, b]) => revT($(id), t, a, b));
  const logo = $('logo'), lh = $('lh'), li = $('li'), T = 22.5;
  show(logo, t >= T);
  lh.style.strokeDasharray = `${eo(nm(t, T, T + 0.34)) * 1.001} 2`; show(lh, t > T + 0.005);
  lts.forEach((p, j) => { const g = eo(nm(t, T + 0.1 + j * 0.06, T + 0.32 + j * 0.06)); p.setAttribute('transform', `scale(1 ${Math.max(g, 0.001)})`); show(p, g > 0); });
  show(li, t >= T + 0.5);
  revT($('claims'), t, T + 0.75, 1e9, 0.32); revT($('soon'), t, T + 1.25, 1e9, 0.32);
}

function dot(t) {
  const o = dotAt(t);
  let press = 1;
  for (const tp of TAPS) if (t >= tp) press = Math.min(press, 1 - 0.3 * Math.exp(-(t - tp) * 20) * Math.cos((t - tp) * 30));
  if (!o.air) { o.sx *= press; o.sy *= press; }
  drawDot(o, '#FF5A20');
  show($('dot'), !(t >= 19.0 && t < 21.3));
  const tp = [...TAPS].reverse().find(x => t >= x), ring = $('tap'), p = tp == null ? 1 : nm(t, tp, tp + 0.3), e = eo(p);
  show(ring, p < 1 && !o.air);
  const R = o.r + 54 * e; ring.style.width = ring.style.height = R * 2 + 'px'; ring.style.borderWidth = 8 * (1 - e) + 'px';
  ring.style.transform = `translate(${o.x - R}px,${o.y - R}px)`;
}

window.seek = t => { t = cl(t, 0, DUR - 1e-4); screens(t); phone(t); text(t); dot(t); };
window.ready = document.fonts.ready.then(() => document.fonts.load('800 100px Manrope')).then(init).then(() => window.seek(0));
