// The film: window.seek(t) sets every style from t alone (seconds, 0 to 20). 120 BPM, a beat every 0.5 s.
const LK = 800 / 3416.05, LX = 140, LY = 780;                     // logo scale and place on the page
const HD = { x: LX + 473.95 * LK, y: LY + 750 * LK }, ID = { x: LX + 2411.3 * LK, y: LY + 74.6 * LK }, LR = 74.6 * LK;
const S0 = 165 / 520;                                             // "42" inside the third shout line
const M = {};                                                     // measurements taken once, after the font loads
let letters = [], mods = [], lts = [], arcs = [], exts = [];

function init() {
  $('logoHost').outerHTML = LOGO_SVG;
  lts = [...document.querySelectorAll('#logo .lt')];
  arcs = [...document.querySelectorAll('.arc')];
  exts = [...document.querySelectorAll('.ext')];
  const cv = document.createElement('canvas').getContext('2d');
  const tw = (s, px, w = 800) => { cv.font = `${w} ${px}px Manrope`; return cv.measureText(s).width; };
  const word = 'Introducing', ws = [...word].map(ch => tw(ch, 92, 600));
  let x = (1080 - ws.reduce((a, b) => a + b, 0)) / 2;
  letters = [...word].map((ch, i) => {
    const s = document.createElement('span'); s.textContent = ch; s.style.left = x + 'px';
    $('intro').appendChild(s); const o = { el: s, x: x + ws[i] / 2 }; x += ws[i]; return o;
  });
  M.w42 = $('n42').getBoundingClientRect().width;
  M.sh1 = $('sh1').getBoundingClientRect().width; M.sh2 = $('sh2').getBoundingClientRect().width;
  M.num3x = 70 + M.w42 * S0 + 44; M.num3 = $('num3').getBoundingClientRect().width;
  M.w4 = tw('4', 150) * 0.98; M.w2 = tw('2', 150) * 0.98;
  for (let r = 0; r < QN; r++) for (let c = 0; c < QN; c++) {
    const el = document.createElement('i'); el.style.left = c * QC + 'px'; el.style.top = r * QC + 'px';
    $('qr').appendChild(el);
    mods.push({ el, on: qrOn(c, r), cy: QY + r * QC + QC / 2, dn: Math.hypot(c - 11, r - 11) / 15.6 });
  }
  const cx0 = 188 + 12, cy = 912;
  HOPS.push(
    { t: -1, x: HD.x, y: -80, r: LR, d: 0, h: 0 },
    { t: 0.5, x: HD.x, y: HD.y, r: LR, d: 0.42, h: 0 },
    { t: 1.0, x: HD.x, y: HD.y, r: LR, d: 0.3, h: 90 },
    { t: 2.0, x: 70 + M.sh1 - 30, y: 560 - 14, r: 26, d: 0.5, h: 330 },
    { t: 2.5, x: 70 + M.sh2 - 36, y: 700 - 14, r: 30, d: 0.3, h: 120 },
    { t: 3.0, x: M.num3x + M.num3 - 44, y: 880 - 14, r: 34, d: 0.3, h: 140 },
    { t: 3.95, x: 540, y: 1180, r: 40, d: 0.42, h: 260 },
    { t: 5.0, x: 540, y: 860, r: 44, d: 0, h: 0 },
    { t: 5.5, x: 540, y: 860, r: 44, d: 0.28, h: 70 },
    { t: 7.5, x: cx0, y: cy, r: 22, d: 0.42, h: 330 },
    { t: 8.5, x: cx0 + M.w4, y: cy, r: 22, d: 0.16, h: 46 },
    { t: 9.0, x: cx0 + M.w4 + M.w2, y: cy, r: 22, d: 0.16, h: 46 },
    { t: 10.0, x: 230, y: 1150, r: 30, d: 0.4, h: 210 },
    { t: 11.5, x: 540, y: 1010, r: 36, d: 0.5, h: 300 },
    { t: 13.5, x: 540, y: 1010, r: 36, d: 0.28, h: 80 },
    { t: 16.0, x: 540, y: 1400, r: 44, d: 0.3, h: 130 },
    { t: 17.0, x: 540, y: 1400, r: 44, d: 0.28, h: 70 },
    { t: 17.5, x: 540, y: 1480, r: 52.8, d: 0, h: 0 },
    { t: 18.5, x: ID.x, y: ID.y, r: LR, d: 0.5, h: 380 },
    { t: 19.0, x: HD.x, y: HD.y, r: LR, d: 0.26, h: 170 });
}

