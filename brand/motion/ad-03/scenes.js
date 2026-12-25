// Ad 03, part 2: the phone and its screens, the review moment, the three "no"s, the end card and the captions.
// The phone shows real captures of the running site (assets/<lang>, made by capture.mjs). Drawn here: the camera view while
// scanning, the orange outlines, the brief darkening of a pressed button, and (Turkish cut) nothing else.
const PILL = { tr: [104, 327], en: [84, 337], ar: [70, 292] }[LANG];   // the status pill at the top of the games page, page px
const T = { entry: C.enters - 0.2, wait: C.sits - 0.12, hub: C.games, game: C.wait + 1.2, ready: C.rings, thanks: C.after + 0.9 };
const RINGS = [FLIP + 0.2, FLIP + 1.15, C.rings, C.rings + 0.85];

function phoneState(t) {
  if (t < C.print + 0.15) {                                       // the brand moment: the buzzer has turned into this phone
    if (t < FLIP) return null;
    return { x: 540, y: 985 + 1500 * ei(nm(t, C.print - 0.3, C.print + 0.1)), s: 0.6, sx: crit(t - FLIP, 16) };
  }
  if (t < C.scan + 0.15 || t >= C.no1 + 0.1) return null;
  const mid = [540, 850, 0.86], k = kf(t, [[C.scan + 0.15, [540, 2500, 0.5]], [C.scan + 0.75, [540, 1150, 0.5]], [C.enters - 0.45, [540, 1150, 0.5]],
    [C.enters - 0.05, mid], [C.wait - 0.1, mid], [C.wait + 0.3, [540, 1300, 1.5]], [C.wait + 1.0, [540, 1300, 1.5]], [C.wait + 1.35, mid],
    [C.up - 0.1, mid], [C.up + 0.35, [540, 1130, 0.47]], [C.phone - 0.1, [540, 1130, 0.47]], [C.phone + 0.4, mid],
    [C.after + 0.75, mid], [C.after + 1.2, [540, 1500, 1.5]], [C.no1 - 0.25, [540, 1500, 1.5]], [C.no1 + 0.1, [540, 3400, 1.5]]]);
  return { x: k[0], y: k[1], s: k[2], sx: 1 };
}
function phone(t) {
  const el = $('phone'), st = phoneState(t); disp(el, !!st); disp($('arcs'), !!st); if (!st) return;
  const env = RINGS.reduce((m, b) => Math.max(m, nm(t, b, b + 0.05) * (1 - nm(t, b + 0.5, b + 0.65))), 0);
  const buzz = 9 * Math.sin(t * 2 * Math.PI * 24) * env;
  const tr = `translate(${st.x - 540 + buzz}px,${st.y - 1107}px) scale(${st.s * st.sx},${st.s})`;
  el.style.transform = tr; $('arcs').style.transform = tr;
  let b = -9; for (const r of RINGS) if (t >= r) b = r;
  arcs.forEach((a, i) => {                                        // two rings each side, drawn outward with each buzz
    const k = i % 2, p = eo(nm(t, b + k * 0.08, b + 0.3 + k * 0.08)), q = ei(nm(t, b + 0.5, b + 0.72));
    show(a, p > 0 && q < 1);
    a.style.strokeDasharray = `${p * (1 - q)} 2`; a.style.strokeDashoffset = `${-(1 - p) * 0.5 - q * 0.5 * p}`;
  });
}

function img(el, on, x = 0, y = 0, s) {
  show(el, on); if (!on) return;
  if (s) src(el, s);
  el.style.transform = `translate(${x}px,${y}px)`;
}
const R = M.review, PRESS = [                                     // [time, x, y, w, h, radius] on the phone screen
  [T.wait, 40 * KP, M.track.y * KP + TOP, 310 * KP, 60 * KP, 28],
  [T.hub, M.games.x * KP, M.games.y * KP + TOP, M.games.width * KP, M.games.height * KP, 30],
  [C.after + 2.75, R.x * KP, R.y * KP + TOP, R.width * KP, R.height * KP, 40]];
