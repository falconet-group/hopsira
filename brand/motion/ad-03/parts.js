// Ad 03, part 1: set-up, the café opening, the brand moment, the printer and the counter tablet.
// Everything is set from t alone (seconds into the film); the times come from the voice-over cues in copy.js.
const LANG = new URLSearchParams(location.search).get('lang') || 'tr';
const L = COPY[LANG], C = L.cue, M = META[LANG], A = `assets/${LANG}/`, RTL = L.dir === 'rtl';
const DUR = +(C.end + 1.8).toFixed(2);
const NAVY = '#14143C', OR = '#FF5A20', PAP = '#F7F6F2';
const KP = 600 / 390, TOP = 56;                                   // page px to phone-screen px
// The counter tablet shows the real cashier panel in dark mode (capture-kasa.mjs). It has Turkish and English only: the Arabic cut uses the English one.
const KL = KASA[LANG] ? LANG : 'en', KA = `assets/${KL}/`, K = KASA[KL], KS = 840 / K.view.width;   // panel page px to tablet-screen px
const FLIP = C.meet2 + 1.0;                                       // the buzzer turns into the phone
const GAMEPLAY = LANG === 'tr';                                   // the recorded game is in Turkish, so only the Turkish cut enters it
let lts = [], arcs = [], pend = [];