function title(t) {                                               // bars 1, 2 and 10
  const intro = $('intro'), logo = $('logo');
  if (t < 2) { rev(intro, eo(nm(t, 0, 0.35))); letters.forEach(l => { l.el.style.transform = 'none'; }); }
  else {
    intro.style.transform = 'none'; intro.style.clipPath = 'none'; show(intro, t < 2.5);
    letters.forEach((l, i) => {                                   // the title breaks apart, away from the dot
      const e = eo(nm(t, 2 + i * 0.006, 2.42 + i * 0.006)), a = Math.atan2(-260, l.x - 540) + (i % 2 ? 0.25 : -0.25);
      l.el.style.transform = `translate(${Math.cos(a) * 1500 * e}px,${Math.sin(a) * 1500 * e}px) rotate(${(i % 2 ? 70 : -70) * e}deg)`;
    });
  }
  const end = t >= 17.9;
  show(logo, t < 2.55 || end);
  logo.style.clipPath = t < 1.9 ? `inset(-40% ${(1 - eo(nm(t, 0.05, 0.45))) * 100}% -40% -5%)` : 'none';
  const lh = $('lh'), parts = [lh, ...lts];
  parts.forEach((p, j) => {
    if (end) {                                                    // write on: the h draws, each letter grows from the baseline
      if (j === 0) { p.setAttribute('transform', ''); p.style.strokeDasharray = `${eo(nm(t, 18.0, 18.34)) * 1.001} 2`; show(p, t > 18.005); }
      else { const g = eo(nm(t, 18.04 + j * 0.06, 18.26 + j * 0.06)); p.setAttribute('transform', `scale(1 ${Math.max(g, 0.001)})`); show(p, g > 0); }
    } else {
      const e = eo(nm(t, 2 + j * 0.02, 2.46 + j * 0.02));
      p.style.strokeDasharray = 'none'; show(p, true);
      p.setAttribute('transform', `translate(${(j % 2 ? 260 : -260) * e} ${5600 * e})`);
    }
  });
  const li = $('li'), e = eo(nm(t, 2.1, 2.56));
  li.setAttribute('transform', end ? '' : `translate(${200 * e} ${5600 * e})`);
  show(li, end ? t >= 18.5 : true);
  revT($('soon'), t, 19.0, 1e9, 0.32);
}