function screens(t) {
  const brandPhone = t < C.print + 0.2, cam = $('sCam');
  show(cam, !brandPhone && t < T.entry + 0.45);
  if (!brandPhone && t < T.entry + 0.45) {
    cam.style.transform = `translateX(${-600 * push(t, T.entry)}px)`;
    const lock = crit(t - (C.enters - 0.5), 24);
    $('camF').style.transform = `scale(${1.12 - 0.12 * crit(t - C.scan - 0.8, 14) + 0.06 * lock * (1 - nm(t, C.enters - 0.5, C.enters - 0.3))})`;
    $('camL').style.transform = `translateY(${610 + 170 * Math.sin((t - C.scan) * 5.2)}px)`; $('camL').style.opacity = 1 - lock;
  }
  const e = t < C.enters + 0.3 ? 0 : t < C.enters + 0.55 ? 1 : t < C.enters + 0.8 ? 2 : 3;
  img($('sEntry'), t >= T.entry && t < T.wait + 0.45, 600 * (1 - push(t, T.entry)) - 600 * push(t, T.wait), TOP, `${A}entry_${e}.png`);
  img($('sWait'), brandPhone || (t >= T.wait && t < T.hub + 0.45), brandPhone ? 0 : 600 * (1 - push(t, T.wait)) - 600 * push(t, T.hub), TOP);
  const d = Math.min(0.5, (C.wait - T.hub - 0.4) / 2), endHub = GAMEPLAY ? T.game : T.ready;
  let sc = 640 * (eio(nm(t, T.hub + 0.3, T.hub + 0.3 + d)) - eio(nm(t, C.wait - 0.05 - d, C.wait - 0.05)));
  if (!GAMEPLAY) sc += 900 * eio(nm(t, C.wait + 1.3, T.ready - 0.2));            // no game clip in this language: keep browsing the list
  const hx = 600 * (1 - push(t, T.hub)) - (GAMEPLAY ? 600 * push(t, T.game) : 0), hy = TOP + 8 - sc;
  img($('sHub'), t >= T.hub && t < endHub + 0.45, hx, hy);
  const hl = $('hl'), g = crit(t - C.wait, 24), hlOn = t >= C.wait && t < C.wait + 1.25;
  show(hl, hlOn);
  if (hlOn) {
    hl.style.left = (PILL[0] - 7) * KP + 'px'; hl.style.top = 5 * KP + hy + 'px'; hl.style.width = (PILL[1] - PILL[0] + 14) * KP + 'px'; hl.style.height = 50 * KP + 'px';
    hl.style.transform = `scale(${1.1 - 0.1 * g})`; hl.style.opacity = Math.min(1, (t - C.wait) * 10) * (1 - nm(t, C.wait + 1.05, C.wait + 1.25));
  }
  const f = cl(Math.floor((t - T.game - 0.45) * 60), 0, 181);
  img($('sGame'), GAMEPLAY && t >= T.game && t < T.ready + 0.5, 600 * (1 - push(t, T.game)), TOP + 14, `../ad-02/assets/sl/g${String(f).padStart(3, '0')}.jpg`);
  const rd = $('sReady');                                         // the takeover floods the screen, as it does on the phone
  img(rd, t >= T.ready && t < T.thanks + 0.45, -600 * push(t, T.thanks), 0);
  rd.style.clipPath = t < T.ready + 0.5 ? `circle(${1500 * eo(nm(t, T.ready, T.ready + 0.45))}px at 300px 142px)` : 'none';
  img($('sThanks'), t >= T.thanks, 600 * (1 - push(t, T.thanks)), TOP);
  const pr = $('press'), hit = PRESS.find(q => t >= q[0] - 0.2 && t < q[0]);
  show(pr, !!hit);
  if (hit) {
    const [tp, x, y, w, h, r] = hit;
    pr.style.left = x + 'px'; pr.style.top = y + 'px'; pr.style.width = w + 'px'; pr.style.height = h + 'px'; pr.style.borderRadius = r + 'px';
    pr.style.opacity = 0.24 * eo(nm(t, tp - 0.2, tp - 0.12));
  }
}

