// Timing and motion helpers. Everything is a pure function of time: no state between frames.
const BT = 0.5;                                  // one beat at 120 BPM
const ORANGE = [255, 90, 32], INK = [17, 17, 17], PAPER = [247, 246, 242], WHITE = [255, 255, 255];
const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const nm = (t, a, b) => cl((t - a) / (b - a));
const lerp = (a, b, p) => a + (b - a) * p;
const eo = p => (p >= 1 ? 1 : p <= 0 ? 0 : 1 - Math.pow(2, -10 * p));          // exponential out
const ei = p => (p <= 0 ? 0 : p >= 1 ? 1 : Math.pow(2, 10 * (p - 1)));         // exponential in
const eio = p => (p < 0.5 ? ei(p * 2) / 2 : 1 - ei((1 - p) * 2) / 2);
const crit = (t, w = 22) => (t <= 0 ? 0 : 1 - (1 + w * t) * Math.exp(-w * t));  // critically damped spring
const mix = (a, b, p) => `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], cl(p)))).join(',')})`;
const $ = id => document.getElementById(id);
const show = (el, on) => { el.style.visibility = on ? 'visible' : 'hidden'; };

// Text rising out of a fixed baseline mask, and leaving upward through a fixed top mask.
function rev(el, pin, pout = 0) {
  const PAD = 0.5, d = (1.15 + PAD) * (1 - pin), u = (1.15 + PAD) * pout;   // PAD: room for tails below the line and marks above it
  el.style.transform = `translateY(${d - u}em)`;
  el.style.clipPath = `inset(${u - PAD}em -200px ${d - PAD}em -200px)`;
  show(el, pin > 0 && pout < 1);
}
const revT = (el, t, tin, tout = 1e9, din = 0.3, dout = 0.22) => rev(el, eo(nm(t, tin, tin + din)), ei(nm(t, tout, tout + dout)));

// The dot. Each entry: it LANDS at time t on (x, y) with radius r, after a hop of d seconds and height h.
const HOPS = [];
function dotAt(t) {
  let i = 0;
  while (i + 1 < HOPS.length && t >= HOPS[i + 1].t - HOPS[i + 1].d) i++;
  const cur = HOPS[i], prev = HOPS[Math.max(0, i - 1)];
  const o = { x: cur.x, y: cur.y, r: cur.r, sx: 1, sy: 1, ang: 0, blur: 0, air: false };
  if (t < cur.t && cur.d > 0) {                  // in the air
    const p = (t - (cur.t - cur.d)) / cur.d, q = p * p * (3 - 2 * p) * 0.5 + p * 0.5;
    o.x = lerp(prev.x, cur.x, q); o.r = lerp(prev.r, cur.r, q);
    o.y = lerp(prev.y, cur.y, q) - cur.h * 4 * p * (1 - p);
    const vx = (cur.x - prev.x) / cur.d, vy = (cur.y - prev.y) / cur.d - cur.h * 4 * (1 - 2 * p) / cur.d;
    const sp = Math.hypot(vx, vy);
    o.ang = Math.atan2(vy, vx); o.sx = 1 + cl(sp / 5200, 0, 0.42); o.sy = 1 / o.sx;
    o.blur = cl(sp / 260, 0, 9); o.air = true;
  } else {                                       // landed: squash, then settle (the one bouncy thing)
    const q = t - cur.t;
    if (cur.d > 0) o.sy = 1 - 0.34 * Math.exp(-q * 15) * Math.cos(q * 36);
    const nx = HOPS[i + 1];
    if (nx && nx.d > 0) o.sy *= 1 - 0.16 * eo(nm(t, nx.t - nx.d - 0.1, nx.t - nx.d));   // crouch before the next hop
    o.sx = 1 / Math.sqrt(o.sy);
    o.y += o.r * (1 - o.sy);
  }
  return o;
}
function drawDot(o, color) {
  const el = $('dot'), w = o.w || o.r * 2, h = o.hh || o.r * 2;
  el.style.width = w + 'px'; el.style.height = h + 'px';
  el.style.borderRadius = o.rad != null ? o.rad + 'px' : '50%';
  el.style.background = color;
  const a = o.air ? o.ang : 0;
  el.style.transform = `translate(${o.x - w / 2}px,${o.y - h / 2}px) rotate(${a}rad) scale(${o.sx},${o.sy})`;
  $('fdotb').setAttribute('stdDeviation', `${o.air ? o.blur : 0} 0`);
  el.style.filter = o.air && o.blur > 0.3 ? 'url(#fdot)' : 'none';
}

// A QR-like pattern (illustration, not a working code): 21 modules with three finders, inside a quiet ring.
const QN = 23, QC = 28, QX = 218, QY = 538;
function qrOn(c, r) {
  const x = c - 1, y = r - 1;
  if (x < 0 || y < 0 || x > 20 || y > 20) return false;
  if (Math.abs(x - 10) <= 2 && Math.abs(y - 10) <= 2) return false;             // room for the dot
  for (const [fx, fy] of [[0, 0], [14, 0], [0, 14]]) {
    const dx = x - fx, dy = y - fy;
    if (dx >= -1 && dx <= 7 && dy >= -1 && dy <= 7) {
      if (dx < 0 || dx > 6 || dy < 0 || dy > 6) return false;
      const m = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
      return m !== 2;
    }
  }
  if (x === 6 || y === 6) return (x + y) % 2 === 0;
  let h = (x * 73856093) ^ (y * 19349663) ^ 0x5bd1e995; h = (h ^ (h >>> 13)) * 1274126177; h ^= h >>> 16;
  return (h & 255) < 122;
}