function shout(t) {                                               // bar 2: "42 numara!" three times, then only "42"
  const out = ei(nm(t, 3.5, 3.8));
  [['sh1', 2.0, -1], ['sh2', 2.5, 1]].forEach(([id, t0, dir]) => {
    const el = $(id), p = eo(nm(t, t0, t0 + 0.18)), d = 1.15 * (1 - p);
    el.style.transform = `translate(${dir * 1400 * out}px,${d}em)`; el.style.clipPath = `inset(0 -200px ${d}em -200px)`;
    show(el, p > 0 && out < 1);
  });
  const p3 = eo(nm(t, 3.0, 3.18)), d3 = 1.15 * (1 - p3), n3 = $('num3');
  n3.style.left = M.num3x + 'px'; n3.style.transform = `translate(${1400 * out}px,${d3}em)`;
  n3.style.clipPath = `inset(0 -200px ${d3}em -200px)`; show(n3, p3 > 0 && out < 1);
  const n = $('n42'), goo = $('goo'), g = $('gdot');
  const mv = eio(nm(t, 3.5, 3.95)), melt = nm(t, 4.0, 4.5), me = melt * melt * (3 - 2 * melt);
  let sc = lerp(S0, 1, mv), x = lerp(70, 540 - M.w42 / 2, mv), y = lerp(880, 600, mv) + 520 * S0 * d3 / 1.15;
  const dy = dotY(t), k = lerp(1, 0.03, me);                       // the digits are pulled into the dot
  x = 540 + (x - 540) * k; y = dy + (y - dy) * k; sc *= k;
  n.style.transform = `translate(${x}px,${y}px) scale(${sc})`;
  n.style.clipPath = t < 3.4 ? `inset(0 -200px ${520 * (1 - p3)}px -200px)` : 'none';
  n.style.color = mix(INK, ORANGE, nm(t, 4.0, 4.12));
  show(n, p3 > 0 && t < 4.5);
  const gooOn = t >= 4.0 && t < 4.56;
  goo.style.filter = gooOn ? 'url(#fgoo)' : 'none';
  $('fgoob').setAttribute('stdDeviation', 20 * nm(t, 4.0, 4.12));
  const r = dotR(t);
  g.style.width = g.style.height = r * 2 + 'px'; g.style.transform = `translate(${540 - r}px,${dy - r}px)`;
  show(g, gooOn);
}
const dotR = t => lerp(40, 96, eio(nm(t, 4.0, 4.5)));
const dotY = t => lerp(1180, 1010, eio(nm(t, 4.0, 4.5)));

function qr(t) {                                                  // bars 3 and 4
  const q = $('qr'), on = t >= 5.0 && t < 7.24; show(q, on);
  if (on) {
    const ly = lerp(QY - 24, QY + 644 + 24, nm(t, 6.5, 7.0)), scanning = t >= 6.5 && t < 7.0;
    for (const m of mods) {
      const pa = eo(nm(t, 5.0 + m.dn * 0.3, 5.26 + m.dn * 0.3)), pc = eo(nm(t, 7.0 + (1 - m.dn) * 0.08, 7.2 + (1 - m.dn) * 0.08));
      let s, c;
      if (m.on) { s = 1.04; c = scanning && Math.abs(m.cy - ly) < 30 ? mix(ORANGE, ORANGE, 0) : mix(ORANGE, INK, pa); }
      else { s = 1.04 * Math.max(1 - pa, pc); c = t < 7 ? mix(ORANGE, ORANGE, 0) : mix(INK, INK, 0); }
      m.el.style.transform = `scale(${s})`; m.el.style.background = c;
    }
  }
  const off = 150 * (1 - eo(nm(t, 6.0, 6.25))) + 700 * ei(nm(t, 7.0, 7.25)), bs = t >= 6.0 && t < 7.25;
  [[174 - off, 494 - off], [796 + off, 494 - off], [174 - off, 1116 + off], [796 + off, 1116 + off]].forEach(([x, y], i) => {
    const b = $('b' + i); b.style.transform = `translate(${x}px,${y}px)`; show(b, bs);
  });
  const sc = $('scan'), sy = lerp(QY - 24, QY + 644 + 24, nm(t, 6.5, 7.0));
  sc.style.transform = `translateY(${sy}px) scaleX(${eo(nm(t, 6.44, 6.6)) * (1 - ei(nm(t, 6.9, 7.02)))})`;
  show(sc, t >= 6.44 && t < 7.02);
  revT($('capQr'), t, 5.0, 7.0);
}