// The QR stand on the counter (drawn), and the five stars over the thank-you screen (decoration, not a rating anyone gave).
function props(t) {
  const q = $('qr'), on = t >= C.scan && t < C.enters - 0.1; disp(q, on);
  if (on) { const p = crit(t - C.scan - 0.05, 15), o = ei(nm(t, C.enters - 0.5, C.enters - 0.12)); q.style.transform = `translateY(${-900 * o}px) scale(${0.6 + 0.4 * p})`; q.style.opacity = Math.min(1, p * 3); }
  const s0 = C.after + 1.75, out = ei(nm(t, C.no1 - 0.3, C.no1 - 0.05));
  for (let i = 0; i < 5; i++) {
    const el = $('st' + i), k = RTL ? 4 - i : i, p = crit(t - s0 - k * 0.09, 17); show(el, t >= s0 + k * 0.09 && out < 1);
    tf(el, 540 + (i - 2) * 158 - 65, 330 - 65 - 500 * out, p * (1 + 0.12 * Math.sin((t - s0) * 4 + i)), -40 * (1 - p));
  }
}

const NOT = [C.no1, C.no2, C.no3, C.relaxed];
function nos(t) {
  ['n1', 'n2', 'n3'].forEach((id, i) => {
    const el = $(id), a = NOT[i], on = t >= a && t < NOT[i + 1]; disp(el, on); if (!on) return;
    const ic = el.children[0], x = el.children[1], tx = el.children[2], p = crit(t - a, 15), xp = crit(t - a - 0.3, 20);
    const hit = 7 * Math.exp(-(t - a - 0.34) * 9) * Math.sin((t - a - 0.34) * 40) * (t > a + 0.34 ? 1 : 0);
    ic.style.transform = `rotate(${hit}deg) scale(${0.5 + 0.5 * p})`; ic.style.opacity = Math.min(1, p * 4);
    show(x, t >= a + 0.3); x.style.transform = `rotate(${-50 * (1 - xp)}deg) scale(${1.6 - 0.6 * xp})`;
    revT(tx, t, a + 0.1, NOT[i + 1] - 0.1, 0.3, 0.1);
  });
}
function endCard(t) {
  const mid = C.relaxed + (C.thats - C.relaxed) * 0.42;
  revT($('f1'), t, C.relaxed + 0.08, C.thats - 0.14); revT($('f2'), t, mid, C.thats - 0.1);
  revT($('cta'), t, C.thats + 0.65, 1e9, 0.32); revT($('handle'), t, C.thats + 0.9, 1e9, 0.32); revT($('pow'), t, C.thats + 1.15, 1e9, 0.32);
}

const CAPS = L.cap.map(([k, s]) => [C[k], s.replace(/\*(.+?)\*/g, '<span class="hi">$1</span>')]);
function caption(t) {
  const el = $('cap'), box = $('capIn');
  let i = -1; CAPS.forEach((c, j) => { if (t >= c[0] - 0.04) i = j; });
  const gone = nm(t, C.end + 0.25, C.end + 0.5); show(el, i >= 0 && gone < 1); if (i < 0) return;
  if (box.dataset.i !== String(i)) { box.dataset.i = String(i); box.innerHTML = CAPS[i][1]; }
  const p = crit(t - CAPS[i][0] + 0.04, 26);
  el.style.transform = `translateY(${22 * (1 - p)}px) scale(${0.94 + 0.06 * p})`; el.style.opacity = Math.min(1, p * 4) * (1 - gone);
}

window.DUR = DUR;
window.seek = t => {
  t = cl(t, 0, DUR - 1e-4); pend = [];
  bg(t); live(t); hook(t); brand(t); printer(t); tablet(t); screens(t); phone(t); props(t); nos(t); endCard(t); caption(t);
  return Promise.all(pend).then(() => 0);
};
window.ready = document.fonts.ready.then(() => Promise.all([document.fonts.load('800 100px Manrope'), document.fonts.load('700 50px Manrope'), document.fonts.load('700 50px Dubai').catch(() => 0)]))
  .then(init).then(() => window.seek(0));
