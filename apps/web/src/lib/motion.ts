// Scroll-triggered motion for the landing page. Without JavaScript nothing is hidden.

// The founders decided (16 Dec 2026) that the site animates for everyone, including visitors whose
// device asks for reduced motion. To honour that setting again, return the media query here.
const reduced = () => false;

/** Holds an element back (class `pre`) until it scrolls into view, then adds `in`. */
export function reveal(node: HTMLElement, opts: { delay?: number } = {}) {
  if (reduced() || typeof IntersectionObserver === 'undefined') return;
  // Already on screen at load: leave it alone, so nothing flashes away and back.
  if (node.getBoundingClientRect().top < innerHeight * 0.92) return;
  if (opts.delay) node.style.setProperty('--d', `${opts.delay}ms`);
  node.classList.add('pre');
  const io = new IntersectionObserver(
    (entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        node.classList.add('in');
        io.disconnect();
      }
    },
    { rootMargin: '0px 0px -12% 0px' },
  );
  io.observe(node);
  return { destroy: () => io.disconnect() };
}

/** Counts from `from` to the number already in the element, once, when it scrolls into view. */
export function count(node: HTMLElement, opts: { from: number; ms?: number }) {
  const to = Number(node.textContent);
  if (reduced() || typeof IntersectionObserver === 'undefined' || !Number.isFinite(to)) return;
  const ms = opts.ms ?? 1400;
  let raf = 0;
  const io = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    io.disconnect();
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const eased = 1 - Math.pow(1 - t, 3);
      node.textContent = String(Math.round(opts.from + (to - opts.from) * eased));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    node.textContent = String(opts.from);
    raf = requestAnimationFrame(step);
  });
  io.observe(node);
  return {
    destroy() {
      io.disconnect();
      cancelAnimationFrame(raf);
    },
  };
}

const finePointer = () => typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;

/** Sets --mx / --my (-1…1) on the element from where the pointer is over it, eased, so children
 *  can drift a little with the mouse. Does nothing on touch screens. */
export function pointerShift(node: HTMLElement) {
  if (reduced() || !finePointer()) return;
  let x = 0, y = 0, tx = 0, ty = 0, raf = 0;
  const tick = () => {
    x += (tx - x) * 0.08;
    y += (ty - y) * 0.08;
    node.style.setProperty('--mx', x.toFixed(3));
    node.style.setProperty('--my', y.toFixed(3));
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(tick) : 0;
  };
  const go = () => {
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const move = (e: PointerEvent) => {
    const r = node.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width) * 2 - 1;
    ty = ((e.clientY - r.top) / r.height) * 2 - 1;
    go();
  };
  const leave = () => {
    tx = ty = 0;
    go();
  };
  node.addEventListener('pointermove', move, { passive: true });
  node.addEventListener('pointerleave', leave);
  return {
    destroy() {
      cancelAnimationFrame(raf);
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerleave', leave);
    },
  };
}

/** Leans a card a few degrees towards the pointer while it is hovered. */
export function tilt(node: HTMLElement, opts: { max?: number } = {}) {
  if (reduced() || !finePointer()) return;
  const max = opts.max ?? 5;
  const move = (e: PointerEvent) => {
    const r = node.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    node.style.transition = 'transform 0.12s ease-out, translate 0.35s, box-shadow 0.35s';
    node.style.transform = `perspective(900px) rotateX(${(-py * max).toFixed(2)}deg) rotateY(${(px * max).toFixed(2)}deg)`;
  };
  const leave = () => {
    node.style.transition = 'transform 0.5s cubic-bezier(0.2, 0.8, 0.2, 1), translate 0.35s, box-shadow 0.35s';
    node.style.transform = '';
  };
  node.addEventListener('pointermove', move, { passive: true });
  node.addEventListener('pointerleave', leave);
  return {
    destroy() {
      node.removeEventListener('pointermove', move);
      node.removeEventListener('pointerleave', leave);
    },
  };
}

/** Rests the endless animations (floating tiles, pulsing rings, the ticker) of every block that
 *  is off screen, and starts them again just before it scrolls back. Nothing changes on screen;
 *  a phone stops redrawing sections nobody is looking at. One-off entrances are left alone. */
export function restOffscreen(root: HTMLElement, selector: string) {
  if (typeof IntersectionObserver === 'undefined' || typeof root.getAnimations !== 'function') return;
  const held = new Map<Element, Set<Animation>>();
  const endless = (a: Animation) => a.effect?.getComputedTiming().iterations === Infinity;
  const rest = (block: Element) => {
    const set = held.get(block);
    if (!set) return;
    for (const a of block.getAnimations({ subtree: true })) {
      if (a.playState === 'running' && endless(a)) {
        a.pause();
        set.add(a);
      }
    }
  };
  const wake = (block: Element) => {
    for (const a of held.get(block) ?? []) if (a.playState === 'paused') a.play();
    held.delete(block);
  };
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) wake(e.target);
        else {
          if (!held.has(e.target)) held.set(e.target, new Set());
          rest(e.target);
        }
      }
    },
    { rootMargin: '240px 0px' },
  );
  const blocks = [...root.querySelectorAll(selector)];
  // A block that changes its picture by timer starts new animations while it is away.
  const onStart = (e: Event) => {
    const block = blocks.find((b) => b.contains(e.target as Node));
    if (block && held.has(block)) rest(block);
  };
  root.addEventListener('animationstart', onStart);
  for (const b of blocks) io.observe(b);
  return {
    destroy() {
      io.disconnect();
      root.removeEventListener('animationstart', onStart);
      for (const b of [...held.keys()]) wake(b);
    },
  };
}