function field(t) {                                               // bars 4 to 6: the field, the button, the phone
  const p = eo(nm(t, 7.22, 7.5)), q = eo(nm(t, 11.0, 11.45)), card = $('card');
  const cx = lerp(lerp(218, 110, p), 302, q), cy = lerp(lerp(538, 760, p), 540, q);
  const cw = lerp(lerp(644, 860, p), 476, q), ch = lerp(lerp(644, 240, p), 220, q);
  Object.assign(card.style, { left: cx + 'px', top: cy + 'px', width: cw + 'px', height: ch + 'px',
    borderRadius: lerp(lerp(6, 44, p), 36, q) + 'px', background: mix(INK, WHITE, p) });
  show(card, t >= 7.22 && t < 17.86);
  $('digits').style.left = lerp(62, (cw - 16 - M.w4 - M.w2) / 2, q) + 'px';
  [['d4', 8.42, M.w4], ['d2', 8.92, M.w2]].forEach(([id, t0, w]) => {
    const g = eo(nm(t, t0, t0 + 0.16)), el = $(id);
    el.style.width = w + 'px'; el.style.transform = `translateY(${(1 - g) * 1.2}em)`; el.style.visibility = g > 0 && t < 17.86 ? 'visible' : 'hidden';
  });
  revT($('capNum'), t, 8.0, 11.0);
  const btn = $('btn'), b = eo(nm(t, 9.5, 9.8)), press = 1 - 0.045 * Math.sin(Math.PI * nm(t, 10.5, 10.76));
  Object.assign(btn.style, { left: lerp(110, 240, q) + 'px', top: lerp(lerp(800, 1050, b), 400, q) + 'px', width: lerp(860, 600, q) + 'px',
    height: lerp(200, 1200, q) + 'px', borderRadius: lerp(44, 90, q) + 'px', background: '#111111', transform: `scale(${press})` });
  show(btn, t >= 9.5 && t < 17.86);
  const fl = $('btnfill');
  fl.style.clipPath = `circle(${1000 * eo(nm(t, 10.5, 10.82)) * (1 - eo(nm(t, 11.0, 11.3)))}px at 120px 100px)`;   // orange floods in, then draws back
  show(fl, t >= 10.5 && t < 11.3);
  const bt = $('btntxt'); bt.style.transform = `translateY(${ei(nm(t, 11.0, 11.16)) * 220}px)`; show(bt, t >= 9.5 && t < 11.16);
  const sc = $('screen'); sc.style.transform = `scale(${eo(nm(t, 11.15, 11.5))})`; show(sc, t >= 11.15 && t < 17.86);
  const isl = $('island'); isl.style.transform = `scaleX(${eo(nm(t, 11.4, 11.6))})`; show(isl, t >= 11.4 && t < 17.86);
  const ring = $('ring'), rs = 1 - ei(nm(t, 15.62, 15.82));
  ring.style.transform = `rotate(${t * 320}deg) scale(${rs})`; show(ring, t >= 11.5 && t < 15.82);
  $('ringArc').style.strokeDasharray = `${0.3 * eo(nm(t, 11.5, 11.85))} 2`;
}