const src = (el, s) => { if (el.dataset.s !== s) { el.dataset.s = s; el.src = s; pend.push(el.decode().catch(() => 0)); } };
const tf = (el, x, y, s = 1, r = 0, sx = 1) => { el.style.transform = `translate(${x}px,${y}px) rotate(${r}deg) scale(${s * sx},${s})`; };
const tfc = (el, x, y, s = 1, r = 0) => { el.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%) rotate(${r}deg) scale(${s})`; };
const disp = (el, on) => { el.style.display = on ? '' : 'none'; };        // for a group: hidden children must not show through
const push = (t, tp) => eo(nm(t, tp, tp + 0.4));
// Eased keyframes: pts is [[time, [values]], ...]; holds before the first and after the last.
function kf(t, pts) {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t < pts[i][0]) {
    const p = eio(nm(t, pts[i - 1][0], pts[i][0]));
    return pts[i][1].map((v, j) => lerp(pts[i - 1][1][j], v, p));
  }
  return pts[pts.length - 1][1];
}
const STAR = 'M12 1.8l3.1 6.6 7.2.9-5.3 5 1.4 7.1L12 17.9l-6.4 3.5L7 14.3l-5.3-5 7.2-.9z';
const XB = (bg, fg) => `<svg class="x" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="${bg}"/><path d="m7.6 7.6 8.8 8.8m0-8.8-8.8 8.8" stroke="${fg}" stroke-width="2.8" stroke-linecap="round"/></svg>`;
const person = (x, y, c) => `<circle cx="${x}" cy="${y}" r="5.2" fill="${c}"/><path d="M${x - 8.5} ${y + 24}v-6a8.5 8.5 0 0 1 17 0v6z" fill="${c}"/>`;
const ICON = [
  fg => `<rect x="5" y="5" width="44" height="44" rx="13" fill="${fg}"/><circle cx="27" cy="29" r="12" fill="none" stroke="${OR}" stroke-width="3.4"/><circle cx="27" cy="11.5" r="2.6" fill="${OR}"/>`,
  fg => person(11, 14, fg) + person(43, 14, fg) + person(27, 9, OR) + person(18, 27, OR) + person(36, 27, fg),
  fg => `<rect x="5" y="5" width="44" height="44" rx="13" fill="${fg}"/><path d="M27 14v17m-7.5-7.5L27 31l7.5-7.5M17 39h20" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`,
];

function init() {
  const film = $('film'); film.style.fontFamily = L.font; if (RTL) film.classList.add('rtl');
  document.documentElement.lang = LANG;
  for (const id of ['hd1', 'hd2', 'f1', 'f2', 'cta', 'cap', 'b1', 'b2', 'b3', 'b4']) $(id).dir = L.dir;
  $('logoHost').outerHTML = LOGO_SVG;
  const hd = document.createElementNS('http://www.w3.org/2000/svg', 'circle');           // the dot under the h, as in the logo file
  hd.id = 'lhd'; hd.setAttribute('cx', '473.95'); hd.setAttribute('cy', '-77'); hd.setAttribute('r', '74.6'); hd.setAttribute('fill', OR);
  $('logo').appendChild(hd);
  lts = [...document.querySelectorAll('#logo .lt')]; arcs = [...document.querySelectorAll('.arc')];
  let q = '';                                                      // the QR-like pattern (an illustration, not a working code)
  for (let r = 0; r < QN; r++) for (let c = 0; c < QN; c++) if (qrOn(c, r)) q += `M${c} ${r}h1v1h-1z`;
  for (const id of ['qrS', 'camS']) $(id).innerHTML = `<path d="${q}" fill="${NAVY}"/><circle cx="11.5" cy="11.5" r="1.7" fill="${OR}"/>`;
  for (const id of ['b1', 'b2', 'b3', 'b4']) $(id).textContent = L.ask;
  $('hd1').textContent = L.head[0]; $('hd2').textContent = L.head[1]; $('rcL').textContent = L.order;
  $('f1').textContent = L.fin[0]; $('f2').textContent = L.fin[1]; $('cta').textContent = L.cta;
  $('stars').innerHTML = [0, 1, 2, 3, 4].map(i => `<svg class="star" id="st${i}" viewBox="0 0 24 24"><path d="${STAR}" fill="#FFD23F" stroke="#fff" stroke-width="1.1" stroke-linejoin="round"/></svg>`).join('');
  ['n1', 'n2', 'n3'].forEach((id, i) => {
    const dark = i !== 1, fg = dark ? '#34347C' : NAVY;
    $(id).innerHTML = `<svg class="ic" viewBox="0 0 54 54">${ICON[i](fg)}</svg>${XB(OR, '#fff')}<div class="t tx" dir="${L.dir}" style="color:${dark ? '#fff' : NAVY}">${L.no[i]}</div>`;
  });
  const jobs = [];
  for (const [id, f] of [['sWait', 'wait_full'], ['sHub', 'hub'], ['sReady', 'ready'], ['sThanks', 'thanks']]) { $(id).src = A + f + '.png'; jobs.push($(id).decode().catch(() => 0)); }
  for (const f of ['entry_0', 'entry_1', 'entry_2', 'entry_3', 'kasa_before', 'kasa_new', 'kasa_ready']) { const i = new Image(); i.src = (f[0] === 'k' ? KA : A) + f + '.png'; jobs.push(i.decode().catch(() => 0)); }
  return Promise.all(jobs);
}

// Background colour, changed by a circle that opens from a point.
const BG = [[0, NAVY, 540, 960], [C.meet, NAVY, 540, 1300], [C.print, OR, 540, 400], [C.scan, PAP, 540, 620], [C.rings, NAVY, 540, 850],
  [C.after + 0.9, OR, 540, 1000], [C.no1, NAVY, 540, 640], [C.no2, PAP, 540, 640], [C.no3, NAVY, 540, 640], [C.relaxed, PAP, 540, 900]];
function bg(t) {
  let i = 0; while (i + 1 < BG.length && t >= BG[i + 1][0]) i++;
  const b = BG[i], p = BG[Math.max(0, i - 1)];
  $('bg0').style.background = p[1]; $('bg1').style.background = b[1];
  $('bg1').style.clipPath = `circle(${i ? 2400 * eo(nm(t, b[0], b[0] + 0.55)) : 0}px at ${b[2]}px ${b[3]}px)`;
}

// The café opening (generated footage, assets/live): she asks, he is swamped, then she is at her table with her phone.
function live(t) {
  const el = $('live'), on = t < C.meet + 0.6; show(el, on); show($('shade'), on); if (!on) return;
  let k = 'a', t0 = 0, ct = 0.2 + t;
  if (t >= C.let) { k = 'c'; t0 = C.let; ct = 1.7 + (t - C.let) * 1.45; }
  else if (t >= C.q2) { k = 'b'; t0 = C.q2; ct = 3.05 + (t - C.q2); }
  src(el, `assets/live/frames/${k}${String(cl(Math.floor(ct * 24), 0, 120)).padStart(3, '0')}.jpg`);
  el.style.transform = `scale(${1.05 + 0.05 * nm(t, t0, t0 + 3) + (t0 > 0 ? 0.07 * (1 - eo(nm(t, t0, t0 + 0.3))) : 0)})`;
}
const BUB = [['b1', 0.5, 70, 290, -5], ['b2', 1.15, 480, 610, 4], ['b3', 1.75, 110, 1160, -3]];
function hook(t) {
  const out = ei(nm(t, C.let - 0.14, C.let + 0.06));
  BUB.forEach(([id, a, x, y, r]) => {
    const el = $(id), p = crit(t - a, 20); show(el, t >= a && out < 1);
    tf(el, RTL ? 1080 - x - el.offsetWidth : x, y - 500 * out, 0.4 + 0.6 * p, r); el.style.opacity = Math.min(1, p * 3);
  });
  const b = $('b4'), p = crit(t - C.q2, 18); show(b, t >= C.q2 && out < 1);
  tfc(b, 540, 1200 - 800 * out, 0.3 + 0.7 * p, -5 + 3 * p);
  revT($('hd1'), t, C.let + 0.05, C.meet - 0.12); revT($('hd2'), t, C.let + 0.2, C.meet - 0.08);
}

// The logo writes on: reversed (white letters) on navy for the brand moment, ink on paper for the end card.
function logoAt(t, T, x, y, w, ink, o = 1) {
  const logo = $('logo'), lh = $('lh');
  logo.style.left = x + 'px'; logo.style.top = y + 'px'; logo.style.width = w + 'px'; logo.style.height = w * 1067 / 3416.05 + 'px';
  logo.style.opacity = o; lh.style.stroke = ink;
  lh.style.strokeDasharray = `${eo(nm(t, T, T + 0.34)) * 1.001} 2`; show(lh, t > T + 0.005);
  lts.forEach((p, j) => { const g = eo(nm(t, T + 0.1 + j * 0.06, T + 0.32 + j * 0.06)); p.style.fill = ink; p.setAttribute('transform', `scale(1 ${Math.max(g, 0.001)})`); show(p, g > 0); });
  $('lhd').setAttribute('r', 74.6 * crit(t - T - 0.3, 20)); $('li').setAttribute('r', 74.6 * crit(t - T - 0.5, 20));
}
function brand(t) {
  const a = C.meet + 0.15, logo = $('logo');
  if (t >= C.thats) { disp(logo, true); logoAt(t, C.thats, 140, 700, 800, NAVY); }
  else if (t >= a && t < C.print + 0.05) { disp(logo, true); logoAt(t, a, 160, 330, 760, '#fff', 1 - nm(t, C.print - 0.2, C.print)); }
  else disp(logo, false);
  const bz = $('buz'), b0 = C.meet + 0.5, on = t >= b0 && t < FLIP; show(bz, on);
  if (on) {
    const sh = 5 * Math.sin(t * 2 * Math.PI * 9) * nm(t, C.meet2, C.meet2 + 0.1) * (1 - nm(t, FLIP - 0.3, FLIP - 0.16));
    bz.style.transform = `rotate(${sh}deg) scale(${crit(t - b0, 16) * (1 - eo(nm(t, FLIP - 0.16, FLIP)))},${crit(t - b0, 16)})`;
    $('buzL').setAttribute('opacity', Math.sin(t * 2 * Math.PI * 3) > 0 ? 1 : 0.25);
  }
}

// The till printer (drawn) prints the receipt; the order number lands on the cashier panel (real captures: before the order and with it).
function printer(t) {
  const on = t >= C.print - 0.02 && t < C.scan + 0.2, out = 1500 * ei(nm(t, C.scan - 0.22, C.scan + 0.12));
  for (const id of ['prn', 'rcClip']) disp($(id), on);
  const pr = crit(t - C.print, 16), u = nm(t, C.print + 0.3, C.print + 1.7) * 7, st = Math.floor(u) + eo(cl((u % 1) * 2.4));
  tf($('prn'), 0, -out - 700 * (1 - pr)); $('prnL').style.opacity = Math.sin(t * 2 * Math.PI * 4) > 0 ? 1 : 0.3;
  tf($('rcClip'), 0, -out); tf($('rc'), 0, -400 + 400 * Math.min(1, st / 7));
  // the chip flies from the receipt to where the new order's number appears on the panel (the tablet is at 0.92 here)
  const land = C.lands + 0.5, cx = 540 + (20 + (K.num.x + K.num.w / 2) * KS - 440) * 0.92, ty = 850 + (20 + (K.num.y + K.num.h / 2) * KS) * 0.92;
  const ch = $('chip'), fly = eio(nm(t, C.lands + 0.12, land));
  show(ch, on && t >= C.lands + 0.12 && t < land + 0.02);
  tf(ch, lerp(540, cx, fly) - 95, lerp(718, ty, fly) - 65 - 170 * Math.sin(fly * Math.PI), 1 - 0.6 * fly, -8 * Math.sin(fly * Math.PI));
  const ok = $('okb'), k = crit(t - C.nobody - 0.1, 18); show(ok, on && t >= C.nobody + 0.1);
  tf(ok, (RTL ? 60 : 890), 800 - out, k, -30 * (1 - k));
}
// After "Ready" the order moves to the panel's lower list, so the page is scrolled until that tile is fully in view.
const SCROLL = Math.max(0, (K.readyTile.y + K.readyTile.h + 18) * KS - 520);
function tablet(t) {
  const el = $('tab'), s3 = t < C.scan + 0.2, tap = C.taps + 0.55;
  let y;
  if (s3) y = 850 + 1300 * (1 - eo(nm(t, C.print + 0.7, C.print + 1.2))) + 1500 * ei(nm(t, C.scan - 0.22, C.scan + 0.12));
  else y = 250 - 1000 * (1 - eo(nm(t, C.up, C.up + 0.45))) - 1000 * ei(nm(t, C.phone - 0.04, C.phone + 0.3));
  const on = s3 ? t >= C.print + 0.7 : t >= C.up && t < C.phone + 0.3; disp(el, on); if (!on) return;
  tf(el, 0, y, s3 ? 0.92 : 1);
  const a = s3 ? C.lands + 0.5 : tap + 0.06;                          // the screen changes: the order arrives / the panel answers the tap
  const sc = s3 ? 0 : SCROLL * eio(nm(t, a, a + 0.4));
  const mix = s3 ? nm(t, a, a + 0.14) : nm(sc, SCROLL * 0.5, SCROLL * 0.72);     // the new state fades in (once today's totals have left the screen)
  src($('tl'), KA + (s3 ? 'kasa_before' : 'kasa_new') + '.png'); src($('tl2'), KA + (s3 ? 'kasa_new' : 'kasa_ready') + '.png');
  tf($('tl'), 0, -sc); tf($('tl2'), 0, -sc); $('tl2').style.opacity = mix;
  const r = s3 ? K.tile : K.readyTile, hl = $('thl'), h0 = s3 ? a + 0.1 : a + 0.34;
  show(hl, t >= h0); hl.style.left = r.x * KS - 7 + 'px'; hl.style.top = r.y * KS - 7 - sc + 'px'; hl.style.width = r.w * KS + 14 + 'px'; hl.style.height = r.h * KS + 14 + 'px';
  hl.style.opacity = (1 - 0.75 * nm(t, h0 + 1.2, h0 + 1.8)) * Math.min(1, (t - h0) * 8);
  tf(hl, 0, 0, 1.06 - 0.06 * crit(t - h0, 22));
  const b = K.readyBtn, pr = $('tpress'), rp = $('trip'), bx = b.x * KS, by = b.y * KS, bw = b.w * KS, bh = b.h * KS;
  show(pr, !s3 && t >= tap - 0.2 && t < tap + 0.08);
  pr.style.left = bx + 'px'; pr.style.top = by + 'px'; pr.style.width = bw + 'px'; pr.style.height = bh + 'px'; pr.style.borderRadius = bh / 2 + 'px';
  pr.style.opacity = 0.28 * eo(nm(t, tap - 0.2, tap - 0.1));
  const g = eo(nm(t, tap - 0.05, tap + 0.5)), d = 60 + 260 * g; show(rp, !s3 && t >= tap - 0.05 && t < tap + 0.5);
  rp.style.left = bx + bw / 2 - d / 2 + 'px'; rp.style.top = by + bh / 2 - d / 2 - sc + 'px'; rp.style.width = rp.style.height = d + 'px'; rp.style.opacity = 1 - g;
}