function table(t) {                                               // bars 7 to 9: the phone on the table, then the ring
  const a = eio(nm(t, 12.0, 12.5)) * (1 - eio(nm(t, 15.56, 16.0)));
  const env = Math.sin(Math.PI * nm(t, 16.0, 16.5)) ** 0.6 + Math.sin(Math.PI * nm(t, 17.0, 17.4)) ** 0.6;
  const rz = 2.3 * Math.sin(2 * Math.PI * 23 * t) * env, tx = 7 * Math.sin(2 * Math.PI * 23 * t + 1) * env;
  const k = 1 - eo(nm(t, 17.5, 17.86)), st = $('stage'), zoom = 1 + 0.2 * eo(nm(t, 11.0, 11.45));
  st.style.transformOrigin = '540px 1000px';
  $('persp').style.transformOrigin = '540px 1480px'; $('persp').style.transform = `scale(${Math.max(k, 0.0001)})`;
  st.style.transform = `translate(${tx}px,${250 * a}px) rotateZ(${rz}deg) rotateX(${56 * a}deg) scale(${(1 - 0.2 * a) * zoom})`;
  show($('persp'), t >= 7.2 && t < 17.86);
  const tb = $('table'); tb.style.transform = `translateZ(-40px) scale(${a})`; show(tb, a > 0.001);
  const cu = eo(nm(t, 13.0, 13.25)) * (1 - ei(nm(t, 15.4, 15.6)));
  $('saucer').style.transform = `translateZ(-39px) scale(${cu})`; $('cup').style.transform = `translateZ(-38px) scale(${cu})`;
  show($('saucer'), cu > 0.001); show($('cup'), cu > 0.001);
  const thick = t >= 11.6 && t < 17.5;
  exts.forEach((e, i) => { e.style.transform = `translateZ(${-(i + 1) * 5}px)`; show(e, thick); });
  const sh = $('shadow'); sh.style.transform = `translateZ(-36px) translate(${34 * a}px,${46 * a}px)`; show(sh, thick && a > 0.001);
  [['l1', 12.14, 14.0], ['l2', 12.5, 14.03], ['l3', 13.0, 14.06], ['c1', 14.0, 15.5], ['c2', 14.5, 15.53], ['c3', 15.0, 15.56]]
    .forEach(([id, a0, b0]) => revT($(id), t, a0, b0));
  const fl = $('flood'); fl.style.clipPath = `circle(${1500 * eo(nm(t, 16.0, 16.32))}px at 278px 978px)`; show(fl, t >= 16.0 && t < 17.86);
  const hop = $('hop'); hop.style.transform = `scale(${lerp(0.4, 1, eo(nm(t, 16.02, 16.22)))})`; show(hop, t >= 16.02 && t < 17.86);
  const si = $('sira'); revT(si, t, 16.5); if (t >= 17.86) show(si, false);
  arcs.forEach((p, j) => {
    let L = 0, mv = 0;
    for (const t0 of [16.0, 16.5, 17.0]) {
      const u = nm(t, t0 + (j % 2) * 0.07, t0 + (j % 2) * 0.07 + 0.42);
      if (u > 0 && u < 1) { L = u < 0.4 ? eo(u / 0.4) : 1 - ei((u - 0.4) / 0.6); mv = eo(u); }
    }
    p.style.strokeDasharray = `${L} 2`; p.style.strokeDashoffset = -(0.5 - L / 2);
    p.style.transform = `translateX(${(j < 2 ? -1 : 1) * 34 * mv}px)`; show(p, L > 0.002);
  });
}

function dot(t) {
  const o = dotAt(t);
  if (t >= 4.0 && t < 4.5) { o.r = dotR(t); o.y = dotY(t); o.sx = o.sy = 1; }
  else if (t >= 4.5 && t < 5.0) {                                 // the dot unfolds into the QR's square
    const u = eio(nm(t, 4.5, 4.96)); o.x = 540; o.y = lerp(1010, 860, u); o.w = o.hh = lerp(192, 644, u);
    o.rad = lerp(96, 6, u); o.sx = o.sy = 1; o.air = true; o.ang = (1 - u) * -Math.PI / 2; o.blur = 0;
  } else if (t >= 5.0 && t < 5.22) { const v = eo(nm(t, 5.0, 5.22)); o.w = o.hh = lerp(644, 88, v); o.rad = lerp(6, 44, v); o.sx = o.sy = 1; }
  if (t >= 10.5 && t < 10.76) { const s = 1 - 0.26 * Math.sin(Math.PI * nm(t, 10.5, 10.76)); o.sy *= s; o.y += o.r * (1 - s); }
  if (t >= 11.0 && t < 17.5) {                                    // riding the phone: follow it through the 3D move
    const an = $('anchor');
    Object.assign(an.style, { left: o.x - o.r + 'px', top: o.y - o.r + 'px', width: o.r * 2 + 'px', height: o.r * 2 + 'px' });
    const b = an.getBoundingClientRect(), f = $('film').getBoundingClientRect();
    o.x = b.left - f.left + b.width / 2; o.y = b.top - f.top + b.height / 2;
    o.sx *= b.width / (o.r * 2); o.sy *= b.height / (o.r * 2);
  }
  const w = Math.max(nm(t, 10.5, 10.58) * (1 - nm(t, 11.0, 11.25)), nm(t, 16.0, 16.08) * (1 - nm(t, 17.5, 17.72)));
  drawDot(o, mix(ORANGE, WHITE, w));
}

window.seek = t => { title(t); shout(t); qr(t); field(t); table(t); dot(t); };
window.ready = document.fonts.load('800 100px Manrope').then(() => document.fonts.load('600 76px Manrope')).then(() => { init(); window.seek(0); });
